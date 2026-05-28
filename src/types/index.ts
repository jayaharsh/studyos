// ── Subject palette ──────────────────────────────────────────────────────────

export interface SubjectPalette {
  dot: string;
  soft: string;
}

// ── Syllabus / Course ─────────────────────────────────────────────────────────

export interface Chapter {
  id: string;
  name: string;
  topics: string[];
  status: 'done' | 'in_progress' | 'next' | 'locked';
  topicStatus?: Record<string, boolean>;
}

export interface Assessment {
  id: string;
  subject: string;
  name: string;
  date: string; // ISO "YYYY-MM-DD"
  scored: number;
  total: number;
  topics: string[];
}

export interface Course {
  id: string;
  name: string;
  palette: SubjectPalette;
  chapters: Chapter[];
  chaptersDone: number;
  chaptersTotal: number;
  progress: number; // 0-100
  nextChapter: string;
  lastStudiedDaysAgo: number;
  assessments: Assessment[];
}

// ── Study sessions ────────────────────────────────────────────────────────────

export type SessionStatus = 'done' | 'upcoming' | 'skipped';

export interface Session {
  id: string;
  time: string; // "HH:MM"
  durationMin: number;
  subject: string;
  topic: string;
  status: SessionStatus;
  notes?: string;
}

// ── User profile ──────────────────────────────────────────────────────────────

export interface Exam {
  name: string;
  date: string; // ISO "YYYY-MM-DD"
}

export interface UserProfile {
  name: string;
  grade: string; // "7"–"12" | "C1"–"C4"
  board: string; // "CBSE" | "ICSE" | "State" | "College"
  state: string;
  institution: string;
  course: string;
  subjects: string[];
  studyTimes: string[];
  dailyGoal: string;
  exams: Exam[];
}

// ── Tutor / AI chat ───────────────────────────────────────────────────────────

export type MessageRole = 'tutor' | 'user';

export interface Message {
  role: MessageRole;
  text: string;
}

export interface TutorHistoryItem {
  id: string;
  title: string;
  preview: string;
}

export interface TutorHistoryGroup {
  group: string;
  items: TutorHistoryItem[];
}

// ── Weekly calendar ───────────────────────────────────────────────────────────

export interface WeekDay {
  day: string;
  short: string;
  sessions: number;
  hoursDone: number;
  isToday?: boolean;
}

// ── Badges ────────────────────────────────────────────────────────────────────

export interface Badge {
  id: string;
  name: string;
  icon: string;
  earned: boolean;
  desc: string;
}

// ── Aggregates ────────────────────────────────────────────────────────────────

export interface WeeklyHours {
  done: number;
  goal: number;
}

export interface SyllabusTotals {
  done: number;
  total: number;
}

// ── Subject lists by board/grade ──────────────────────────────────────────────

export type SubjectListMap = Record<string, Record<string, string[]>>;
