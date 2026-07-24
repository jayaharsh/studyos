# StudyOS — session handoff

> Paste the block below into a new Claude session to resume exactly where work stopped.
> Last written: Jul 2026, after the AI quiz-generation feature landed.
>
> This file is tracked in git, so it travels with the repo. A machine-local copy also
> lives at `.remember/remember.md` (that folder is gitignored).

---

## First, read these (in order)
1. `TODO.md` — the master tracker. Updated with **every status claim verified against
   source**, so trust it. The "In flight" section at the top is where work stopped.
2. `PROJECT.md` and `AI_MODEL_DECISION.md` — product context and provider rationale.

## Exact current state
- **Branch:** `main`, HEAD `c224f32`. `feat/quiz-generation` was merged (fast-forward) and is done.
- **`main` is ~14 commits ahead of `origin/main` and has NEVER been pushed.** Nothing is on GitHub.
- **Quiz E2E is verified.** Clicked through in a browser: Take Quiz → 5 questions → submit → results
  (3/5, weak-topic chips, advisor note) → row in `assessments` → AI cited the score in a later chat.
  This caught a real bug: quiz generation had no retry, and Groq rejects its own malformed JSON-mode
  output with a 400 before any client-side parsing runs. Fixed with a 3-attempt re-sample.
- **ProgressPage runs on real Supabase data**; the badges grid was dropped (unbuilt P4 feature) and
  the streak derives from completed `study_sessions`, since `user_activity` is empty with no writers.
- **AI rate limiting is live**, backed by an `ai_usage` table + `consume_ai_quota()` function that are
  already applied to the production Supabase. Set `AI_DAILY_LIMIT` in `server/.env` (e.g. `50`) or you
  will lock yourself out after 5 AI requests/day.
- **Working tree:** clean. (The old root-level duplicate `PROJECT_studyOS.md` was deleted.)
- **Last commits:** `c224f32` rate limiting, `dcd0624` quiz-retry fix + ProgressPage wiring.
- **Still unverified / known gaps:** `server/.env` still carries a dead `GEMINI_API_KEY` from the
  abandoned provider. `BADGES` in `mockData.ts` is now unused. HomePage metrics, StudySessionPage
  and the Zustand store are still on mock data — see the wiring table in `TODO.md`.

### Files that make up the quiz feature
- `server/lib/ai.ts` — `generateQuizFromText()`, `generateQuizFeedback()`
- `server/routes/ai.ts` — `POST /api/ai/generate-quiz`, `POST /api/ai/grade-quiz`
- `src/lib/api.ts` — `generateQuiz()`, `gradeQuiz()` + types
- `src/pages/QuizPage.tsx` — 4-state flow (loading / taking / results / error)
- `src/App.tsx` — `/quiz/:chapterId?courseId=` route
- `src/pages/CoursesPage.tsx` — "Take Quiz" button

## Critical project facts (do not re-derive)
- AI provider is **Groq `llama-3.3-70b-versatile`** — NOT Gemini, NOT Anthropic.
  Env var is `GROQ_API_KEY`.
- **The CBSE curriculum database is DROPPED.** Curriculum comes from per-chapter PDF
  upload (board-agnostic). Do not build curriculum seeding — see the DROPPED section
  in TODO.md.
- Stack: Vite + React + TS + Zustand + React Query, Express server, Supabase
  (auth + Postgres + Storage). `npm run dev:all` runs client (:5173) + server (:3001).

## How the founder wants you to work
- **Maximise quality, not cost.** Do not trim scope, skip reviews, or cut corners to
  save tokens. If a session gets expensive he will start a new one.
- **Before doing anything, list the full plan** — every feature/action you intend to
  perform — then execute them one by one. He wants to see the list first.
- **Verify before claiming.** Do not mark something done or wired based on what a doc
  or a subagent report says. Read the source and confirm. This caught four real errors
  in one session (a stale env var, an unwired Zustand store, and two false "done" claims).
- **Ask before merging or committing.** Never push to main unprompted.
- Use subagents only where they genuinely help; they were the main cost driver last time
  (~$140, from running implementer + spec reviewer + quality reviewer per task).

## Task list — in priority order

Items 1–4 of the previous list (merge, quiz E2E, ProgressPage, rate limiting) are **all done**.

1. **P2 — Deploy.** Railway (server) + Vercel env vars + CORS. The biggest blocker; the app only
   runs on the laptop today. Needs the founder's own accounts — Claude cannot do this alone.
   Railway env: `GROQ_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL`, `PORT`,
   and `AI_DAILY_LIMIT`. Vercel env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
   `VITE_SERVER_URL` (Railway URL, Production only).
2. **Push `main` to `origin`** — ~14 commits have never left the laptop.
3. **P0 — Forgot-password flow.** Still the only P0; a user who forgets their password is locked out.
4. **P1 — Wire the remaining mock surfaces**: HomePage metrics, StudySessionPage, Zustand store.
5. **P1 — Empty/error states and the 375px mobile audit** (QuizPage has never been seen on a phone).

## Environment gotchas discovered this session
- **Do not point `.claude/launch.json` at `dev:all`.** The preview harness injects `PORT` from that
  file's `port` field, so the Express server inherits `5173` and collides with Vite. Keep it on
  `dev` (client only) and run the server separately.
- `tsx watch` does **not** reload `.env` — restart the server process after changing a key.

## Environment gotchas (Windows)
- A **GateGuard hook** demands you "present facts" before the first Bash command and
  before the first Edit/Write. State the facts it asks for, then retry the same
  operation — it is not an error.
- A **broken PostToolUse hook** prints `check-sql-files.py: No such file or directory`
  after every edit. Stale plugin path, completely harmless. Ignore it; edits succeed.
- Bash and PowerShell tools are both available and take different syntax.

---

## Keeping this file useful

Update this file at the end of any session that changes the branch state, ships a
feature, or changes the priority order. A stale handoff is worse than none — it makes
the next session confidently wrong.
