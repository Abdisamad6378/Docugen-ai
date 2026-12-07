import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Button, ErrorText, Input, Label, Logo } from '../components/ui.jsx';

function passwordHint(password) {
  if (!password) return 'At least 8 characters';
  if (password.length < 8) return `${8 - password.length} more characters`;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((re) => re.test(password)).length;
  return variety >= 3 && password.length >= 12 ? 'Strong' : 'Good';
}

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) await signup(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(location.state?.from || (isSignup ? '/new' : '/dashboard'), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const emailError = /email/i.test(error);

  return (
    <div className="relative flex min-h-screen items-center justify-center px-5 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(124,92,255,0.14),transparent_55%)]" />
      <div className="relative w-full max-w-[400px]">
        <Link to="/" className="mb-8 flex justify-center" aria-label="DocuGen home">
          <Logo />
        </Link>
        <div className="rounded-xl border border-line-strong bg-panel p-7 shadow-2xl shadow-black/40">
          <h1 className="text-xl font-semibold tracking-tight">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {isSignup ? 'Start generating documentation in under a minute.' : 'Log in to see your projects.'}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            {isSignup && (
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" autoComplete="name" value={form.name} onChange={update('name')} placeholder="Ada Lovelace" required />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                invalid={emailError}
                required
              />
            </div>
            <div>
              <Label htmlFor="password" hint={isSignup ? passwordHint(form.password) : undefined}>
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={update('password')}
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <ErrorText>{error}</ErrorText>

            <Button type="submit" variant="primary" className="w-full" loading={submitting}>
              {isSignup ? 'Create account' : 'Log in'}
            </Button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-zinc-400">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <Link to={isSignup ? '/login' : '/signup'} className="text-violet-300 hover:text-violet-200" state={location.state}>
            {isSignup ? 'Log in' : 'Sign up'}
          </Link>
        </p>
      </div>
    </div>
  );
}
