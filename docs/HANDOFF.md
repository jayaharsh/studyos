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
- **Branch:** `feat/quiz-generation` (NOT merged to main). 8 commits, HEAD `1bae11a`.
- **Working tree:** clean, with one exception — `PROJECT_studyOS.md` at the repo root is
  untracked and is a byte-identical duplicate of the committed `docs/PROJECT_studyOS.md`.
  Safe to delete the root copy.
- **Committed in `1bae11a`:** `CLAUDE.md` (new, auto-loads every session), this handoff,
  the verified `TODO.md`, and the strategy docs. `.gitignore` now excludes
  `vite.config.js`, `vite.config.d.ts`, and `ruvector.db`.
- **Last feature shipped:** AI quiz generation, end to end. Server generates 5 MCQs
  from `documents.extracted_text` -> student takes it -> server grades -> flags weak
  topics -> AI feedback -> logs to `assessments`. Two-stage code-reviewed,
  `tsc --noEmit` clean on client and server, final whole-feature review returned
  READY TO SHIP.
- **NOT verified:** the quiz has never been click-tested in a browser. Backend was
  smoke-tested only (both routes return 400 on empty body = correctly wired, not 404;
  client serves 200). The full flow — Take Quiz -> answer 5 -> submit -> results -> row
  in `assessments` -> AI cites it in chat — is unproven.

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
1. **Merge `feat/quiz-generation`** — ask before merging.
2. **Run the quiz E2E in the browser.** The founder must do the login himself — Claude
   cannot enter passwords. Walk him through it and verify the `assessments` row lands
   correctly.
3. **P1 — Wire ProgressPage to Supabase.** Highest-value wiring left: quiz results are
   real data currently sitting unused. Surface `topics_tested` as the weak-topic view.
4. **P1 — Rate limiting on all three AI routes** (`/chat`, `/analyze-pdf`,
   `/generate-quiz`). Must land before deploy — unmetered LLM endpoints are a cost leak.
   `/generate-quiz` is the most expensive single request (ships up to 20k chars/call).
5. **P2 — Deploy.** Railway (server) + Vercel env vars + CORS. Biggest blocker; the app
   only runs on the laptop today.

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
