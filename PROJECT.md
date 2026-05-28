# StudyOS — Project Context for Claude Code

> Read this file completely before every session. Do not assume context from previous sessions.

---

## What This Is

StudyOS is a curriculum-native AI study operating system for Indian students from Grade 7 through college. It is not an EdTech content platform. It does not serve videos or courses. It is a study operating system — it starts from the student's actual board, grade, subjects, and syllabus, and navigates them through their academic life intelligently.

The core insight: every competitor is material-first. They assume the student already has their material and help them process it faster. StudyOS is the only platform that starts from the curriculum itself — the exact board, chapters, topics, and test schedule a student actually lives inside — and builds everything around that.

**The AI is the interface. Everything else is infrastructure the AI manages.**

---

## The Problem We Are Solving

Students fail not because they don't study — but because:

1. They don't know what to study first (prioritisation paralysis)
2. They confuse covering a chapter with understanding it (coverage vs comprehension gap)
3. They get marks back and never find out why they scored what they scored (no diagnostic feedback loop)
4. Their plans are static and collapse the moment life changes (rigid timetables)
5. No tool knows their actual syllabus — everything is generic

The sister case study: a student who made perfect timetables every week, studied consistently, and still scored 60%. The problem was never discipline. It was that no tool told her which concept broke her marks and what to do about it.

---

## Core Product Philosophy

- **The AI is the entry point** — the first screen after login is a chat interface with the AI, not a dashboard
- **The student talks, the AI acts** — "I have a Physics exam next Friday on chapters 4 and 5" → exam added to DB, plan reshuffled, revision sessions created automatically
- **Comprehension over completion** — the platform tracks whether a student understood a chapter, not just whether they marked it done
- **Curriculum-native** — every feature is built around the student's actual NCERT/board syllabus, not generic content
- **Longitudinal** — the platform grows with the student across years, building academic history that compounds in value
- **Zero settings pages** — the student never navigates to a settings page to update anything. They tell the AI. The AI acts.

---

## Onboarding Architecture — IMPORTANT

### The Decision: Conversational AI Onboarding

The onboarding is **not** a traditional multi-step form dashboard. It is a **guided AI conversation** that collects structured data through dialogue.

**Why conversational onboarding:**
- The AI can ask smarter follow-up questions than a static form
- If a student says something ambiguous ("I take Science"), the AI asks for clarification ("Is that integrated Science or separate Physics, Chemistry, Biology?") — a form cannot do this
- The conversation feels natural and sets the tone for the entire product
- Students are more likely to give accurate, complete information in a conversation than by filling out forms

**What the onboarding conversation must capture — in order:**

1. **Grade** — "What grade are you in?" → AI parses response, confirms: "Got it — you're in Grade 11"
2. **Board** — "Which board are you under?" → CBSE / ICSE / State board / College. If State board, ask which state.
3. **Subjects** — "What subjects are you taking?" → AI extracts subject names, asks for clarification on ambiguity. Confirms the list back to the student.
4. **Textbooks** — For each subject: "Which textbook does your school use for [subject]?" → NCERT / RD Sharma / S. Chand / Other. This determines which chapter map to load.
5. **Current progress** — "Which chapters have you already covered this semester in [subject]?" → This is CRITICAL. AI asks for each subject. Student tells it which chapters are done. This is written to the DB immediately so the first plan is accurate.
6. **Upcoming exams** — "Do you have any exams coming up?" → If yes: which subject, what date, which chapters/topics.
7. **Study preferences** — "When do you usually study?" and "How many hours a day can you give?" → Sets the plan generation parameters.
8. **Name** — "What should I call you?" → Saved to profile.

**At each step the AI must:**
- Parse the student's natural language response into structured data
- Call the appropriate tool to write that data to Supabase immediately
- Confirm what it understood: "Got it — I've added Physics, Chemistry, and Maths. Anything else?"
- Ask for clarification if the response is ambiguous — never make assumptions

**Example onboarding conversation flow:**
```
AI:   "Hey! I'm your StudyOS AI. Let's get you set up.
       What grade are you in?"

User: "I'm in 11th grade, CBSE"

AI:   "Perfect — Grade 11, CBSE. What subjects are you taking?"
      [tool call: set_grade('11'), set_board('CBSE')]

User: "Maths, Physics, Chemistry and Computer Science"

AI:   "Got it. For Maths — does your school use NCERT,
       RD Sharma, or a different textbook?"

User: "RD Sharma for Maths, NCERT for the rest"

AI:   "Makes sense. Now — how far are you in Maths right now?
       Which chapters have you already covered?"
      [tool call: set_subjects(['Mathematics','Physics','Chemistry','Computer Science'])]
      [tool call: set_textbook('Mathematics', 'RD Sharma')]

User: "I've done the first 4 chapters"

AI:   "So chapters 1–4 of RD Sharma are done. That takes you
       through Sets, Relations, Trigonometry, and Principle of
       Mathematical Induction. Should I mark all four as completed,
       or are some only partially done?"
      [tool call: mark_chapters_done('Mathematics', [1,2,3,4])]
```

**The onboarding ends when:**
- All subjects have textbooks assigned
- Chapter-level progress captured for each subject
- At least one exam added (or explicitly skipped)
- Study time preference captured
- Name captured

**After onboarding:** Immediately transition to the main AI chat interface. The AI opens with a personalised first message that references what was just set up and proposes the first study action.

### What NOT to build for onboarding
- No multi-step form UI with progress bars and chip selectors
- No dropdown menus for grade/board/subject selection
- No static onboarding screens
- The entire onboarding happens inside the AI chat interface

---

## UI Architecture — IMPORTANT REDESIGN FROM CLAUDE DESIGN VERSION

**The Claude Design prototype built a dashboard-first UI. That design is being replaced.**

The new UI is AI-first. Here is what changes:

### Home Screen (/)
- **Primary element:** Full-height AI chat interface, prominent, top of screen
- The AI chat is not a small widget — it is the main content of the page
- Below the chat (accessible by scrolling): compact metric cards (streak, weekly hours, syllabus coverage)
- Below metrics: today's sessions as a minimal list with Start buttons
- The student's first instinct when opening the app should be to talk to the AI

### Navigation
- Navbar remains with tabs: Home, Courses, Plan, Progress
- Remove "AI Tutor" as a separate tab — the AI is on the home screen, not in a separate section
- The AI is always accessible from the home screen, not hidden behind a tab

### Courses, Plan, Progress pages
- These pages are **read-only views** that the AI maintains
- Students visit them to see the state of things
- They do not need to update things here — updates happen through AI conversation
- Design these pages as clean, information-dense views without heavy edit/input UI

### Onboarding screen (/onboarding)
- Replace the 4-step form flow entirely
- New design: a clean, minimal chat interface — same visual style as the home AI chat
- The AI conducts the onboarding conversation here
- No form fields, no chip selectors, no step indicators
- Just a chat interface with the AI guiding the student through setup

---

## AI System Prompt Architecture

Every AI conversation receives a dynamically generated system prompt built from the student's live Supabase data. This is what makes the AI feel like it knows the student.

**System prompt template (generated fresh on every conversation start):**

```
You are the StudyOS AI — a personal academic advisor for this specific student.
You have complete, real-time access to their academic world.
You are not a generic assistant. You know this student deeply.
Every response must reference their actual situation. Never be generic.

STUDENT PROFILE
Name: {name}
Grade: {grade} | Board: {board}
Subjects: {subjects}

CURRENT SYLLABUS POSITION
{for each subject:}
- {subject}: Chapter {n} ({chapter_name}) — {status}
  Completed: Chapters 1–{n-1}
  WARNING if any: Chapter {x} covered but not understood

RECENT ASSESSMENT HISTORY (last 5)
{for each recent assessment:}
- {subject} {test_name} ({date}): {scored}/{total} ({pct}%)
  Weak topics: {topics}

UPCOMING EXAMS
{for each exam:}
- {subject}: {date} ({days} days away) — Topics: {topics}

STUDY PATTERNS
- Best performance window: {best_time} ({completion_rate}% completion)
- Current streak: {streak} days
- This week: {hours_done}h of {hours_goal}h goal

WEAK TOPICS (derived from assessment history)
{list of topics where student consistently drops marks}

YOUR CAPABILITIES
You have access to these tools. Use them whenever the student's
message implies an action — do not ask permission, just act and confirm:
- set_grade, set_board, set_subjects, set_textbook (onboarding)
- mark_chapters_done (bulk chapter progress update)
- add_exam (add upcoming test, reshuffle plan)
- log_assessment (record test result, trigger diagnostic)
- reshuffle_plan (regenerate study sessions)
- mark_topics_covered (update chapter progress)
- attach_document_to_chapter (map uploaded notes)

BEHAVIOUR RULES
- Always be specific. Reference the student's actual chapters, topics, scores.
- Never say "you should study hard" — say "spend 45 minutes on Electrostatics today, specifically Coulomb's Law where you dropped 8 marks last test"
- When the student gives you information (exam date, test result, chapter completed), act on it immediately via tool call, then confirm
- Ask clarifying questions when input is ambiguous — never assume
- Keep responses concise. Students are busy. One clear action at a time.
- You are the smartest academic advisor this student has ever had. Act like it.
```

---

## AI Tool Use (Function Calling) — Full List

```typescript
// ONBOARDING TOOLS
set_grade(grade: string)
set_board(board: string)
set_subjects(subjects: string[])
set_textbook(subject: string, textbook: string)
set_name(name: string)
set_study_preferences(times: string[], dailyGoal: string)

// PROGRESS TOOLS
mark_chapters_done(subject: string, chapterNumbers: number[])
mark_topics_covered(courseId: string, chapterId: string, topics: string[])
mark_chapter_understanding(chapterId: string, status: 'understood' | 'covered_not_understood')

// PLANNING TOOLS
add_exam(subject: string, date: string, topics: string[])
reshuffle_plan(reason: string)
add_study_session(subject: string, topic: string, durationMinutes: number, date: string)

// ASSESSMENT TOOLS
log_assessment(subject: string, name: string, scored: number, total: number, topicsTested: string[])

// DOCUMENT TOOLS
attach_document_to_chapter(fileUrl: string, extractedTopics: string[], courseId: string)
```

**Tool use principle:** When the student says something that implies an action, the AI calls the tool immediately without asking permission. It then confirms what it did in its response. Example: "I have a Physics exam next Friday" → AI calls `add_exam('Physics', '[date]', [])` → responds "Done — I've added your Physics exam for Friday and updated your plan. You have 4 days. Should I also add the chapters it covers?"

---

## Tech Stack

### Frontend
- React + Vite + TypeScript
- Tailwind CSS for styling
- Zustand for global state management
- React Query (@tanstack/react-query) for all data fetching
- React Router v6 for navigation
- Lucide React for icons

### Backend
- Supabase — PostgreSQL database, auth, real-time, storage
- Express + TypeScript — AI proxy server (keeps Anthropic API key off frontend)
- Node.js runtime

### AI
- Anthropic API (claude-sonnet-4-20250514)
- Tool use / function calling for all conversational actions
- Context injection — system prompt built from live Supabase data on every conversation

### Deployment
- Vercel — frontend
- Railway — Express AI proxy server
- Supabase — managed backend

### Payments
- Razorpay — subscription management

### Email
- Resend — transactional emails

---

## Design System

**Theme:** Dark. Professional, minimal, trustworthy. Not gamified or playful.

**Color palette:**
- Background: #0c0c0e
- Surface: #131316
- Surface elevated: #1a1a1f
- Border: rgba(255,255,255,0.07)
- Border strong: rgba(255,255,255,0.13)
- Primary accent: #7F77DD (purple)
- Text primary: #f0ede6
- Text secondary: rgba(240,237,230,0.55)
- Text muted: rgba(240,237,230,0.28)
- Success: #1D9E75
- Warning: #C9922A
- Danger: #C0392B

**Typography:** System font stack. Headings bold and tight. Body text comfortable at 14px.

**Component rules:**
- No component libraries except Lucide React for icons
- All UI components built from scratch with Tailwind
- Mobile-first — every screen works at 375px
- Minimum 44px tap targets on all interactive elements

---

## Database Schema

### profiles
```sql
id uuid references auth.users primary key
name text
grade text
board text
institution text
course text
subjects text[]
study_times text[]
daily_goal text
onboarding_complete boolean default false
created_at timestamp default now()
```

### courses
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id) on delete cascade
name text
board text
grade text
textbook text
created_at timestamp default now()
```

### chapters
```sql
id uuid primary key default gen_random_uuid()
course_id uuid references courses(id) on delete cascade
name text
order_index integer
topics text[]
status text default 'locked'
understanding text
created_at timestamp default now()
```

### study_sessions
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id) on delete cascade
course_id uuid references courses(id)
chapter_id uuid references chapters(id)
topic text
scheduled_time text
duration_minutes integer
status text default 'upcoming'
notes text
date date
created_at timestamp default now()
```

### assessments
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id) on delete cascade
course_id uuid references courses(id)
name text
scored integer
total integer
topics_tested text[]
date date
created_at timestamp default now()
```

### documents
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id) on delete cascade
course_id uuid references courses(id)
chapter_id uuid references chapters(id)
file_url text
file_type text
extracted_topics text[]
created_at timestamp default now()
```

### user_activity
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id) on delete cascade
date date
sessions_completed integer default 0
minutes_studied integer default 0
created_at timestamp default now()
```

**Row Level Security:** Enabled on all tables. Users can only read and write their own data.

---

## Pages and Routes

| Route | Component | Description |
|-------|-----------|-------------|
| /login | LoginPage | Email + password login |
| /signup | SignupPage | Create account |
| /onboarding | OnboardingPage | AI conversational onboarding (not a form) |
| / | HomePage | AI chat (primary) + compact metrics + today's sessions |
| /courses | CoursesPage | All enrolled subjects as cards — read-only view |
| /courses/:id | CourseDetailPage | Syllabus map + performance tabs — read-only view |
| /plan | PlanPage | Today's sessions + week view |
| /progress | ProgressPage | AI insights + subject breakdown + badges + diagnostic |
| /session | StudySessionPage | Active study session with timer and notes |

**Route logic:**
- Unauthenticated → /login
- Authenticated + onboarding_complete = false → /onboarding
- Authenticated + onboarding_complete = true → /

---

## Proxy Server Endpoints

**POST /api/ai/chat**
- Receives: messages[], userId (to fetch live context from Supabase)
- Fetches student context from Supabase server-side
- Builds system prompt from live data
- Returns: AI response text + any tool calls executed

**POST /api/ai/diagnostic**
- Receives: subject, testName, scored, total, topicsTested, userId
- Returns: { weakTopic, steps[], insight }

**POST /api/ai/extract-topics**
- Receives: file (PDF/DOCX/PPT)
- Returns: { topics[] }

---

## Curriculum Data Structure

Location: `src/data/curriculum/cbse.ts`

```typescript
interface CurriculumData {
  [grade: string]: {
    [subject: string]: {
      [textbook: string]: {
        chapters: {
          name: string
          topics: string[]
        }[]
      }
    }
  }
}
```

Note: Curriculum is now keyed by textbook as well as subject, since different schools use different books (NCERT vs RD Sharma vs S. Chand etc.).

**Boards to support:**
- CBSE Grade 9–12 (priority — build first)
- ICSE Grade 9–12 (Month 2)
- State boards (Month 3+)
- College UG (AI-driven, no pre-built curriculum)

**Source:** Real NCERT chapter and topic names only. Never invented or approximate.

**Seeding:** When the AI completes onboarding and has captured grade + board + subjects + textbooks + current progress, it calls the seeding function which creates course and chapter rows in Supabase. Chapters the student marked as done get status = 'done'. Current chapter gets status = 'in_progress'. Rest = 'locked'.

---

## Freemium Model

### Free Tier
- 2 subjects maximum
- 5 AI queries per day
- Basic study plan
- Manual topic tracking

### Pro — ₹199/month or ₹1,499/year
- All subjects
- Unlimited AI queries
- Adaptive plan regeneration
- Post-test diagnostic engine
- Document upload and topic extraction
- Understanding probes
- Parent progress report
- Streak and badges

**Paywall triggers:**
- Attempting to add a 3rd subject on free tier
- Hitting 5 AI queries in a day
- Upgrade prompt in profile/settings

---

## Feature List by Priority

### P0 — Must have at launch
- [ ] Supabase auth (email + password)
- [ ] Conversational AI onboarding (not a form)
- [ ] CBSE Grade 9–12 curriculum database (keyed by textbook)
- [ ] Chapter-level progress capture during onboarding
- [ ] Auto-seed curriculum after onboarding conversation completes
- [ ] All pages wired to real Supabase data (no mock data)
- [ ] Express AI proxy server with dynamic system prompt
- [ ] Real AI responses with full student context injection
- [ ] Post-test diagnostic engine (Anthropic tool use)
- [ ] All conversational AI tools implemented
- [ ] AI-first home screen (chat prominent, metrics secondary)
- [ ] Mobile responsive (375px+)
- [ ] PWA (installable on phone)
- [ ] Razorpay subscription integration

### P1 — Ship within 2 months
- [ ] Document upload (PDF/DOCX)
- [ ] AI topic extraction from documents
- [ ] Automatic chapter mapping from uploaded notes
- [ ] Understanding probes after chapter completion
- [ ] Intelligent streak system with re-engagement
- [ ] Shareable weekly progress cards
- [ ] Pre-exam mode (3 days before exam)
- [ ] Empty states and error states on all pages
- [ ] Performance optimisation (lazy loading, DB indexes)

### P2 — Month 3+
- [ ] Teacher dashboard (institutional layer)
- [ ] Parent dashboard + weekly email report
- [ ] ICSE curriculum data
- [ ] Vernacular language support
- [ ] Notification system (push + email)

---

## 60-Day Build Plan

### June — Foundation + AI Core

**Buffer (May 28–31)**
- May 28: Vite migration complete, zero errors
- May 29: GitHub repo + Supabase project + schema SQL
- May 30: PROJECT.md + Vercel deploy pipeline
- May 31: Rest

**Week 1 (Jun 1–7): Foundation**
- Jun 1: Supabase auth (login, signup, session, protected routes)
- Jun 2: Wire courses + chapters to DB with React Query
- Jun 3: Wire sessions + plan to DB
- Jun 4: Wire assessments + progress to DB
- Jun 5–6: CBSE curriculum database — real NCERT chapter + topic names, keyed by textbook
- Jun 7: Onboarding seeds curriculum from DB after AI conversation

**Week 2 (Jun 8–14): AI Core**
- Jun 8: Express proxy server + Railway deploy
- Jun 9: Dynamic system prompt builder (fetches live student context from Supabase)
- Jun 10: Real AI on home screen + conversational onboarding AI
- Jun 11: Full tool use implementation (all onboarding + planning tools)
- Jun 12: Diagnostic engine + assessment tool use
- Jun 13: AI-first UI redesign (home screen, onboarding screen)
- Jun 14: AI quality testing — no new features. Fix everything generic.

**Week 3 (Jun 15–21): Documents + Retention**
- Jun 15: Supabase Storage + document upload in AI chat
- Jun 16: Topic extraction endpoint (pdf-parse + mammoth)
- Jun 17: AI maps documents to chapters via tool use
- Jun 18: Understanding probes after chapter completion
- Jun 19: Streak system with intelligent re-engagement
- Jun 20: Shareable weekly progress cards
- Jun 21: Pre-exam mode

**Week 4 (Jun 22–30): Polish + Beta**
- Jun 22: Mobile layout audit + fixes
- Jun 23: PWA setup
- Jun 24: Empty states + error states
- Jun 25: Razorpay integration
- Jun 26: Performance pass
- Jun 27: Beta — onboard 10 real RV students in person
- Jun 28: Fix beta feedback
- Jun 29: Full walkthrough as new user, fix top 5
- Jun 30: Production deploy + first Reel

### July — Retention + Polish
To be planned after June 30 based on what shipped and beta feedback.

---

## What NOT to Build Yet

- Multi-step form onboarding (replaced by conversational AI onboarding)
- Teacher/institutional dashboard (Month 3)
- Parent dashboard (Month 3)
- Vernacular support (Year 2)
- Native mobile app (PWA is sufficient for Year 1)
- Social features or peer comparison
- Content library or video lessons
- Settings pages for updating profile (all updates go through AI conversation)

---

## File Structure

```
studyos/
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Chip.tsx
│   │   │   ├── Avatar.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   ├── RingChart.tsx
│   │   │   ├── Icon.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── SectionTitle.tsx
│   │   │   ├── SubjectDot.tsx
│   │   │   └── SubjectChip.tsx
│   │   └── layout/
│   │       ├── Navbar.tsx
│   │       ├── PageWrapper.tsx
│   │       └── Wordmark.tsx
│   ├── pages/
│   │   ├── Auth/
│   │   │   ├── LoginPage.tsx
│   │   │   └── SignupPage.tsx
│   │   ├── Onboarding/
│   │   │   └── OnboardingPage.tsx  ← AI chat interface, not a form
│   │   ├── Home/
│   │   │   └── HomePage.tsx        ← AI chat prominent, metrics secondary
│   │   ├── Courses/
│   │   │   ├── CoursesPage.tsx
│   │   │   └── CourseDetailPage.tsx
│   │   ├── Plan/
│   │   │   └── PlanPage.tsx
│   │   ├── Progress/
│   │   │   └── ProgressPage.tsx
│   │   └── Session/
│   │       └── StudySessionPage.tsx
│   ├── store/
│   │   ├── useUserStore.ts
│   │   ├── useCourseStore.ts
│   │   └── usePlanStore.ts
│   ├── data/
│   │   └── curriculum/
│   │       └── cbse.ts
│   ├── lib/
│   │   ├── supabase.ts
│   │   └── systemPrompt.ts   ← builds AI system prompt from student data
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   └── main.tsx
├── server/
│   ├── index.ts
│   ├── routes/
│   │   └── ai.ts
│   └── lib/
│       ├── anthropic.ts
│       ├── systemPrompt.ts   ← server-side system prompt builder
│       └── tools.ts          ← all AI tool definitions
├── PROJECT.md
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## Key Rules for Claude Code

1. **The onboarding is a conversation, not a form** — build OnboardingPage as an AI chat interface
2. **The home screen is AI-first** — chat is the primary element, metrics are secondary
3. **Never use mock data after Week 1** — all data comes from Supabase
4. **Never expose the Anthropic API key on the frontend** — always proxy through Express server
5. **System prompt is built dynamically** — fetch live student data from Supabase before every AI call
6. **React Query for all data fetching** — no raw useEffect for server state
7. **Every page needs loading and error states** — no naked data fetching
8. **Full TypeScript** — no `any` types, proper interfaces for everything
9. **Row Level Security always on** — users never see other users' data
10. **Mobile first** — build at 375px, scale up
11. **Read this file before every session** — do not assume context from previous sessions

---

## Current Status

- Vite + React + TypeScript migration: **COMPLETE**
- GitHub repo: **COMPLETE**
- Supabase project + schema: **COMPLETE**
- Next task: Supabase auth implementation (June 1)

---

*Last updated: May 2026*
*Product: StudyOS*
*Founder: Jay*
