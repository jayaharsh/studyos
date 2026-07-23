# StudyOS — Master TODO

> All remaining work, ordered by priority. Updated after each session.
> P0 = app broken without it. P1 = needed for beta. P2 = deploy. P3 = polish. P4 = post-beta.
>
> **Status claims in this file were verified against the source on the last update** — not carried over on trust. If you change wiring, re-verify before ticking a box.

---

## 🚧 In flight (pick up here)

- **Branch `feat/quiz-generation` is committed but NOT merged to main.** 7 commits, two-stage code-reviewed, `tsc --noEmit` clean on both client and server.
- **Quiz E2E was never run in a browser.** Backend was smoke-tested — server boots, `POST /api/ai/generate-quiz` and `POST /api/ai/grade-quiz` both return 400 on an empty body (routes correctly wired, not 404), client serves 200. But the full click-through is **unverified**: Take Quiz → answer 5 → submit → results screen → row lands in `assessments` → AI cites it in a later chat. Do this before trusting the feature.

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
| **ProgressPage** | ❌ mock | `ProgressPage.tsx:12` imports `COURSES`, `SYLLABUS_TOTALS`, `STREAK_COUNT`, `BADGES` |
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

- [ ] **Wire ProgressPage to Supabase** ⬅️ *highest-value wiring left — quiz results are real data sitting unused*
  - Replace mock `COURSES` / `STREAK_COUNT` / `BADGES` (`ProgressPage.tsx:12`)
  - Read real `assessments` rows (quiz results already land there)
  - Surface `topics_tested` as the weak-topic view — this is the payoff of the whole quiz feature
  - Real streak from `user_activity`
  - Loading + empty state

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

- [ ] **Rate limiting on AI endpoints** ⬅️ *must land before deploy — unmetered LLM endpoints are a live cost leak*
  - Track queries per user per day in Supabase
  - Free tier: 5 queries/day → upgrade prompt on 6th; Pro: unlimited
  - Server-side enforcement, not frontend
  - **Meter all three expensive routes:** `/api/ai/chat`, `/api/ai/analyze-pdf`, `/api/ai/generate-quiz`. Quiz generation sends up to 20k chars of chapter text per call — it is the most expensive single request in the app.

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

*Last updated: Jul 2026 — wiring status verified against source, not carried over on trust.*
*Next immediate task: **merge `feat/quiz-generation` → run the quiz E2E → P2 deploy + rate limiting**. The product loop is built end to end; it now needs to be reachable at a URL and metered before real users touch it.*
