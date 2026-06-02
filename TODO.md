# StudyOS — Master TODO

> All remaining work, ordered by priority. Updated after each session.
> P0 = app broken without it. P1 = needed for beta. P2 = deploy. P3 = polish. P4 = post-beta.

---

## ✅ Done

- Vite + React + TypeScript setup
- GitHub repo + Vercel deploy config
- Supabase project + full schema SQL
- Environment validation (`src/lib/env.ts`)
- Supabase auth — login, signup, session persistence, route guards
- AuthContext with profile state
- App.tsx with all route guards (Auth, PublicOnly, Onboarding, Session)
- Zustand store stripped to sessions only
- AI-first HomePage (chat fills viewport, metrics + sessions below)
- Conversational AI onboarding (chat, not a form)
- Express server with Gemini 2.0 Flash
- Dynamic system prompt builder (live Supabase data)
- Onboarding system prompt (separate, focused)
- AI tool definitions: `update_profile`, `mark_chapters_done`, `add_study_session`, `log_assessment`, `complete_onboarding`
- POST /api/ai/chat with full agentic loop
- Navbar with 4 tabs (AI Tutor removed)
- `src/lib/api.ts` — sendChat() frontend client
- AI_MODEL_DECISION.md in repo

---

## P0 — App doesn't work without these

- [ ] **CBSE curriculum database** (`src/data/curriculum/cbse.ts`)
  - Chapter names + topics for Grades 11 & 12 (priority)
  - Subjects: Physics, Chemistry, Mathematics, Biology
  - Textbook: NCERT (primary), RD Sharma for Maths
  - Source from ncert.nic.in — real names only, never invented
  - Grade 9–10 can follow after launch

- [ ] **Curriculum seeding function** (server-side)
  - Called by AI after onboarding completes
  - Creates `courses` + `chapters` rows in Supabase from curriculum data
  - Sets chapter status: done/in_progress/locked based on what student reported
  - Without this, Courses/Plan pages are empty after onboarding

- [ ] **Add `seed_curriculum` and `set_textbook` tools** to server
  - `set_textbook(subject, textbook)` — called during onboarding per subject
  - `seed_curriculum(grade, board, subjects)` — triggers course/chapter creation

- [ ] **Install React Query** (`@tanstack/react-query`)
  - Add QueryClientProvider to App.tsx
  - Needed before wiring any page to Supabase

- [ ] **Verify Supabase RLS policies are active**
  - Run in Supabase SQL editor: check that all tables have RLS enabled
  - Add policies if missing: users can only read/write their own rows
  - Currently unverified — could be a serious security gap

- [ ] **Forgot password flow**
  - Add "Forgot password?" link to LoginPage
  - Create ForgotPasswordPage (calls `supabase.auth.resetPasswordForEmail`)
  - Create ResetPasswordPage (handles the magic link redirect)

---

## P1 — Beta features (real data, real product)

- [ ] **Wire CoursesPage to Supabase**
  - Replace mockData COURSES with React Query fetch from `courses` + `chapters`
  - Show enrolled subjects as cards with real progress
  - Loading + empty state (no courses yet → "complete onboarding to see your syllabus")

- [ ] **Wire CourseDetailPage to Supabase**
  - Chapter list with real status (done/in_progress/locked)
  - Loading + empty state

- [ ] **Wire PlanPage to Supabase**
  - Replace mock sessions with `study_sessions` table query
  - Today's view + week view
  - Loading + empty state (no sessions → "tell the AI about your schedule")

- [ ] **Wire ProgressPage to Supabase**
  - Replace mock assessments, streak, badges with real data
  - Real streak calculation from `user_activity` table
  - Loading + empty state

- [ ] **Wire StudySessionPage to Supabase**
  - Active session reads from real `study_sessions` row
  - On complete: writes notes + status back to DB
  - On exit: updates status

- [ ] **Wire HomePage metrics to Supabase**
  - Streak count — real from `user_activity`
  - Weekly hours — real from `user_activity`
  - Syllabus % — real from chapters done/total

- [ ] **Empty states on all pages**
  - Courses: no courses seeded yet
  - Plan: no sessions scheduled
  - Progress: no assessments logged
  - Each empty state should include an AI prompt nudge

- [ ] **Error states on all pages**
  - What shows when Supabase is unreachable
  - What shows when AI server is down

- [ ] **Rate limiting on AI endpoint**
  - Track queries per user per day in Supabase
  - Free tier: 5 queries/day → show upgrade prompt on 6th
  - Pro tier: unlimited
  - Server-side enforcement, not frontend

- [ ] **Mobile layout audit**
  - Test every screen at 375px (iPhone SE)
  - Fix any overflow, font size, tap target issues
  - Minimum 44px tap targets on all buttons

---

## P2 — Deploy

- [ ] **Railway deploy for Express server**
  - Create Railway project, connect GitHub repo
  - Set env vars: `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_URL` (Vercel domain), `PORT`
  - Get Railway URL (e.g. `https://studyos-server.up.railway.app`)

- [ ] **Update VITE_SERVER_URL on Vercel**
  - Set to Railway URL in Vercel dashboard → Environment Variables
  - Set for Production environment only (keep localhost for Preview/Dev)

- [ ] **Set all env vars on Vercel dashboard**
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SERVER_URL` (Railway URL)

- [ ] **CORS fix for production**
  - `FRONTEND_URL` on Railway must match actual Vercel domain
  - Test that AI calls work from the deployed frontend

---

## P3 — Polish before beta

- [ ] **PWA setup** (`vite-plugin-pwa`)
  - Installable on Android/iPhone home screen
  - Offline fallback page
  - App icon + splash screen
  - Service worker for asset caching

- [ ] **Real streak system**
  - Write to `user_activity` when session is completed
  - Calculate streak from consecutive days with completed sessions
  - Reset on missed day

- [ ] **Sentry error monitoring** (free tier)
  - Install in frontend and server
  - Catch unhandled errors in production
  - Critical for beta — students won't tell you when something breaks

- [ ] **PostHog analytics** (free tier)
  - Track: onboarding completion, AI messages sent, sessions started/completed
  - Drop-off points in the onboarding flow

- [ ] **Performance pass**
  - Lazy load route components (`React.lazy` + `Suspense`)
  - Add Supabase DB indexes on frequently queried columns (`user_id`, `date`, `status`)

---

## P4 — Post-beta

- [ ] **POST /api/ai/diagnostic endpoint**
  - Called after `log_assessment` tool fires
  - Returns: weakTopic, steps[], insight

- [ ] **Understanding probes**
  - After chapter marked done, AI asks: "Did you fully understand this or just cover it?"
  - Writes `understanding` field to chapters table

- [ ] **Razorpay payment integration**
  - Pro plan: ₹199/month or ₹1,499/year
  - Paywall triggers: 3rd subject on free, 6th AI query/day
  - Webhook to update user tier in DB

- [ ] **Resend transactional emails**
  - Welcome email
  - Weekly progress report
  - Re-engagement after 3 missed days

- [ ] **Document upload (PDF/DOCX)**
  - Supabase Storage bucket
  - Upload UI in AI chat
  - POST /api/ai/extract-topics endpoint
  - AI maps extracted topics to chapters via tool call

- [ ] **Pre-exam mode**
  - Triggered when exam is ≤ 3 days away
  - AI reshuffles plan to prioritise revision

- [ ] **Shareable weekly progress cards**
  - Generated image: streak, hours, chapters done
  - Share to WhatsApp/Instagram

- [ ] **Badge system**
  - First session, 7-day streak, first test logged, etc.

- [ ] **Push notifications** (PWA)
  - Daily study reminder at preferred time
  - Exam reminder (day before)
  - Streak at-risk alert

- [ ] **ICSE curriculum data** (Month 2)
  - Selina + Frank textbooks

- [ ] **State board curriculum data** (Month 3)

- [ ] **Teacher dashboard** (Month 3)

- [ ] **Parent dashboard + weekly email** (Month 3)

---

## Legal & Compliance

- [ ] **Privacy Policy** — required before public launch (DPDP Act 2023)
- [ ] **Terms of Service** — subscription terms, acceptable use

---

## Technical Debt

- [ ] Add `server_test.log`, `vite.config.d.ts`, `vite.config.js`, `ruvector.db` to `.gitignore`
- [ ] Delete `src/pages/AITutorPage.tsx` — dead code, route redirects to /
- [ ] Migrate all data fetching to React Query once installed (currently some raw `useEffect`)

---

*Last updated: Jun 2026*
*Next immediate task: CBSE curriculum database*
