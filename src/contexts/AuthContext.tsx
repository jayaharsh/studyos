import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// ── DB profile shape (mirrors Supabase profiles table) ────────────────────────

export interface DbProfile {
  id: string;
  name: string | null;
  grade: string | null;
  board: string | null;
  institution: string | null;
  course: string | null;
  subjects: string[] | null;
  study_times: string[] | null;
  daily_goal: string | null;
  onboarding_complete: boolean;
  created_at: string;
}

// ── Context shape ─────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: DbProfile | null;
  /** True while the initial session + profile check is in flight. */
  loading: boolean;
  /** Re-fetch profile from DB — call after onboarding or any profile update. */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ── Provider ──────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    console.log('[fetchProfile] START', userId);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    console.log('[fetchProfile] DONE', { userId, data, error });
    setProfile((data as DbProfile) ?? null);
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  useEffect(() => {
    let mounted = true;

    // Safety timeout — if auth resolution hangs (e.g. stale refresh token), unblock after 6s
    const timeout = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 6000);

    // 1. Restore any existing session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => {
          if (mounted) { clearTimeout(timeout); setLoading(false); }
        });
      } else {
        clearTimeout(timeout);
        setLoading(false);
      }
    }).catch(() => {
      if (mounted) { clearTimeout(timeout); setLoading(false); }
    });

    // 2. Keep in sync with Supabase auth events (login, logout, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      // IMPORTANT: never call other supabase methods directly inside this
      // callback — it holds an internal lock and a nested query deadlocks
      // (hangs forever). Defer with setTimeout to run outside the lock.
      if (session?.user) {
        const uid = session.user.id;
        setTimeout(() => {
          if (!mounted) return;
          fetchProfile(uid).finally(() => {
            clearTimeout(timeout);
            if (mounted) setLoading(false);
          });
        }, 0);
      } else {
        setProfile(null);
        clearTimeout(timeout);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
