import { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { chatWithTools, analyzeChapterText, extractOnboardingProfile, generateQuizFromText, generateQuizFeedback } from '../lib/ai.js';
import { buildSystemPrompt, buildOnboardingSystemPrompt } from '../lib/systemPrompt.js';
import { tools } from '../lib/tools.js';
import { extractPdfText, uploadChapterPdf, getSignedPdfUrl } from '../lib/pdf.js';
import { consumeAiQuota, quotaExceededBody } from '../lib/rateLimit.js';

export const aiRouter = Router();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// ── Tool executor ─────────────────────────────────────────────────────────────

async function executeTool(
  name: string,
  input: Record<string, unknown>,
  userId: string
): Promise<string> {
  switch (name) {
    case 'update_profile': {
      const allowed = ['name', 'grade', 'board', 'subjects', 'study_times', 'daily_goal'];
      const patch: Record<string, unknown> = {};
      for (const key of allowed) {
        if (input[key] !== undefined && input[key] !== null) patch[key] = input[key];
      }
      // Ensure array fields are actual arrays — the model sometimes returns
      // comma-separated strings instead of arrays for subjects/study_times
      for (const arrKey of ['subjects', 'study_times']) {
        if (typeof patch[arrKey] === 'string') {
          patch[arrKey] = (patch[arrKey] as string).split(',').map((s) => s.trim()).filter(Boolean);
        }
      }
      // Upsert (not update) so the row is created if it doesn't exist yet.
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: userId, ...patch });
      if (error) return `Error updating profile: ${error.message}`;
      return `Updated profile: ${Object.keys(patch).join(', ')}.`;
    }

    case 'mark_chapters_done': {
      const ids = input.chapter_ids as string[];
      const { error } = await supabase
        .from('chapters')
        .update({ status: 'done' })
        .in('id', ids);
      if (error) return `Error marking chapters done: ${error.message}`;
      return `Marked ${ids.length} chapter(s) as done.`;
    }

    case 'add_study_session': {
      const { error } = await supabase.from('study_sessions').insert({
        user_id: userId,
        course_id: input.course_id ?? null,
        topic: input.topic,
        date: input.date,
        duration_minutes: input.duration_minutes,
        scheduled_time: input.scheduled_time ?? '',
        status: 'upcoming',
      });
      if (error) return `Error adding session: ${error.message}`;
      return `Added study session: "${input.topic}" on ${input.date} for ${input.duration_minutes} min.`;
    }

    case 'log_assessment': {
      const { error } = await supabase.from('assessments').insert({
        user_id: userId,
        course_id: input.course_id ?? null,
        name: input.name,
        scored: input.scored,
        total: input.total,
        topics_tested: input.topics_tested ?? [],
        date: input.date ?? new Date().toISOString().split('T')[0],
      });
      if (error) return `Error logging assessment: ${error.message}`;
      return `Logged "${input.name}": ${input.scored}/${input.total}.`;
    }

    case 'complete_onboarding': {
      const { error } = await supabase
        .from('profiles')
        .update({ onboarding_complete: true })
        .eq('id', userId);
      if (error) return `Error completing onboarding: ${error.message}`;
      return 'Onboarding marked complete.';
    }

    default:
      return `Unknown tool: ${name}`;
  }
}

// ── POST /api/ai/chat ─────────────────────────────────────────────────────────

aiRouter.post('/chat', async (req: Request, res: Response): Promise<void> => {
  const { messages, userId, isOnboarding } = req.body as {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    userId: string;
    isOnboarding?: boolean;
  };

  if (!messages?.length || !userId) {
    res.status(400).json({ error: 'messages and userId are required' });
    return;
  }

  const quota = await consumeAiQuota(supabase, userId);
  if (!quota.allowed) {
    res.status(429).json(quotaExceededBody(quota));
    return;
  }

  try {
    const systemPrompt = isOnboarding
      ? buildOnboardingSystemPrompt()
      : await buildSystemPrompt(userId);

    const message = await chatWithTools(
      messages,
      systemPrompt,
      tools,
      (name, args) => executeTool(name, args, userId)
    );

    // Deterministic onboarding capture — extract the profile straight from the
    // conversation text instead of relying on the model calling update_profile.
    if (isOnboarding) {
      const conversation =
        messages.map((m) => `${m.role}: ${m.content}`).join('\n') + `\nassistant: ${message}`;
      const extracted = await extractOnboardingProfile(conversation);

      const patch: Record<string, unknown> = { id: userId };
      if (extracted.name) patch.name = extracted.name;
      if (extracted.grade) patch.grade = extracted.grade;
      if (extracted.board) patch.board = extracted.board;
      if (extracted.subjects.length > 0) patch.subjects = extracted.subjects;

      // Upsert whatever we have so far, then mark complete once all four exist.
      const complete =
        !!extracted.name && !!extracted.grade && !!extracted.board && extracted.subjects.length > 0;
      await supabase.from('profiles').upsert({ ...patch, ...(complete ? { onboarding_complete: true } : {}) });
    }

    res.json({ message });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/chat]', detail);
    res.status(500).json({ error: 'AI request failed', detail });
  }
});

// ── POST /api/ai/analyze-pdf ──────────────────────────────────────────────────

aiRouter.post('/analyze-pdf', async (req: Request, res: Response): Promise<void> => {
  const { fileBase64, filename, userId } = req.body as {
    fileBase64: string;
    filename?: string;
    userId: string;
  };

  if (!fileBase64 || !userId) {
    res.status(400).json({ error: 'fileBase64 and userId are required' });
    return;
  }

  const quota = await consumeAiQuota(supabase, userId);
  if (!quota.allowed) {
    res.status(429).json(quotaExceededBody(quota));
    return;
  }

  try {
    const buffer = Buffer.from(fileBase64, 'base64');

    // 1. Store the original PDF + extract its text
    const storagePath = await uploadChapterPdf(buffer, userId, filename ?? 'chapter.pdf');
    const { text, pageCount } = await extractPdfText(buffer);

    if (!text.trim()) {
      res.json({
        message:
          "I couldn't read any text from that PDF — it may be a scanned image. Try a text-based PDF, or tell me the chapter name and I'll set it up manually.",
      });
      return;
    }

    // 2. AI analyzes the chapter
    const analysis = await analyzeChapterText(text, pageCount);

    // 3. Find or create the course for this subject
    const { data: existingCourse } = await supabase
      .from('courses')
      .select('id')
      .eq('user_id', userId)
      .eq('name', analysis.subject)
      .maybeSingle();

    let courseId = existingCourse?.id as string | undefined;
    if (!courseId) {
      const { data: newCourse, error } = await supabase
        .from('courses')
        .insert({ user_id: userId, name: analysis.subject })
        .select('id')
        .single();
      if (error) throw new Error(`Course create failed: ${error.message}`);
      courseId = newCourse.id;
    }

    // 4. Create the chapter (current focus)
    const { data: chapter, error: chErr } = await supabase
      .from('chapters')
      .insert({
        course_id: courseId,
        name: analysis.chapter_name,
        topics: analysis.topics,
        status: 'in_progress',
        order_index: 0,
      })
      .select('id')
      .single();
    if (chErr) throw new Error(`Chapter create failed: ${chErr.message}`);

    // 5. Store the document (original file + extracted text for later test generation)
    await supabase.from('documents').insert({
      user_id: userId,
      course_id: courseId,
      chapter_id: chapter.id,
      file_url: storagePath,
      file_type: 'application/pdf',
      extracted_topics: analysis.topics,
      extracted_text: text.slice(0, 100_000),
    });

    // 6. Reply in chat, asking for position + study time
    const topicList = analysis.topics.slice(0, 5).join(', ');
    const message =
      `I've read **${analysis.chapter_name}** (${analysis.subject}) — ${pageCount} pages` +
      (topicList ? `, covering ${topicList}` : '') +
      `. I'd estimate around **${analysis.estimated_hours} hours** to fully understand and practice it.\n\n` +
      `How far along are you already, and how many hours a day can you give it? ` +
      `Tell me, and I'll build you a day-by-day plan.`;

    res.json({ message, chapterId: chapter.id, courseId });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/analyze-pdf]', detail);
    res.status(500).json({ error: 'PDF analysis failed', detail });
  }
});

// ── POST /api/ai/document-url ─────────────────────────────────────────────────
// Returns a short-lived signed URL so the frontend can open a stored PDF.

aiRouter.post('/document-url', async (req: Request, res: Response): Promise<void> => {
  const { path, userId } = req.body as { path: string; userId: string };
  if (!path || !userId) {
    res.status(400).json({ error: 'path and userId are required' });
    return;
  }
  // Only allow signing files inside the user's own folder ({userId}/...).
  if (!path.startsWith(`${userId}/`)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  try {
    const url = await getSignedPdfUrl(path, 3600);
    if (!url) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.json({ url });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/document-url]', detail);
    res.status(500).json({ error: 'Could not sign document', detail });
  }
});

// ── POST /api/ai/generate-quiz ────────────────────────────────────────────────
// Fetches the chapter's extracted PDF text and generates 5 MCQ questions.

aiRouter.post('/generate-quiz', async (req: Request, res: Response): Promise<void> => {
  const { chapterId, userId } = req.body as { chapterId: string; userId: string };
  if (!chapterId || !userId) {
    res.status(400).json({ error: 'chapterId and userId are required' });
    return;
  }

  const quota = await consumeAiQuota(supabase, userId);
  if (!quota.allowed) {
    res.status(429).json(quotaExceededBody(quota));
    return;
  }

  try {
    // Fetch document with extracted text (verify ownership via user_id)
    const { data: doc, error: docErr } = await supabase
      .from('documents')
      .select('extracted_text, extracted_topics')
      .eq('chapter_id', chapterId)
      .eq('user_id', userId)
      .not('extracted_text', 'is', null)
      .maybeSingle();

    if (docErr) throw new Error(docErr.message);
    if (!doc?.extracted_text) {
      res.status(404).json({ error: 'No text found for this chapter. Upload the chapter PDF first.' });
      return;
    }

    // Fetch chapter metadata
    const { data: chapter, error: chErr } = await supabase
      .from('chapters')
      .select('name, topics')
      .eq('id', chapterId)
      .single();

    if (chErr || !chapter) {
      res.status(404).json({ error: 'Chapter not found' });
      return;
    }

    const questions = await generateQuizFromText(
      chapter.name as string,
      ((chapter.topics ?? doc.extracted_topics ?? []) as string[]),
      doc.extracted_text as string
    );

    if (questions.length === 0) {
      res.status(500).json({ error: 'Quiz generation failed — model returned no valid questions' });
      return;
    }

    res.json({ chapterName: chapter.name, questions });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/generate-quiz]', detail);
    res.status(500).json({ error: 'Quiz generation failed', detail });
  }
});

// ── POST /api/ai/grade-quiz ───────────────────────────────────────────────────
// Grades student answers, generates feedback, logs to assessments table.

aiRouter.post('/grade-quiz', async (req: Request, res: Response): Promise<void> => {
  const { userId, courseId, chapterId, chapterName, questions, studentAnswers } = req.body as {
    userId: string;
    courseId: string | null;
    chapterId: string;
    chapterName: string;
    questions: Array<{ id: string; topic: string; correctIndex: number }>;
    studentAnswers: number[];
  };

  if (!userId || !chapterId || !chapterName || !Array.isArray(questions) || !Array.isArray(studentAnswers)) {
    res.status(400).json({ error: 'userId, chapterId, chapterName, questions, and studentAnswers are required' });
    return;
  }
  if (questions.length === 0 || questions.length !== studentAnswers.length) {
    res.status(400).json({ error: 'questions and studentAnswers must be non-empty and the same length' });
    return;
  }

  try {
    // NOTE: correctIndex values are supplied by the client (echoed back from
    // generate-quiz). Acceptable for this MVP since quiz scores have no
    // game-able consequence. A future quiz_sessions table should hold the
    // authoritative answers server-side so grading cannot be tampered with.
    const scored = questions.filter((q, i) => q.correctIndex === studentAnswers[i]).length;
    const total  = questions.length;

    // Collect unique topics for questions the student answered wrong
    const weakTopics = [
      ...new Set(
        questions
          .filter((q, i) => q.correctIndex !== studentAnswers[i])
          .map((q) => q.topic)
          .filter(Boolean)
      ),
    ];

    const feedback = await generateQuizFeedback(chapterName, scored, total, weakTopics);

    // Log to assessments — topics_tested = weak topics so the AI system prompt
    // surfaces them as specific revision targets in future conversations
    const { error: insertErr } = await supabase.from('assessments').insert({
      user_id:       userId,
      course_id:     courseId ?? null,
      name:          `${chapterName} — Quiz`,
      scored,
      total,
      topics_tested: weakTopics,
      date:          new Date().toISOString().split('T')[0],
    });
    if (insertErr) console.error('[ai/grade-quiz] assessment insert failed:', insertErr.message);

    res.json({ scored, total, weakTopics, feedback });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/grade-quiz]', detail);
    res.status(500).json({ error: 'Grading failed', detail });
  }
});
