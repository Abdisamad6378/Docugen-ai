import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './lib/auth.jsx';
import { Spinner } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewProject from './pages/NewProject.jsx';
import ProjectView from './pages/ProjectView.jsx';
import Settings from './pages/Settings.jsx';
import { ErrorBoundary, ErrorPage } from './components/ErrorPage.jsx';

function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center text-zinc-500">
      <Spinner className="size-6" />
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (user) {
    // Right after signing up/logging in: go back to where the user was headed,
    // or straight to creating a first project after signup.
    const next = location.state?.from || (location.pathname === '/signup' ? '/new' : '/dashboard');
    return <Navigate to={next} replace />;
  }
  return children;
}

function NotFound() {
  return <ErrorPage status={404} />;
}

export default function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><AuthPage mode="signup" /></GuestOnly>} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/new" element={<RequireAuth><NewProject /></RequireAuth>} />
      <Route path="/projects/:id" element={<RequireAuth><ProjectView /></RequireAuth>} />
      <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </ErrorBoundary>
  );
}
