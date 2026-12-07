import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './lib/auth.jsx';
import { Button, Spinner } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewProject from './pages/NewProject.jsx';
import ProjectView from './pages/ProjectView.jsx';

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
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <p className="font-mono text-sm text-violet-300">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Button to="/" variant="primary">
        Go home
      </Button>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
      <Route path="/signup" element={<GuestOnly><AuthPage mode="signup" /></GuestOnly>} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/new" element={<RequireAuth><NewProject /></RequireAuth>} />
      <Route path="/projects/:id" element={<RequireAuth><ProjectView /></RequireAuth>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
