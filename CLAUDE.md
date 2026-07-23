# StudyOS

AI-first study companion for Indian high-school students. The student uploads a chapter
PDF; the AI reads it, builds a dated study plan, generates quizzes from it, grades them,
and tracks weak topics over time.

**Resuming work?** Read `docs/HANDOFF.md` first — it has the exact branch/commit state
and the current task list. Then `TODO.md` for the full backlog.

---

## Facts that are easy to get wrong

- **AI provider is Groq — `llama-3.3-70b-versatile`.** Not Gemini, not Anthropic.
  Env var is `GROQ_API_KEY`. (Gemini was tried and abandoned: free tier was quota-0.)
  Rationale in `AI_MODEL_DECISION.md`.
- **The CBSE curriculum database is DROPPED.** Curriculum comes from per-chapter PDF
  upload, which is board-agnostic and already shipped. Do not build curriculum seeding,
  `seed_curriculum`, or `set_textbook` — see the DROPPED section in `TODO.md`.
- **`src/data/mockData.ts` is not purely mock.** It exports `SUBJECT_PALETTE`, a live
  design token used by `SubjectChip` and `SubjectDot`. Extract that before deleting it.
- Several pages still render mock data (Progress, HomePage metrics, StudySession, and
  the Zustand store). `TODO.md` has a verified wiring-status table — trust it over
  assumptions.

## Stack

Vite + React 18 + TypeScript, Zustand, React Query, Tailwind, React Router.
Express + TypeScript server. Supabase for auth, Postgres, and Storage.

```bash
npm run dev:all     # client :5173 + server :3001 together
npm run typecheck   # tsc --noEmit (client)
```

The server has its own `package.json`; typecheck it from `server/` with `npx tsc --noEmit`.

## Layout

```
src/pages/          route components
src/hooks/useStudyData.ts   React Query hooks (useCourses, useSessions, useDocuments…)
src/lib/api.ts      server client (sendChat, sendPdf, generateQuiz, gradeQuiz)
server/lib/ai.ts    Groq calls + tool definitions
server/routes/ai.ts endpoints: /chat /analyze-pdf /document-url /generate-quiz /grade-quiz
```

Supabase tables: `profiles`, `courses`, `chapters`, `documents`, `study_sessions`,
`assessments`, `user_activity`, plus `conversations` / `messages` for chat history.
RLS is owner-scoped on all of them.

## How to work here

- **Quality over token cost.** Don't trim scope or skip reviews to save tokens; the
  founder will start a fresh session if one gets expensive.
- **List the plan before executing.** State every action you intend to take, then do
  them one at a time.
- **Verify before claiming.** Never mark something done or wired based on what a doc,
  a status table, or a subagent report says — read the source and confirm. Doing this
  has repeatedly caught false "done" claims and stale env vars in this repo.
- **Ask before committing or merging.** Never push to main unprompted.
- Never commit build artifacts (`vite.config.js`, `vite.config.d.ts`) or `ruvector.db`.

## Environment (Windows)

- A **GateGuard hook** requires you to "present facts" before the first Bash command and
  the first Edit/Write of a session. State what it asks, then retry the same operation —
  it is not an error.
- A broken PostToolUse hook prints `check-sql-files.py: No such file or directory` after
  edits. Harmless stale plugin path; the edit succeeded. Ignore it.
- Both Bash and PowerShell tools are available and take different syntax.
