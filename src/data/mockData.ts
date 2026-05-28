import type {
  SubjectPalette,
  SubjectListMap,
  Chapter,
  Assessment,
  Course,
  Session,
  WeekDay,
  TutorHistoryGroup,
  Message,
  Badge,
  UserProfile,
  WeeklyHours,
  SyllabusTotals,
} from '../types';

// ── Subject palette ───────────────────────────────────────────────────────────

export const SUBJECT_PALETTE: Record<string, SubjectPalette> = {
  Physics:              { dot: '#7F77DD', soft: 'rgba(127,119,221,0.14)' },
  Chemistry:            { dot: '#5BA9F0', soft: 'rgba(91,169,240,0.14)' },
  Mathematics:          { dot: '#E8A23F', soft: 'rgba(232,162,63,0.14)' },
  'Computer Science':   { dot: '#1D9E75', soft: 'rgba(29,158,117,0.14)' },
  English:              { dot: '#D86B7C', soft: 'rgba(216,107,124,0.14)' },
  Biology:              { dot: '#7BBE7E', soft: 'rgba(123,190,126,0.14)' },
  Economics:            { dot: '#C9922A', soft: 'rgba(201,146,42,0.14)' },
  'Business Studies':   { dot: '#9b8cff', soft: 'rgba(155,140,255,0.14)' },
  Accountancy:          { dot: '#6CC4B6', soft: 'rgba(108,196,182,0.14)' },
  'Physical Education': { dot: '#D86B7C', soft: 'rgba(216,107,124,0.14)' },
};

// ── Subject lists by board & grade ────────────────────────────────────────────

export const SUBJECT_LISTS: SubjectListMap = {
  CBSE: {
    '11': ['Mathematics','Physics','Chemistry','Biology','English','Computer Science','Economics','Business Studies','Accountancy','Physical Education'],
    '12': ['Mathematics','Physics','Chemistry','Biology','English','Computer Science','Economics','Business Studies','Accountancy','Physical Education'],
    '10': ['Mathematics','Science','Social Science','English','Hindi','Computer Applications'],
    '9':  ['Mathematics','Science','Social Science','English','Hindi','Computer Applications'],
    '8':  ['Mathematics','Science','Social Science','English','Hindi'],
    '7':  ['Mathematics','Science','Social Science','English','Hindi'],
  },
  ICSE: {
    '11': ['Mathematics','Physics','Chemistry','Biology','English Literature','Computer Science','Economics','Commerce','Accounts'],
    '12': ['Mathematics','Physics','Chemistry','Biology','English Literature','Computer Science','Economics','Commerce','Accounts'],
    '10': ['Mathematics','Physics','Chemistry','Biology','English','History & Civics','Geography','Computer Applications'],
    '9':  ['Mathematics','Physics','Chemistry','Biology','English','History & Civics','Geography','Computer Applications'],
    '8':  ['Mathematics','Science','English','History','Geography','Computer Applications'],
    '7':  ['Mathematics','Science','English','History','Geography','Computer Applications'],
  },
  State: {
    '11': ['Mathematics','Physics','Chemistry','Biology','English','Regional Language'],
    '12': ['Mathematics','Physics','Chemistry','Biology','English','Regional Language'],
    '10': ['Mathematics','Science','Social Science','English','Regional Language'],
    '9':  ['Mathematics','Science','Social Science','English','Regional Language'],
    '8':  ['Mathematics','Science','Social Science','English','Regional Language'],
    '7':  ['Mathematics','Science','Social Science','English','Regional Language'],
  },
};

// ── Chapters ──────────────────────────────────────────────────────────────────

const PHYSICS_CHAPTERS: Chapter[] = [
  { id: 'p1',  name: 'Physical World & Measurement', topics: ['Units','Dimensional analysis','Significant figures'], status: 'done' },
  { id: 'p2',  name: 'Kinematics',                   topics: ['Motion in 1D','Motion in 2D','Projectile motion','Relative velocity'], status: 'done' },
  { id: 'p3',  name: 'Laws of Motion',               topics: ["Newton's laws",'Friction','Circular motion'], status: 'done' },
  { id: 'p4',  name: 'Work, Energy & Power',         topics: ['Work-energy theorem','Conservation of energy','Collisions'], status: 'done' },
  { id: 'p5',  name: 'Rotational Motion',            topics: ['Torque','Moment of inertia','Angular momentum'], status: 'in_progress', topicStatus: { 'Torque': true, 'Moment of inertia': true, 'Angular momentum': false } },
  { id: 'p6',  name: 'Gravitation',                  topics: ["Kepler's laws",'Gravitational potential','Satellites'], status: 'next' },
  { id: 'p7',  name: 'Properties of Matter',         topics: ['Elasticity','Fluid mechanics','Surface tension'], status: 'locked' },
  { id: 'p8',  name: 'Thermodynamics',               topics: ['Zeroth law','First law','Second law','Carnot engine'], status: 'locked' },
  { id: 'p9',  name: 'Oscillations & Waves',         topics: ['SHM','Damped oscillations','Sound waves'], status: 'locked' },
  { id: 'p10', name: 'Electrostatics',               topics: ["Coulomb's law",'Electric field',"Gauss's law",'Capacitance'], status: 'locked' },
];

const CHEM_CHAPTERS: Chapter[] = [
  { id: 'c1',  name: 'Some Basic Concepts of Chemistry', topics: ['Mole concept','Stoichiometry','Concentration'], status: 'done' },
  { id: 'c2',  name: 'Structure of Atom',                topics: ['Bohr model','Quantum numbers','Electronic configuration'], status: 'done' },
  { id: 'c3',  name: 'Classification of Elements',       topics: ['Periodic trends','Effective nuclear charge'], status: 'done' },
  { id: 'c4',  name: 'Chemical Bonding',                 topics: ['VSEPR','Hybridisation','Molecular orbital theory'], status: 'in_progress', topicStatus: { 'VSEPR': true, 'Hybridisation': false, 'Molecular orbital theory': false } },
  { id: 'c5',  name: 'States of Matter',                 topics: ['Gas laws','Real gases','Intermolecular forces'], status: 'next' },
  { id: 'c6',  name: 'Thermodynamics',                   topics: ['Enthalpy','Entropy','Free energy'], status: 'locked' },
  { id: 'c7',  name: 'Equilibrium',                      topics: ['Le Chatelier','Ionic equilibrium','pH'], status: 'locked' },
  { id: 'c8',  name: 'Redox Reactions',                  topics: ['Oxidation states','Balancing','Electrochemistry intro'], status: 'locked' },
  { id: 'c9',  name: 'Organic Chemistry: Basics',        topics: ['IUPAC nomenclature','Isomerism','Reaction mechanisms'], status: 'locked' },
  { id: 'c10', name: 'Hydrocarbons',                     topics: ['Alkanes','Alkenes','Alkynes','Aromatic'], status: 'locked' },
];

const MATH_CHAPTERS: Chapter[] = [
  { id: 'm1',  name: 'Sets, Relations & Functions',  topics: ['Set operations','Relations','Function types'], status: 'done' },
  { id: 'm2',  name: 'Trigonometric Functions',       topics: ['Identities','Equations','Inverse functions'], status: 'done' },
  { id: 'm3',  name: 'Complex Numbers',               topics: ['Argand plane','Modulus',"De Moivre's theorem"], status: 'done' },
  { id: 'm4',  name: 'Linear Inequalities',           topics: ['One variable','Two variables','Graphical solutions'], status: 'done' },
  { id: 'm5',  name: 'Permutations & Combinations',  topics: ['nPr','nCr','Circular permutations'], status: 'done' },
  { id: 'm6',  name: 'Binomial Theorem',              topics: ['General term','Middle term','Properties'], status: 'in_progress', topicStatus: { 'General term': true, 'Middle term': false, 'Properties': false } },
  { id: 'm7',  name: 'Sequences & Series',            topics: ['AP','GP','Sum of special series'], status: 'next' },
  { id: 'm8',  name: 'Quadratic Equations',           topics: ['Roots','Discriminant','Word problems'], status: 'locked' },
  { id: 'm9',  name: 'Straight Lines',                topics: ['Slope','Distance formula','Family of lines'], status: 'locked' },
  { id: 'm10', name: 'Conic Sections',                topics: ['Parabola','Ellipse','Hyperbola'], status: 'locked' },
  { id: 'm11', name: 'Limits & Derivatives',          topics: ['Limit laws','Derivative rules','Applications'], status: 'locked' },
  { id: 'm12', name: 'Probability',                   topics: ['Sample space','Conditional probability','Bayes theorem'], status: 'locked' },
];

const CS_CHAPTERS: Chapter[] = [
  { id: 'cs1', name: 'Computer Systems & Organisation', topics: ['Hardware','Software','Number systems'], status: 'done' },
  { id: 'cs2', name: 'Python Fundamentals',             topics: ['Data types','Control flow','Functions'], status: 'done' },
  { id: 'cs3', name: 'Lists, Tuples, Dictionaries',     topics: ['Indexing','Slicing','Methods'], status: 'in_progress', topicStatus: { 'Indexing': true, 'Slicing': true, 'Methods': false } },
  { id: 'cs4', name: 'Strings & File Handling',         topics: ['String methods','Text files','Binary files'], status: 'next' },
  { id: 'cs5', name: 'Functions in Depth',              topics: ['Scope','Recursion','Modules'], status: 'locked' },
  { id: 'cs6', name: 'Society, Law & Ethics',           topics: ['Digital footprint','Cyber safety','IPR'], status: 'locked' },
];

const ENG_CHAPTERS: Chapter[] = [
  { id: 'e1', name: 'Hornbill: The Portrait of a Lady',                 topics: ['Theme','Character study','Vocabulary'], status: 'done' },
  { id: 'e2', name: 'Hornbill: A Photograph (poem)',                     topics: ['Imagery','Tone','Analysis'], status: 'done' },
  { id: 'e3', name: 'Snapshots: The Summer of the Beautiful White Horse', topics: ['Plot','Characters','Theme'], status: 'done' },
  { id: 'e4', name: 'Writing: Note Making',                              topics: ['Format','Abbreviations','Summary'], status: 'done' },
  { id: 'e5', name: 'Writing: Letters',                                  topics: ['Formal','Informal','Business'], status: 'in_progress', topicStatus: { 'Formal': true, 'Informal': true, 'Business': false } },
  { id: 'e6', name: 'Grammar: Tenses & Modals',                          topics: ['Tense forms','Modal verbs','Transformation'], status: 'next' },
  { id: 'e7', name: 'Hornbill: Discovering Tut',                         topics: ['Comprehension','Vocabulary'], status: 'locked' },
];

// ── Assessments ───────────────────────────────────────────────────────────────

export const ASSESSMENTS: Assessment[] = [
  { id: 'a1',  subject: 'Physics',          name: 'Kinematics Unit Test',   date: '2026-03-04', scored: 42, total: 50, topics: ['Motion in 2D','Projectile motion'] },
  { id: 'a2',  subject: 'Physics',          name: 'Laws of Motion Test',    date: '2026-03-25', scored: 38, total: 50, topics: ['Friction','Circular motion'] },
  { id: 'a3',  subject: 'Physics',          name: 'Mid-term: Mechanics',    date: '2026-04-18', scored: 64, total: 80, topics: ['Work-energy theorem','Collisions','Rotational motion'] },
  { id: 'a4',  subject: 'Physics',          name: 'WEP Quiz',               date: '2026-05-08', scored: 17, total: 25, topics: ['Conservation of energy'] },
  { id: 'a5',  subject: 'Physics',          name: 'Rotational Motion Quiz', date: '2026-05-19', scored: 13, total: 25, topics: ['Torque','Moment of inertia'] },
  { id: 'a6',  subject: 'Chemistry',        name: 'Mole Concept Quiz',      date: '2026-03-08', scored: 21, total: 25, topics: ['Mole concept'] },
  { id: 'a7',  subject: 'Chemistry',        name: 'Atomic Structure Test',  date: '2026-04-02', scored: 44, total: 50, topics: ['Bohr model','Quantum numbers'] },
  { id: 'a8',  subject: 'Chemistry',        name: 'Bonding Pop Quiz',       date: '2026-05-12', scored: 18, total: 25, topics: ['VSEPR','Hybridisation'] },
  { id: 'a9',  subject: 'Mathematics',      name: 'Trig Unit Test',         date: '2026-03-15', scored: 31, total: 50, topics: ['Identities','Equations'] },
  { id: 'a10', subject: 'Mathematics',      name: 'Complex Numbers Quiz',   date: '2026-04-05', scored: 19, total: 25, topics: ['Argand plane','Modulus'] },
  { id: 'a11', subject: 'Mathematics',      name: 'Algebra Mid-term',       date: '2026-04-22', scored: 48, total: 80, topics: ['Quadratic Equations','Permutations'] },
  { id: 'a12', subject: 'Mathematics',      name: 'P&C Quiz',               date: '2026-05-10', scored: 14, total: 25, topics: ['nCr','Circular permutations'] },
  { id: 'a13', subject: 'Computer Science', name: 'Python Basics Quiz',     date: '2026-03-20', scored: 23, total: 25, topics: ['Data types','Control flow'] },
  { id: 'a14', subject: 'Computer Science', name: 'Lists & Dicts Test',     date: '2026-05-02', scored: 46, total: 50, topics: ['Indexing','Slicing'] },
  { id: 'a15', subject: 'English',          name: 'Reading Comprehension',  date: '2026-04-10', scored: 22, total: 25, topics: ['Comprehension'] },
  { id: 'a16', subject: 'English',          name: 'Letter Writing Quiz',    date: '2026-05-06', scored: 23, total: 25, topics: ['Formal','Informal'] },
];

// ── Course builder ────────────────────────────────────────────────────────────

function buildCourse(name: string, chapters: Chapter[], lastStudiedDaysAgo: number): Course {
  const done   = chapters.filter(c => c.status === 'done').length;
  const inProg = chapters.filter(c => c.status === 'in_progress').length;
  const total  = chapters.length;
  const progress = Math.round(((done + inProg * 0.5) / total) * 100);
  const next = chapters.find(c => c.status === 'in_progress') ?? chapters.find(c => c.status === 'next');
  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    palette: SUBJECT_PALETTE[name] ?? { dot: '#7F77DD', soft: 'rgba(127,119,221,0.14)' },
    chapters,
    chaptersDone: done,
    chaptersTotal: total,
    progress,
    nextChapter: next?.name ?? '—',
    lastStudiedDaysAgo,
    assessments: ASSESSMENTS.filter(a => a.subject === name),
  };
}

export const COURSES: Course[] = [
  buildCourse('Mathematics',     MATH_CHAPTERS,    1),
  buildCourse('Physics',         PHYSICS_CHAPTERS, 0),
  buildCourse('Chemistry',       CHEM_CHAPTERS,    2),
  buildCourse('Computer Science', CS_CHAPTERS,     0),
  buildCourse('English',         ENG_CHAPTERS,     3),
];

// ── Today's plan ──────────────────────────────────────────────────────────────

export const TODAY_SESSIONS: Session[] = [
  { id: 's1', time: '07:00', durationMin: 45, subject: 'Mathematics',     topic: 'Binomial Theorem — Middle term problems',         status: 'done' },
  { id: 's2', time: '09:30', durationMin: 30, subject: 'English',          topic: 'Business letter format practice',                  status: 'done' },
  { id: 's3', time: '13:00', durationMin: 60, subject: 'Physics',          topic: 'Rotational Motion: Angular momentum',             status: 'done' },
  { id: 's4', time: '16:30', durationMin: 50, subject: 'Chemistry',        topic: 'Chemical Bonding — Hybridisation (sp, sp², sp³)', status: 'upcoming' },
  { id: 's5', time: '19:00', durationMin: 40, subject: 'Computer Science', topic: 'Dictionary methods + practice questions',         status: 'upcoming' },
];

// ── Weekly view ───────────────────────────────────────────────────────────────

export const WEEK: WeekDay[] = [
  { day: 'Mon', short: 'M', sessions: 4, hoursDone: 2.4 },
  { day: 'Tue', short: 'T', sessions: 5, hoursDone: 3.1 },
  { day: 'Wed', short: 'W', sessions: 5, hoursDone: 1.8, isToday: true },
  { day: 'Thu', short: 'T', sessions: 5, hoursDone: 0 },
  { day: 'Fri', short: 'F', sessions: 6, hoursDone: 0 },
  { day: 'Sat', short: 'S', sessions: 4, hoursDone: 0 },
  { day: 'Sun', short: 'S', sessions: 3, hoursDone: 0 },
];

// ── Tutor history & initial messages ─────────────────────────────────────────

export const TUTOR_HISTORY: TutorHistoryGroup[] = [
  { group: 'Today', items: [
    { id: 'h1', title: 'Help with hybridisation', preview: 'Can you explain sp² with examples?' },
    { id: 'h2', title: 'Plan for tomorrow',       preview: 'What should I prioritise?' },
  ]},
  { group: 'Yesterday', items: [
    { id: 'h3', title: 'Projectile motion problem',    preview: 'I keep getting the wrong range...' },
    { id: 'h4', title: 'Binomial expansion shortcut',  preview: 'Any tricks for middle term?' },
  ]},
  { group: 'Last week', items: [
    { id: 'h5', title: 'Atomic structure recap',            preview: 'Quick recap before quiz?' },
    { id: 'h6', title: 'How am I doing in Maths?',           preview: 'Be honest with me.' },
    { id: 'h7', title: 'Why am I losing marks in Physics?',  preview: 'Show me a pattern.' },
  ]},
];

export const TUTOR_INITIAL_MESSAGES: Message[] = [
  { role: 'tutor', text: "Hey Arjun — I pulled up your context. You've got a Physics unit test on Rotational Motion in 4 days, and your last two Physics tests show a dip on Electrostatics and torque problems." },
  { role: 'tutor', text: "Want me to (a) build a 3-day revision sprint for Rotational Motion, (b) drill you on weak topics from the mid-term, or (c) walk through a specific concept?" },
  { role: 'user',  text: "Option (a) sounds good. Also — can you remind me why moment of inertia matters again?" },
  { role: 'tutor', text: "Locked in. Day 1: angular momentum + conservation problems (45m). Day 2: moment of inertia for standard bodies (40m). Day 3: mixed problem set (60m).\n\nOn the why: moment of inertia tells you how hard it is to change a body's rotation — same role as mass in linear motion. Two objects with the same mass can have very different I depending on how mass is distributed. That's why a figure skater spins faster when they pull their arms in." },
];

export const QUICK_PROMPTS: string[] = [
  'What should I study today?',
  'Explain this concept',
  'Quiz me on my weak topics',
  'How am I doing this week?',
];

// ── Mock AI response ──────────────────────────────────────────────────────────

export function mockAIResponse(prompt: string, ctx: { name?: string }): string {
  const p = (prompt || '').toLowerCase();
  const name = ctx.name ?? 'Arjun';
  if (p.includes('today') || p.includes('focus')) {
    return `Today I'd prioritise **Chemistry — Hybridisation** (sp, sp², sp³). It's the gap from your last Bonding quiz (18/25). After that, finish the dictionary methods session in CS — short, high-leverage. Skip new Physics today; you're already on track for the Rotational Motion test.`;
  }
  if (p.includes('week') || p.includes('how am i')) {
    return `Three things from this week:\n\n• Maths trend is down — P&C quiz at 14/25. We should slow down before Sequences & Series.\n• Physics rotational motion is shaky (13/25). The test is in 4 days — sprint plan is loaded.\n• English and CS are strong. Don't over-study them.`;
  }
  if (p.includes('quiz')) {
    return `Let's hit your weak spots. I'll give you 6 questions across Hybridisation, Torque, and P&C. Tell me when you're ready and we'll go one at a time.`;
  }
  if (p.includes('explain')) {
    return `Sure — which concept? Based on your week I'd guess **hybridisation** or **moment of inertia**. Type the topic and I'll start from where you left off.`;
  }
  return `Got it, ${name}. Based on your last 3 Physics tests, your consistent gap is **electrostatics** and **rotational motion problems with two unknowns**. Want me to schedule a 30-minute focused session right now, or fold it into tomorrow's plan?`;
}

// ── Badges ────────────────────────────────────────────────────────────────────

export const BADGES: Badge[] = [
  { id: 'b1', name: '10-Day Streak', icon: 'flame',       earned: true,  desc: 'Studied 10 days in a row.' },
  { id: 'b2', name: 'First Chapter', icon: 'book-open',   earned: true,  desc: 'Completed your first chapter.' },
  { id: 'b3', name: 'Science Star',  icon: 'atom',        earned: true,  desc: '90%+ across 3 Science tests.' },
  { id: 'b4', name: 'Early Bird',    icon: 'sunrise',     earned: true,  desc: '5 sessions before 8 AM.' },
  { id: 'b5', name: 'Marathon',      icon: 'timer',       earned: false, desc: 'Study 4+ hours in one day.' },
  { id: 'b6', name: 'Quiz Master',   icon: 'badge-check', earned: false, desc: 'Score 100% on any test.' },
  { id: 'b7', name: '30-Day Streak', icon: 'flame',       earned: false, desc: 'Study 30 days in a row.' },
  { id: 'b8', name: 'Polymath',      icon: 'sparkles',    earned: false, desc: 'Avg 85%+ across all subjects.' },
];

// ── Default profile ───────────────────────────────────────────────────────────

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Arjun Kumar',
  grade: '11',
  board: 'CBSE',
  state: '',
  institution: '',
  course: '',
  subjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'English'],
  studyTimes: ['Evening (4–7pm)', 'Night (8–11pm)'],
  dailyGoal: '3 hours',
  exams: [{ name: 'Physics Unit Test — Rotational Motion', date: '2026-05-28' }],
};

// ── Aggregate stats ───────────────────────────────────────────────────────────

export const STREAK_COUNT = 12;

export const WEEKLY_HOURS: WeeklyHours = { done: 6.2, goal: 8 };

export const SYLLABUS_TOTALS: SyllabusTotals = (() => {
  const total = COURSES.reduce((s, c) => s + c.chaptersTotal, 0);
  const done  = COURSES.reduce((s, c) => s + c.chaptersDone, 0);
  return { done, total };
})();
