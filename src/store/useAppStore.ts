import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Session, UserProfile } from '../types';
import { DEFAULT_PROFILE, TODAY_SESSIONS } from '../data/mockData';

// ── State shape ───────────────────────────────────────────────────────────────

interface AppState {
  onboardingComplete: boolean;
  profile: UserProfile;
  sessions: Session[];
  activeSession: Session | null;
}

// ── Actions ───────────────────────────────────────────────────────────────────

interface AppActions {
  /** Called when onboarding wizard finishes. Sets profile + marks complete. */
  completeOnboarding: (data: Partial<UserProfile>) => void;
  /** Patch a single session by id. */
  updateSession: (id: string, patch: Partial<Session>) => void;
  /** Set the active study session (navigate to /session in the component). */
  startSession: (session: Session) => void;
  /** Mark session done with notes and clear the active session. */
  finishSession: (id: string, notes: string) => void;
  /** Abandon the active session without saving. */
  exitSession: () => void;
  /** Full demo reset — wipes persisted state and restores defaults. */
  resetAll: () => void;
}

export type AppStore = AppState & AppActions;

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // --- initial state ---
      onboardingComplete: false,
      profile: DEFAULT_PROFILE,
      sessions: [...TODAY_SESSIONS],
      activeSession: null,

      // --- actions ---
      completeOnboarding: (data) =>
        set((state) => ({
          profile: { ...DEFAULT_PROFILE, ...state.profile, ...data },
          onboardingComplete: true,
        })),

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

      resetAll: () =>
        set({
          onboardingComplete: false,
          profile: DEFAULT_PROFILE,
          sessions: [...TODAY_SESSIONS],
          activeSession: null,
        }),
    }),
    {
      name: 'studyos-storage',
      // Only persist onboarding state and profile — sessions reset each day.
      partialize: (state) => ({
        onboardingComplete: state.onboardingComplete,
        profile: state.profile,
      }),
    }
  )
);
