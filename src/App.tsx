import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { CoursesPage, CourseDetailPage } from './pages/CoursesPage';
import { PlanPage } from './pages/PlanPage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudySessionPage } from './pages/StudySessionPage';
import { QuizPage } from './pages/QuizPage';
import { useAppStore } from './store/useAppStore';

// ── Loading screen ────────────────────────────────────────────────────────────

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-brand/20 animate-pulse" />
        <p className="text-[13px] text-ink4">Loading…</p>
      </div>
    </div>
  );
}

// ── Route guards ──────────────────────────────────────────────────────────────

/** Redirect unauthenticated users to /login. */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

/** Redirect already-authenticated users away from /login and /signup. */
function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (session) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/**
 * Redirect users who haven't completed onboarding to /onboarding.
 * Must sit inside AuthGuard — session is guaranteed here.
 */
function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!profile?.onboarding_complete) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

/** Require an active study session before entering /session. */
function SessionGuard({ children }: { children: React.ReactNode }) {
  const activeSession = useAppStore((s) => s.activeSession);
  if (!activeSession) return <Navigate to="/" replace />;
  return <>{children}</>;
}

// ── App shell ─────────────────────────────────────────────────────────────────

function AppLayout() {
  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <Outlet />
    </div>
  );
}

// ── Router ────────────────────────────────────────────────────────────────────

function AppRoutes() {
  return (
    <Routes>
      {/* Public — redirect to / if already signed in */}
      <Route path="/login"  element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
      <Route path="/signup" element={<PublicOnlyRoute><SignupPage /></PublicOnlyRoute>} />

      {/* Onboarding — authenticated but not yet complete */}
      <Route
        path="/onboarding"
        element={<AuthGuard><OnboardingPage /></AuthGuard>}
      />

      {/* Study session — full-screen, no navbar */}
      <Route
        path="/session"
        element={
          <AuthGuard>
            <OnboardingGuard>
              <SessionGuard>
                <StudySessionPage />
              </SessionGuard>
            </OnboardingGuard>
          </AuthGuard>
        }
      />

      {/* Main app — authenticated + onboarding complete */}
      <Route
        element={
          <AuthGuard>
            <OnboardingGuard>
              <AppLayout />
            </OnboardingGuard>
          </AuthGuard>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="courses" element={<CoursesPage />} />
        <Route path="courses/:courseId" element={<CourseDetailPage />} />
        <Route path="plan" element={<PlanPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="quiz/:chapterId" element={<QuizPage />} />
        <Route path="tutor" element={<Navigate to="/" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
