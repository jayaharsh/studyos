# StudyOS — Master TODO

> All remaining work, ordered by priority. Updated after each session.
> P0 = app broken without it. P1 = needed for beta. P2 = deploy. P3 = polish. P4 = post-beta.
>
> **Status claims in this file were verified against the source on the last update** — not carried over on trust. If you change wiring, re-verify before ticking a box.

---

## 🚧 In flight (pick up here)

- **Next task is P2 deploy** — Railway + Vercel + CORS. It is the only thing standing between the product and real users. Needs the founder's accounts; Claude cannot do it alone.
- **`main` is ~14 commits ahead of `origin/main` and has never been pushed.** Nothing is on GitHub yet.
- **Set `AI_DAILY_LIMIT` in `server/.env`** (e.g. `50`) before developing, or you will lock yourself out after 5 AI requests/day. Rate limiting is live and enforcing.

---

## ✅ Shipped

### Quiz / test generation (latest session)
The core comprehension differentiator. Chapter text already lives in `documents.extracted_text`; the quiz is generated from it — no curriculum database needed.

- `server/lib/ai.ts` — `generateQuizFromText()` (Groq JSON mode, 5 MCQs, defensive parsing, option items type-guarded, `correctIndex` bounds-checked against the option list) and `generateQuizFeedback()` (2–3 sentence advisor note referencing weak topics)
- `server/routes/ai.ts` — `POST /api/ai/generate-quiz` (reads `documents.extracted_text` scoped by `chapter_id` + `user_id`) and `POST /api/ai/grade-quiz` (server-side grading, weak-topic derivation, assessment insert)
- `src/lib/api.ts` — `generateQuiz()` / `gradeQuiz()` + shared quiz types
- `src/pages/QuizPage.tsx` — 4-state flow: loading → taking (one question at a time, A–D options, progress bar) → results (score, %, weak-topic chips, advisor note, retake) → error
- `src/App.tsx` — `/quiz/:chapterId?courseId=` route, inside the auth + onboarding guards
- `src/pages/CoursesPage.tsx` — "Take Quiz" button on any chapter that has an uploaded PDF
- Grading writes to `assessments`: `name` (server-authoritative chapter name), `scored`, `total`, `topics_tested` (= weak topics), `date`. The system prompt builder already reads assessments, so the AI can reference quiz results in later conversations.
- **Known trade-off, documented in code:** `correctIndex` is echoed back from the client. Acceptable for MVP — a student can only fake their own score, and nothing gates on it. See P4 hardening.

### Earlier this cycle
- **AI provider is Groq** (`llama-3.3-70b-versatile`), NOT Gemini/Anthropic. Gemini free tier was quota-0; Groq works. Model string in `server/lib/ai.ts`.
- **PDF upload + analysis pipeline** — student uploads a chapter PDF → server extracts text (`pdf-parse` v2), stores file in Supabase Storage (`chapter-pdfs` bucket) + extracted text in `documents.extracted_text`, AI analyzes (subject/chapter/topics/estimated hours via JSON mode), creates `courses` + `chapters` rows, asks position → builds a dated plan in `study_sessions`.
- **PDF viewer** — Course detail → Materials opens stored PDFs via server-signed URL (`POST /api/ai/document-url`).
- **Chat history persistence + multiple named conversations** (ChatGPT-style sidebar). Tables: `conversations`, `messages` (with `conversation_id`). Files: `src/lib/conversations.ts`, `src/lib/messages.ts`, rewritten `HomePage.tsx`.
- **Settings page + avatar dropdown** (Settings / Sign out) — `src/pages/SettingsPage.tsx`.
- **Onboarding made reliable** — server deterministically extracts grade/board/subjects/name from the conversation (`extractOnboardingProfile`) and marks `onboarding_complete`; `update_profile` upserts so missing rows get created.
- **Auth deadlock fixed** — profile fetch deferred out of `onAuthStateChange` (was hanging).
- **`onboarding_complete` column added** to profiles (was missing — root cause of redirect failures).
- AI prompt hardened: never leak tool names, only call tools on actionable messages.
- `concurrently` added — `npm run dev:all` runs client + server together.

### Foundation
- Vite + React + TypeScript setup
- GitHub repo + Vercel deploy config
- Supabase project + full schema SQL
- Environment validation (`src/lib/env.ts`)
- Supabase auth — login, signup, session persistence, route guards
- AuthContext with profile state
- App.tsx with all route guards (Auth, PublicOnly, Onboarding, Session)
- AI-first HomePage (chat fills viewport, metrics + sessions below)
- Conversational AI onboarding (chat, not a form)
- Express server + dynamic system prompt builder (live Supabase data)
- Onboarding system prompt (separate, focused)
- AI tool definitions: `update_profile`, `mark_chapters_done`, `add_study_session`, `log_assessment`, `complete_onboarding`
- `POST /api/ai/chat` with full agentic loop
- Navbar with 4 tabs (AI Tutor removed from nav)
- `src/lib/api.ts` — `sendChat()` frontend client
- AI_MODEL_DECISION.md in repo
- React Query installed, QueryClientProvider wraps app (30s staleTime, retry 1, no refetch on focus)
- Supabase RLS verified — all 7 tables, owner-scoped ALL policies (`auth.uid() = user_id`; chapters via parent course; profiles via id)

---

## ❌ DROPPED — strategy pivot (do NOT build)

The **CBSE curriculum database is dropped**. Curriculum now comes from **PDF-upload-per-chapter**, which is board-agnostic and already shipped. These are dead unless the founder explicitly revisits:

- ~~CBSE curriculum database (`src/data/curriculum/cbse.ts`)~~ — replaced by the PDF pipeline
- ~~Curriculum seeding function (server-side)~~ — the PDF pipeline creates courses + chapters directly
- ~~`seed_curriculum` and `set_textbook` tools~~ — not needed
- ~~ICSE curriculum data~~ / ~~State board curriculum data~~ — board-agnostic by design now

*This pivot deleted the single largest block of P0 work. Don't let it creep back in.*

---

## 📊 Real-data wiring status (verified against source)

| Surface | State | Evidence |
|---|---|---|
| CoursesPage | ✅ real | imports `useCourses`/`useCourse`/`useDocuments`/`useAssessments` |
| CourseDetailPage | ✅ real | same file, renders `course.chapters` |
| PlanPage | ✅ real | imports `useSessions`, `useCourses` |
| QuizPage | ✅ real | `useCourse` + quiz API |
| HomePage — chat | ✅ real | `sendChat`, `sendPdf`, conversations/messages |
| **HomePage — metrics** | ❌ mock | `HomePage.tsx:20` imports `STREAK_COUNT`, `WEEKLY_HOURS`, `SYLLABUS_TOTALS` |
| ProgressPage | ✅ real | imports `useCourses`/`useAssessments`/`useSessions`; browser-verified against live rows |
| **StudySessionPage** | ❌ mock | `StudySessionPage.tsx:10` imports `COURSES` |
| **Zustand store** | ❌ mock | `useAppStore.ts:4` imports `TODAY_SESSIONS` |

---

## P0 — App doesn't work without these

- [ ] **Forgot password flow**
  - Add "Forgot password?" link to LoginPage
  - Create ForgotPasswordPage (calls `supabase.auth.resetPasswordForEmail`)
  - Create ResetPasswordPage (handles the magic link redirect)
  - Without this, any user who forgets their password is permanently locked out

---

## P1 — Beta features (real data, real product)

- [x] **Wire CoursesPage to Supabase** ✅ verified
- [x] **Wire CourseDetailPage to Supabase** ✅ verified — chapter list w/ real status, Materials, Performance tab
- [x] **Wire PlanPage to Supabase** ✅ verified

- [x] **Wire ProgressPage to Supabase** ✅ verified in browser against live data
  - Reads `useCourses` / `useAssessments` / `useSessions`; loading, error and empty states added
  - `topics_tested` surfaced as a ranked "Topics to revisit" card — the payoff of the quiz feature
  - **Streak comes from completed `study_sessions`, NOT `user_activity`.** That table exists but is
    empty and has zero writers anywhere in the codebase, so building on it would have shown a fake
    number. One-line source swap once the P3 streak system ships.
  - **Badges grid was dropped**, not wired — the badge system is unbuilt (P4). Rendering fake earned
    achievements was worse than omitting the section. `BADGES` in `mockData.ts` is now unused.

- [ ] **Wire HomePage metrics to Supabase**
  - Replace mock imports at `HomePage.tsx:20`
  - Streak count — real from `user_activity`
  - Weekly hours — real from `user_activity`
  - Syllabus % — real from chapters done/total

- [ ] **Wire StudySessionPage to Supabase**
  - Replace mock `COURSES` import (`StudySessionPage.tsx:10`)
  - Active session reads from real `study_sessions` row
  - On complete: writes notes + status back to DB
  - On exit: updates status

- [ ] **Wire Zustand store off mock sessions**
  - `useAppStore.ts:4` still seeds from `TODAY_SESSIONS`
  - Either drive it from `useSessions` or drop the session slice entirely (React Query may already cover it)

- [x] **Rate limiting on AI endpoints** ✅ live and verified (limit=1 test: 1st call passed, 2nd returned 429)
  - `ai_usage` table + `consume_ai_quota()` function — **already applied to the production Supabase**.
    Schema kept in `server/db/ai_usage.sql` (idempotent; re-runnable).
  - Counting + enforcement happen inside one Postgres function (`SELECT … FOR UPDATE`) so concurrent
    requests can't race past the limit, and a blocked user's counter stops incrementing.
  - **Fails OPEN** if the quota check itself errors — a metering outage costs accuracy, not availability.
  - Quota is **shared across** `/chat`, `/analyze-pdf`, `/generate-quiz` (verified), not per-route.
    Not metered: `/document-url` (no LLM call) and `/grade-quiz` (would strand a student mid-quiz that
    `/generate-quiz` already charged for).
  - Limit is `AI_DAILY_LIMIT`, default 5. **No Pro tier**: `profiles` has no plan column and payments
    are unbuilt, so "Pro: unlimited" is deferred to the Razorpay item in P4.

- [ ] **Empty states on all pages**
  - Courses: no courses uploaded yet
  - Plan: no sessions scheduled
  - Progress: no assessments logged
  - Each empty state should include an AI prompt nudge

- [ ] **Error states on all pages**
  - What shows when Supabase is unreachable
  - What shows when the AI server is down

- [ ] **Mobile layout audit**
  - Test every screen at 375px (iPhone SE) — **including the new QuizPage**, which has never been seen on a phone
  - Fix overflow, font size, tap target issues
  - Minimum 44px tap targets

---

## P2 — Deploy ⬅️ BIGGEST BLOCKER — the app only runs on the laptop today

- [ ] **Railway deploy for Express server**
  - Create Railway project, connect GitHub repo
  - Env vars: `GROQ_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL` (Vercel domain), `PORT`
  - Note: it's `GROQ_API_KEY`, not `GEMINI_API_KEY` — the provider changed
  - Get Railway URL (e.g. `https://studyos-server.up.railway.app`)

- [ ] **Set all env vars on Vercel dashboard**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SERVER_URL` → Railway URL, Production environment only (keep localhost for Preview/Dev)

- [ ] **CORS fix for production**
  - `FRONTEND_URL` on Railway must match the actual Vercel domain
  - Verify AI calls work from the deployed frontend (chat, PDF upload, quiz)

---

## P3 — Polish before beta

- [ ] **PWA setup** (`vite-plugin-pwa`) — installable on Android/iPhone, offline fallback, app icon + splash, service worker asset caching
- [ ] **Real streak system** — write to `user_activity` on session complete, calculate from consecutive days, reset on miss
- [ ] **Sentry error monitoring** (free tier) — frontend + server. Critical for beta; students won't report breakage.
- [ ] **PostHog analytics** (free tier) — onboarding completion, AI messages, sessions started/completed, **quizzes taken + score distribution**, onboarding drop-off points
- [ ] **Performance pass** — lazy load routes (`React.lazy` + `Suspense`), Supabase indexes on `user_id`, `date`, `status`

---

## P4 — Post-beta

- [x] **Document upload (PDF/DOCX)** ✅ shipped — Storage bucket, upload UI, text extraction, AI maps topics to chapters

- [ ] **`POST /api/ai/diagnostic` endpoint** — *partially superseded*
  - `grade-quiz` already returns `weakTopics` + an AI feedback string
  - Remaining gap: a structured `steps[]` remediation plan — what to actually *do* about a weak topic

- [ ] **Quiz hardening** (deferred from the quiz code review as MVP-acceptable)
  - `quiz_sessions` table so `correctIndex` lives server-side and grading can't be tampered with
  - Question variety across retakes — currently re-generates from the same chapter text, so retakes may repeat
  - Difficulty calibration / adaptive follow-up on weak topics

- [ ] **Understanding probes** — after a chapter is marked done, AI asks "did you fully understand this or just cover it?" → writes `understanding` to chapters
- [ ] **Razorpay payments** — Pro ₹199/mo or ₹1,499/yr; paywall at 3rd subject / 6th AI query per day; webhook updates tier
- [ ] **Resend transactional emails** — welcome, weekly progress report, re-engagement after 3 missed days
- [ ] **Pre-exam mode** — when an exam is ≤3 days out, AI reshuffles the plan toward revision
- [ ] **Shareable weekly progress cards** — generated image (streak, hours, chapters done) for WhatsApp/Instagram
- [ ] **Badge system** — first session, 7-day streak, first quiz taken, etc.
- [ ] **Push notifications** (PWA) — daily reminder, exam reminder, streak-at-risk
- [ ] **Teacher dashboard** (Month 3)
- [ ] **Parent dashboard + weekly email** (Month 3)

---

## Legal & Compliance

- [ ] **Privacy Policy** — required before public launch (DPDP Act 2023)
- [ ] **Terms of Service** — subscription terms, acceptable use

---

## Technical Debt

- [ ] Add `server_test.log`, `dev-smoke.log`, `vite.config.d.ts`, `vite.config.js`, `ruvector.db` to `.gitignore`
- [ ] Delete `src/pages/AITutorPage.tsx` — dead code, route redirects to `/`, still imports `mockAIResponse`
- [ ] **Extract `SUBJECT_PALETTE` out of `src/data/mockData.ts` before deleting that file.** It's a real design token (line 19) consumed by live `SubjectChip.tsx` and `SubjectDot.tsx` — `mockData.ts` is not purely mock and cannot simply be removed once the pages are wired.
- [ ] `analyzeChapterText()` in `server/lib/ai.ts` has a bare `JSON.parse` with no try/catch — a malformed model response crashes the PDF upload flow. The quiz functions fixed this pattern; backport it.
- [ ] Migrate remaining raw `useEffect` data fetching to React Query

---

*Last updated: 24 Jul 2026 — wiring status verified against source, not carried over on trust.*
*Next immediate task: **P2 deploy** (Railway + Vercel + CORS). The quiz branch is merged, the quiz
loop is browser-verified end to end, ProgressPage runs on real data, and the AI routes are metered.
The only thing left before real users is a URL.*
