import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Session } from '../types';
import { TODAY_SESSIONS } from '../data/mockData';

// ── State shape ───────────────────────────────────────────────────────────────

interface AppState {
  sessions: Session[];
  activeSession: Session | null;
}

// ── Actions ───────────────────────────────────────────────────────────────────

interface AppActions {
  /** Patch a single session by id. */
  updateSession: (id: string, patch: Partial<Session>) => void;
  /** Set the active study session (navigate to /session in the component). */
  startSession: (session: Session) => void;
  /** Mark session done with notes and clear the active session. */
  finishSession: (id: string, notes: string) => void;
  /** Abandon the active session without saving. */
  exitSession: () => void;
  /** Wipe persisted sessions and restore demo defaults. */
  resetSessions: () => void;
}

export type AppStore = AppState & AppActions;

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // --- initial state ---
      sessions: [...TODAY_SESSIONS],
      activeSession: null,

      // --- actions ---
      updateSession: (id, patch) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, ...patch } : s
          ),
        })),

      startSession: (session) => set({ activeSession: session }),

      finishSession: (id, notes) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, status: 'done', notes } : s
          ),
          activeSession: null,
        })),

      exitSession: () => set({ activeSession: null }),

      resetSessions: () =>
        set({ sessions: [...TODAY_SESSIONS], activeSession: null }),
    }),
    {
      // Bump key so old persisted profile/onboardingComplete state is ignored.
      name: 'studyos-v2',
      // Only persist sessions — auth + profile live in AuthContext / Supabase.
      partialize: (state) => ({ sessions: state.sessions }),
    }
  )
);
