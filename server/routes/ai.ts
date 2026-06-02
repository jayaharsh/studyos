import { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { chatWithTools } from '../lib/ai.js';
import { buildSystemPrompt, buildOnboardingSystemPrompt } from '../lib/systemPrompt.js';
import { tools } from '../lib/tools.js';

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
      const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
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

    res.json({ message });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    console.error('[ai/chat]', detail);
    res.status(500).json({ error: 'AI request failed', detail });
  }
});
