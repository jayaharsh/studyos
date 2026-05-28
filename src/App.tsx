import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { CoursesPage, CourseDetailPage } from './pages/CoursesPage';
import { PlanPage } from './pages/PlanPage';
import { ProgressPage } from './pages/ProgressPage';
import { StudySessionPage } from './pages/StudySessionPage';
import { AITutorPage } from './pages/AITutorPage';
import { useAppStore } from './store/useAppStore';

function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  if (!onboardingComplete) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function SessionGuard({ children }: { children: React.ReactNode }) {
  const activeSession = useAppStore((s) => s.activeSession);
  if (!activeSession) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      <Outlet />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route
          path="/session"
          element={
            <OnboardingGuard>
              <SessionGuard>
                <StudySessionPage />
              </SessionGuard>
            </OnboardingGuard>
          }
        />
        <Route
          element={
            <OnboardingGuard>
              <AppLayout />
            </OnboardingGuard>
          }
        >
          <Route index element={<HomePage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:courseId" element={<CourseDetailPage />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="tutor" element={<AITutorPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
