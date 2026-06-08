# Quiz Generation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** AI generates a 5-question MCQ quiz from any uploaded chapter's extracted text, student takes it in-app, server grades it, flags weak topics, and logs the result to the assessments table.

**Architecture:** Two new server endpoints: `generate-quiz` (fetches `extracted_text` from the `documents` table, uses Groq llama-3.3-70b-versatile JSON mode to produce 5 MCQs including the correct answer index) and `grade-quiz` (receives student answers, grades them server-side, generates 2–3 sentence AI feedback, logs to `assessments` with weak topics in `topics_tested`, returns the result). The quiz UI is a dedicated page at `/quiz/:chapterId` (inside the existing auth-guarded AppLayout with Navbar) with three states: loading → taking (one question at a time) → results. A "Take Quiz" button appears on chapter rows in CourseDetailPage only when that chapter has an uploaded document.

**Tech Stack:** Groq llama-3.3-70b-versatile (JSON mode for quiz gen, plain text for feedback), Supabase service role (server-side document + assessment access), React + TypeScript, Tailwind CSS, React Router v6

**No schema migrations needed** — `extracted_text` already exists in `documents` (added when PDF upload was built). `assessments.topics_tested` is repurposed to store only the weak topics (topics the student answered wrong), which is exactly what the AI system prompt already surfaces as actionable feedback data.

---

## File Map

| File | Action | What changes |
|------|--------|--------------|
| `server/lib/ai.ts` | Modify | Add `QuizQuestion` type, `generateQuizFromText()`, `generateQuizFeedback()` |
| `server/routes/ai.ts` | Modify | Add `POST /api/ai/generate-quiz` and `POST /api/ai/grade-quiz` endpoints; update import |
| `src/lib/api.ts` | Modify | Add `QuizQuestion`, `GenerateQuizResponse`, `GradeQuizPayload`, `GradeQuizResponse` types + `generateQuiz()`, `gradeQuiz()` functions |
| `src/pages/QuizPage.tsx` | Create | Full quiz UI: loading / taking / results states |
| `src/App.tsx` | Modify | Add `quiz/:chapterId` route inside the auth-guarded AppLayout block; import QuizPage |
| `src/pages/CoursesPage.tsx` | Modify | Add `courseId` prop to `SyllabusMap`, call `useDocuments` inside it, show "Take Quiz" button on chapters with documents |

---

## Task 1 — Server AI functions for quiz generation

**Files:**
- Modify: `server/lib/ai.ts`

Add `QuizQuestion` interface and two async functions at the bottom of the file (after the existing `extractOnboardingProfile` export). `groq` and `MODEL` are already declared at the top of the file — no new imports needed.

- [ ] **Step 1: Append the quiz AI functions to `server/lib/ai.ts`**

Add after the closing brace of `extractOnboardingProfile`:

```typescript
// ── Quiz generation ───────────────────────────────────────────────────────────

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];    // exactly 4 items
  correctIndex: number; // 0-based index into options[]
  topic: string;        // which chapter topic this tests
}

/**
 * Generate 5 MCQ questions from chapter text using JSON mode.
 * Text is truncated to keep within token limits.
 */
export async function generateQuizFromText(
  chapterName: string,
  topics: string[],
  extractedText: string
): Promise<QuizQuestion[]> {
  const text     = extractedText.slice(0, 20_000);
  const topicList = topics.slice(0, 10).join(', ');

  const response = await groq.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'You are an expert exam question generator for Indian high school students. ' +
          'Given a chapter excerpt, generate exactly 5 multiple choice questions.\n' +
          'Return ONLY this JSON object:\n' +
          '{"questions":[{"id":"q1","question":"...","options":["A text","B text","C text","D text"],"correctIndex":0,"topic":"..."}]}\n\n' +
          'Rules:\n' +
          '- correctIndex is 0-based (0 = first option is correct, 1 = second, etc.)\n' +
          '- Each question MUST test a DIFFERENT topic from the chapter\n' +
          '- All four options must be plausible — no obviously wrong distractors\n' +
          '- Questions test conceptual understanding, not rote memorization\n' +
          '- Difficulty should match the depth of the chapter content',
      },
      {
        role: 'user',
        content:
          `Chapter: ${chapterName}\n` +
          `Key topics: ${topicList || 'as found in the text'}\n\n` +
          `Chapter text:\n${text}`,
      },
    ],
  });

  const raw = response.choices[0].message.content ?? '{}';
  let parsed: { questions?: unknown[] } = {};
  try {
    parsed = JSON.parse(raw) as { questions?: unknown[] };
  } catch {
    return [];
  }

  const items = Array.isArray(parsed.questions) ? parsed.questions : [];
  return items
    .filter((q): q is Record<string, unknown> => typeof q === 'object' && q !== null)
    .slice(0, 5)
    .map((q, i) => ({
      id:           (q.id           as string | undefined) ?? `q${i + 1}`,
      question:     (q.question     as string | undefined) ?? '',
      options:      Array.isArray(q.options) ? (q.options as string[]).slice(0, 4) : [],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
      topic:        (q.topic        as string | undefined) ?? '',
    }))
    .filter((q) => q.question.length > 0 && q.options.length === 4);
}

/**
 * Generate a short diagnostic feedback string after grading.
 */
export async function generateQuizFeedback(
  chapterName: string,
  scored: number,
  total: number,
  weakTopics: string[]
): Promise<string> {
  const response = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: 'system',
        content:
          'You are a concise academic advisor for Indian students. ' +
          'Write 2–3 sentences of specific, actionable advice based on a quiz result. ' +
          'Reference the weak topics by name. Be encouraging but direct. No filler phrases.',
      },
      {
        role: 'user',
        content:
          `Chapter: ${chapterName}\n` +
          `Score: ${scored}/${total}\n` +
          (weakTopics.length > 0
            ? `Topics to revisit: ${weakTopics.join(', ')}`
            : 'All questions answered correctly — full marks.'),
      },
    ],
  });
  return response.choices[0].message.content?.trim() ?? 'Good effort on the quiz!';
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd server && npx tsc --noEmit
```

Expected: zero errors. Fix any type errors before moving on.

- [ ] **Step 3: Commit**

```bash
git add server/lib/ai.ts
git commit -m "feat: add generateQuizFromText and generateQuizFeedback to server AI lib"
```

---

## Task 2 — Server quiz endpoints

**Files:**
- Modify: `server/routes/ai.ts`

Add two new endpoints after the existing `POST /api/ai/document-url` handler. Update the import line at the top of the file.

- [ ] **Step 1: Update the import line at the top of `server/routes/ai.ts`**

Change:
```typescript
import { chatWithTools, analyzeChapterText, extractOnboardingProfile } from '../lib/ai.js';
```
To:
```typescript
import { chatWithTools, analyzeChapterText, extractOnboardingProfile, generateQuizFromText, generateQuizFeedback } from '../lib/ai.js';
```

- [ ] **Step 2: Add the generate-quiz endpoint**

Append after the closing brace of the `document-url` handler (the last route in the file):

```typescript
// ── POST /api/ai/generate-quiz ────────────────────────────────────────────────
// Fetches the chapter's extracted PDF text and generates 5 MCQ questions.

aiRouter.post('/generate-quiz', async (req: Request, res: Response): Promise<void> => {
  const { chapterId, userId } = req.body as { chapterId: string; userId: string };
  if (!chapterId || !userId) {
    res.status(400).json({ error: 'chapterId and userId are required' });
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
```

- [ ] **Step 3: Add the grade-quiz endpoint**

Append immediately after the generate-quiz handler:

```typescript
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

  if (!userId || !chapterId || !Array.isArray(questions) || !Array.isArray(studentAnswers)) {
    res.status(400).json({ error: 'userId, chapterId, questions, and studentAnswers are required' });
    return;
  }
  if (questions.length !== studentAnswers.length) {
    res.status(400).json({ error: 'questions and studentAnswers must have the same length' });
    return;
  }

  try {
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd server && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 5: Smoke-test generate-quiz manually**

With server running (`npm run dev:all`), run this (replace both IDs with real values from your Supabase tables):

```bash
curl -s -X POST http://localhost:3001/api/ai/generate-quiz \
  -H "Content-Type: application/json" \
  -d "{\"chapterId\":\"YOUR_CHAPTER_UUID\",\"userId\":\"YOUR_USER_UUID\"}" | python -m json.tool
```

Expected response shape:
```json
{
  "chapterName": "Electric Charges and Fields",
  "questions": [
    {
      "id": "q1",
      "question": "Which law describes the force between two point charges?",
      "options": ["Gauss's Law", "Coulomb's Law", "Ohm's Law", "Ampere's Law"],
      "correctIndex": 1,
      "topic": "Coulomb's Law"
    }
  ]
}
```

If you get `404 No text found`, the document doesn't have `extracted_text` — re-upload the PDF via the home chat.

- [ ] **Step 6: Commit**

```bash
git add server/routes/ai.ts
git commit -m "feat: add /generate-quiz and /grade-quiz server endpoints"
```

---

## Task 3 — Frontend API client + types

**Files:**
- Modify: `src/lib/api.ts`

Append quiz types and two async functions at the bottom of the existing file. `SERVER_URL` is already defined at the top.

- [ ] **Step 1: Append to `src/lib/api.ts`**

```typescript
// ── Quiz types ────────────────────────────────────────────────────────────────

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  topic: string;
}

export interface GenerateQuizResponse {
  chapterName: string;
  questions: QuizQuestion[];
}

export interface GradeQuizPayload {
  courseId: string | null;
  chapterId: string;
  chapterName: string;
  questions: Array<{ id: string; topic: string; correctIndex: number }>;
  studentAnswers: number[];
}

export interface GradeQuizResponse {
  scored: number;
  total: number;
  weakTopics: string[];
  feedback: string;
}

// ── Quiz API calls ────────────────────────────────────────────────────────────

export async function generateQuiz(
  chapterId: string,
  userId: string
): Promise<GenerateQuizResponse> {
  const res = await fetch(`${SERVER_URL}/api/ai/generate-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chapterId, userId }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Server error: ${res.status}`);
  }
  return res.json() as Promise<GenerateQuizResponse>;
}

export async function gradeQuiz(
  payload: GradeQuizPayload,
  userId: string
): Promise<GradeQuizResponse> {
  const res = await fetch(`${SERVER_URL}/api/ai/grade-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, userId }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Server error: ${res.status}`);
  }
  return res.json() as Promise<GradeQuizResponse>;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/api.ts
git commit -m "feat: add quiz API client types and functions"
```

---

## Task 4 — QuizPage + App route

**Files:**
- Create: `src/pages/QuizPage.tsx`
- Modify: `src/App.tsx`

**Quiz page state machine:** `loading` (calls `generateQuiz`, shows spinner) → `taking` (one question at a time, options A–D, Next / Submit buttons) → `results` (score, weak topic chips, AI feedback, Retake button). Retake increments a `retakeKey` which re-triggers the `useEffect` to call `generateQuiz` again with fresh questions.

- [ ] **Step 1: Create `src/pages/QuizPage.tsx`**

```typescript
import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PageWrapper } from '../components/layout/PageWrapper';
import { useAuth } from '../contexts/AuthContext';
import { useCourse } from '../hooks/useStudyData';
import {
  generateQuiz,
  gradeQuiz,
  type QuizQuestion,
  type GradeQuizResponse,
} from '../lib/api';

type QuizState = 'loading' | 'taking' | 'results' | 'error';

export function QuizPage() {
  const { chapterId }    = useParams<{ chapterId: string }>();
  const [searchParams]   = useSearchParams();
  const navigate         = useNavigate();
  const { user }         = useAuth();
  const courseId         = searchParams.get('courseId');
  const { data: course } = useCourse(courseId ?? undefined);

  const chapter     = course?.chapters.find((ch) => ch.id === chapterId);
  const chapterName = chapter?.name ?? 'Chapter Quiz';

  const [retakeKey, setRetakeKey] = useState(0);
  const [quizState, setQuizState] = useState<QuizState>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ]  = useState(0);
  const [answers, setAnswers]    = useState<number[]>([]);
  const [selected, setSelected]  = useState<number | null>(null);
  const [results, setResults]    = useState<GradeQuizResponse | null>(null);
  const [grading, setGrading]    = useState(false);
  const [errorMsg, setErrorMsg]  = useState('');

  // Generate (or re-generate) quiz when component mounts or retakeKey changes
  useEffect(() => {
    if (!chapterId || !user) return;

    setQuizState('loading');
    setCurrentQ(0);
    setAnswers([]);
    setSelected(null);
    setResults(null);
    setErrorMsg('');

    void (async () => {
      try {
        const quiz = await generateQuiz(chapterId, user.id);
        setQuestions(quiz.questions);
        setAnswers(new Array(quiz.questions.length).fill(-1));
        setQuizState('taking');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to generate quiz');
        setQuizState('error');
      }
    })();
  }, [chapterId, user, retakeKey]);

  const handleNext = async () => {
    if (selected === null) return;

    const newAnswers = [...answers];
    newAnswers[currentQ] = selected;
    setAnswers(newAnswers);
    setSelected(null);

    if (currentQ + 1 < questions.length) {
      setCurrentQ(currentQ + 1);
      return;
    }

    // Last question answered — grade the quiz
    setGrading(true);
    try {
      const result = await gradeQuiz(
        {
          courseId,
          chapterId:   chapterId!,
          chapterName,
          questions:   questions.map((q) => ({
            id:           q.id,
            topic:        q.topic,
            correctIndex: q.correctIndex,
          })),
          studentAnswers: newAnswers,
        },
        user!.id
      );
      setResults(result);
      setQuizState('results');
    } catch {
      setErrorMsg('Grading failed. Your score could not be saved.');
      setQuizState('error');
    } finally {
      setGrading(false);
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────────

  if (quizState === 'loading') {
    return (
      <PageWrapper>
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-10 h-10 rounded-2xl bg-brand/20 animate-pulse" />
          <p className="text-[14px] text-ink2">Generating your quiz…</p>
          <p className="text-[12px] text-ink4">Reading the chapter and writing questions</p>
        </div>
      </PageWrapper>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────────

  if (quizState === 'error') {
    return (
      <PageWrapper>
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
        >
          <Icon name="arrow-left" size={14} /> Back
        </button>
        <Card padded className="text-center py-12">
          <Icon name="alert-circle" size={24} className="text-danger mx-auto mb-3" />
          <p className="text-[14px] font-medium text-ink mb-1">Couldn't load quiz</p>
          <p className="text-[13px] text-ink3 mb-5">{errorMsg}</p>
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </Card>
      </PageWrapper>
    );
  }

  // ── Results state ────────────────────────────────────────────────────────────

  if (quizState === 'results' && results) {
    const pct    = Math.round((results.scored / results.total) * 100);
    const passed = pct >= 60;

    return (
      <PageWrapper>
        <button
          onClick={() => navigate(`/courses/${courseId ?? ''}`)}
          className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
        >
          <Icon name="arrow-left" size={14} /> Back to course
        </button>

        <h1 className="text-[20px] font-semibold tracking-tighter2 mb-1">Quiz complete</h1>
        <p className="text-[13px] text-ink3 mb-6">{chapterName}</p>

        <Card padded className="mb-4 text-center py-8">
          <div
            className={`text-[52px] font-bold leading-none mb-2 ${
              passed ? 'text-ok' : 'text-danger'
            }`}
          >
            {results.scored}/{results.total}
          </div>
          <p className={`text-[14px] font-medium ${passed ? 'text-ok' : 'text-danger'}`}>
            {pct}% · {passed ? 'Good work' : 'Needs review'}
          </p>
          <div className="w-full bg-surface rounded-full h-1.5 mt-5">
            <div
              className={`h-1.5 rounded-full transition-all ${passed ? 'bg-ok' : 'bg-danger'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </Card>

        {results.weakTopics.length > 0 && (
          <Card padded className="mb-4">
            <p className="text-[13px] font-medium text-ink mb-3 flex items-center gap-2">
              <Icon name="alert-triangle" size={14} className="text-warning" />
              Topics to revisit
            </p>
            <div className="flex flex-wrap gap-2">
              {results.weakTopics.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-1 bg-warning/10 border border-warning/20 rounded-lg text-[12px] text-warning"
                >
                  {t}
                </span>
              ))}
            </div>
          </Card>
        )}

        <Card padded className="mb-6">
          <p className="text-[13px] font-medium text-ink mb-2 flex items-center gap-1.5">
            <Icon name="sparkles" size={13} className="text-brand" />
            Advisor note
          </p>
          <p className="text-[13px] text-ink2 leading-relaxed">{results.feedback}</p>
        </Card>

        <div className="flex gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate(`/courses/${courseId ?? ''}`)}
          >
            Back to course
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={() => setRetakeKey((k) => k + 1)}
          >
            Retake quiz
          </Button>
        </div>
      </PageWrapper>
    );
  }

  // ── Taking state ─────────────────────────────────────────────────────────────

  const q       = questions[currentQ];
  const isLast  = currentQ === questions.length - 1;
  const pctDone = (currentQ / questions.length) * 100;

  return (
    <PageWrapper>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-ink4 hover:text-ink text-[13px] mb-6 transition-colors"
      >
        <Icon name="arrow-left" size={14} /> Back
      </button>

      <div className="flex items-center justify-between mb-2">
        <p className="text-[13px] text-ink3 truncate mr-4">{chapterName}</p>
        <p className="text-[12px] text-ink4 flex-shrink-0">
          {currentQ + 1} / {questions.length}
        </p>
      </div>
      <div className="w-full bg-surface rounded-full h-1 mb-6">
        <div
          className="h-1 rounded-full bg-brand transition-all"
          style={{ width: `${pctDone}%` }}
        />
      </div>

      <Card padded className="mb-4">
        <p className="text-[15px] font-medium text-ink leading-relaxed">{q.question}</p>
      </Card>

      <div className="flex flex-col gap-2 mb-6">
        {q.options.map((opt, idx) => (
          <button
            key={idx}
            onClick={() => setSelected(idx)}
            className={`w-full text-left p-4 rounded-xl border transition-all ${
              selected === idx
                ? 'border-brand bg-brand/10 text-ink'
                : 'border-border bg-elev text-ink2 hover:border-brand/40 hover:bg-brand/5'
            }`}
          >
            <span className="text-[11px] font-bold text-ink4 mr-2">
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="text-[13.5px]">{opt}</span>
          </button>
        ))}
      </div>

      <Button
        variant="primary"
        size="md"
        onClick={() => void handleNext()}
        disabled={selected === null || grading}
      >
        {grading ? 'Grading…' : isLast ? 'Submit Quiz' : 'Next'}
      </Button>
    </PageWrapper>
  );
}
```

- [ ] **Step 2: Add the quiz route in `src/App.tsx`**

Add import at the top with the other page imports:
```typescript
import { QuizPage } from './pages/QuizPage';
```

Inside the auth+onboarding-guarded `<Route>` block, add after the `settings` route:
```tsx
<Route path="quiz/:chapterId" element={<QuizPage />} />
```

The full guarded block after the change:
```tsx
<Route
  element={
    <AuthGuard>
      <OnboardingGuard>
        <AppLayout />
      </OnboardingGuard>
    </AuthGuard>
  }
>
  <Route index element={<HomePage />} />
  <Route path="courses" element={<CoursesPage />} />
  <Route path="courses/:courseId" element={<CourseDetailPage />} />
  <Route path="plan" element={<PlanPage />} />
  <Route path="progress" element={<ProgressPage />} />
  <Route path="settings" element={<SettingsPage />} />
  <Route path="quiz/:chapterId" element={<QuizPage />} />
  <Route path="tutor" element={<Navigate to="/" replace />} />
</Route>
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors. If any icon name (e.g. `"list-checks"`) causes a type error in step below, use `"check-square"` instead.

- [ ] **Step 4: Commit**

```bash
git add src/pages/QuizPage.tsx src/App.tsx
git commit -m "feat: QuizPage with loading/taking/results states + quiz/:chapterId route"
```

---

## Task 5 — "Take Quiz" button in CourseDetailPage

**Files:**
- Modify: `src/pages/CoursesPage.tsx`

`SyllabusMap` currently takes only `chapters: DbChapter[]`. We add `courseId: string` and call `useDocuments(courseId)` inside it — React Query will deduplicate the network request since `Materials` already calls the same query. Any chapter that has a matching document row shows a "Take Quiz" button.

- [ ] **Step 1: Modify `SyllabusMap` signature and body**

Replace the existing `SyllabusMap` function with this version (same visual output as before, with added `courseId` param, `useDocuments` call, and "Take Quiz" button):

```typescript
function SyllabusMap({ chapters, courseId }: { chapters: DbChapter[]; courseId: string }) {
  const navigate = useNavigate();
  const { data: docs = [] } = useDocuments(courseId);

  const sorted = [...chapters].sort((a, b) => a.order_index - b.order_index);
  const [expanded, setExpanded] = useState<string[]>([sorted[0]?.id ?? '']);

  const chapterIdsWithDocs = new Set(docs.map((d) => d.chapter_id).filter(Boolean));

  const toggle = (id: string) =>
    setExpanded((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  if (sorted.length === 0) {
    return (
      <Card padded className="text-center py-8">
        <p className="text-[13px] text-ink3">No chapters yet for this course.</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {sorted.map((ch) => {
        const open   = expanded.includes(ch.id);
        const topics = ch.topics ?? [];
        const done   = ch.status === 'done';
        const hasDoc = chapterIdsWithDocs.has(ch.id);
        return (
          <Card key={ch.id} padded>
            <button
              className="w-full flex items-center gap-3 text-left"
              onClick={() => toggle(ch.id)}
            >
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[13.5px] font-medium text-ink">{ch.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={STATUS_TONE[ch.status]} size="xs">
                      {ch.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-[11px] text-ink4 ring-num">{topics.length} topics</span>
                  </div>
                </div>
                {ch.status !== 'locked' && (
                  <ProgressBar value={done ? 100 : 0} size="sm" tone={done ? 'ok' : 'brand'} />
                )}
              </div>
              <Icon
                name={open ? 'chevron-up' : 'chevron-down'}
                size={14}
                className="text-ink4 flex-shrink-0"
              />
            </button>

            {hasDoc && (
              <div className="mt-3 pt-3 border-t border-border flex justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/quiz/${ch.id}?courseId=${courseId}`);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand/10 border border-brand/20 text-brand text-[12px] font-medium hover:bg-brand/15 transition-colors"
                >
                  <Icon name="check-square" size={13} />
                  Take Quiz
                </button>
              </div>
            )}

            {open && topics.length > 0 && (
              <div className="mt-3 flex flex-col gap-1 pl-1">
                {topics.map((topic) => (
                  <div key={topic} className="flex items-center gap-2 py-1">
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        done ? 'bg-ok border-ok' : 'border-border bg-elev'
                      }`}
                    >
                      {done && <Icon name="check" size={10} className="text-white" />}
                    </div>
                    <span
                      className={`text-[13px] flex-1 ${
                        done ? 'text-ink3 line-through' : 'text-ink2'
                      }`}
                    >
                      {topic}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 2: Update the `SyllabusMap` call in `CourseDetailPage`**

Find:
```tsx
{tab === 'syllabus' ? <SyllabusMap chapters={course.chapters} /> : <PerformanceTab courseId={course.id} />}
```

Replace with:
```tsx
{tab === 'syllabus' ? <SyllabusMap chapters={course.chapters} courseId={course.id} /> : <PerformanceTab courseId={course.id} />}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 4: Commit**

```bash
git add src/pages/CoursesPage.tsx
git commit -m "feat: show Take Quiz button on chapters with uploaded PDFs"
```

---

## Task 6 — End-to-end manual test

No code changes. Verify the full flow works.

- [ ] **Step 1: Start dev servers**

```bash
npm run dev:all
```

Open http://localhost:5173. Sign in.

- [ ] **Step 2: Verify "Take Quiz" entry point**

Navigate: Courses → select a course → Syllabus tab → expand any chapter that has a PDF. A "Take Quiz" button should appear at the bottom of the card (below the topic list). If it doesn't appear: check the `documents` table in Supabase — the row must have `chapter_id` set and `extracted_text` not null.

- [ ] **Step 3: Take a quiz end-to-end**

Click "Take Quiz". Verify:
- Loading screen appears ("Generating your quiz…")
- After 5–15 seconds, Question 1 appears with a question and 4 option buttons
- Selecting an option highlights it in purple
- Clicking "Next" advances to question 2; the progress bar fills incrementally
- On question 5, the button reads "Submit Quiz"
- Clicking "Submit Quiz" shows the grading spinner briefly, then navigates to results
- Results screen shows: score (e.g. "3/5"), percentage, weak topic chips, advisor note

- [ ] **Step 4: Verify assessment was logged**

Open Supabase table editor → `assessments` table. The newest row should have:
- `name`: e.g. `"Electric Charges and Fields — Quiz"`
- `scored`: number between 0 and 5
- `total`: 5
- `topics_tested`: array of strings (the weak topics), empty array if all correct
- `date`: today's date (YYYY-MM-DD)
- `user_id`: your user UUID

- [ ] **Step 5: Verify the AI chat reflects the quiz result**

On the home screen, send the message: "How did I do on my recent quizzes?" The AI system prompt includes the last 5 assessments, so the AI should reference the chapter name and score.

- [ ] **Step 6: Test retake**

On the results page, click "Retake Quiz". Verify: the loading spinner reappears and fresh (likely different) questions are generated.

---

## Self-Review

**Spec coverage:**
- ✅ AI generates quiz from uploaded chapter's text (`documents.extracted_text`)
- ✅ Student takes quiz (QuizPage, one question at a time, A–D options)
- ✅ AI scores it (server-side grading in `grade-quiz` endpoint — exact match on `correctIndex`)
- ✅ AI flags weak topics (`weakTopics[]` = topics of incorrectly answered questions)
- ✅ Logs result to `assessments` table (`name`, `scored`, `total`, `topics_tested` = weak topics, `date`)
- ✅ AI system prompt will surface the assessment in future conversations (system prompt builder already reads assessments)

**No schema migrations required** — `extracted_text` column already exists (server code inserts it); `assessments.topics_tested` is already `text[]`.

**Placeholder scan:** All code blocks are complete. No TBDs.

**Type consistency:**
- `QuizQuestion.correctIndex` is `number` everywhere (server type + client type + payload shape)
- `GradeQuizPayload.questions` uses `{ id, topic, correctIndex }` — matches what `generateQuizFromText` returns via the `QuizQuestion` interface
- `studentAnswers: number[]` is parallel to `questions[]` in both the payload shape and the server handler comparison loop
