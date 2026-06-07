import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

// ── DB row shapes (mirror Supabase schema) ────────────────────────────────────

export interface DbChapter {
  id: string;
  course_id: string;
  name: string;
  order_index: number;
  topics: string[] | null;
  status: 'locked' | 'next' | 'in_progress' | 'done';
  understanding: string | null;
}

export interface DbCourse {
  id: string;
  user_id: string;
  name: string;
  board: string | null;
  grade: string | null;
  textbook: string | null;
  created_at: string;
  chapters: DbChapter[];
}

export interface DbSession {
  id: string;
  user_id: string;
  course_id: string | null;
  chapter_id: string | null;
  topic: string;
  scheduled_time: string | null;
  duration_minutes: number | null;
  status: 'upcoming' | 'done' | 'skipped';
  notes: string | null;
  date: string | null;
}

export interface DbAssessment {
  id: string;
  user_id: string;
  course_id: string | null;
  name: string;
  scored: number;
  total: number;
  topics_tested: string[] | null;
  date: string | null;
}

export interface DbDocument {
  id: string;
  user_id: string;
  course_id: string | null;
  chapter_id: string | null;
  file_url: string;
  file_type: string | null;
  extracted_topics: string[] | null;
  created_at: string;
}

// ── Derived helpers ───────────────────────────────────────────────────────────

export function courseProgress(course: DbCourse): number {
  const total = course.chapters.length;
  if (total === 0) return 0;
  const done = course.chapters.filter((c) => c.status === 'done').length;
  return Math.round((done / total) * 100);
}

export function nextChapterName(course: DbCourse): string {
  const sorted = [...course.chapters].sort((a, b) => a.order_index - b.order_index);
  const current = sorted.find((c) => c.status === 'in_progress' || c.status === 'next');
  const firstUndone = sorted.find((c) => c.status !== 'done');
  return (current ?? firstUndone)?.name ?? 'All done';
}

// ── Queries ───────────────────────────────────────────────────────────────────

export function useCourses() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['courses', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<DbCourse[]> => {
      const { data, error } = await supabase
        .from('courses')
        .select('*, chapters(*)')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as DbCourse[];
    },
  });
}

export function useCourse(courseId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['course', courseId, user?.id],
    enabled: !!user && !!courseId,
    queryFn: async (): Promise<DbCourse | null> => {
      const { data, error } = await supabase
        .from('courses')
        .select('*, chapters(*)')
        .eq('id', courseId!)
        .maybeSingle();
      if (error) throw error;
      return (data as DbCourse) ?? null;
    },
  });
}

export function useSessions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['sessions', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<DbSession[]> => {
      const { data, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user!.id)
        .order('date', { ascending: true });
      if (error) throw error;
      return (data ?? []) as DbSession[];
    },
  });
}

export function useDocuments(courseId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['documents', courseId, user?.id],
    enabled: !!user && !!courseId,
    queryFn: async (): Promise<DbDocument[]> => {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user!.id)
        .eq('course_id', courseId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as DbDocument[];
    },
  });
}

export function useAssessments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['assessments', user?.id],
    enabled: !!user,
    queryFn: async (): Promise<DbAssessment[]> => {
      const { data, error } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user!.id)
        .order('date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as DbAssessment[];
    },
  });
}
