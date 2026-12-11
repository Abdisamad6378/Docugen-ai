import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Alert, Button, FieldError, Input, Label, Logo } from '../components/ui.jsx';
import { PasswordStrength, validateEmail, validateName, validateNewPassword } from '../lib/forms.jsx';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const refs = { name: useRef(null), email: useRef(null), password: useRef(null) };

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [serverFieldErrors, setServerFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Client-side checks, shown once a field has been visited (or on submit).
  const clientErrors = {
    name: isSignup ? validateName(form.name) : null,
    email: isSignup ? validateEmail(form.email) : form.email.trim() ? null : 'Enter your email address.',
    password: isSignup ? validateNewPassword(form.password, form.email) : form.password ? null : 'Enter your password.',
  };
  const fieldError = (field) => serverFieldErrors[field] || (touched[field] ? clientErrors[field] : null);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setServerFieldErrors((errs) => ({ ...errs, [field]: null }));
  };
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  async function onSubmit(e) {
    e.preventDefault();
    setFormError(null);
    const fields = isSignup ? ['name', 'email', 'password'] : ['email', 'password'];
    setTouched(Object.fromEntries(fields.map((f) => [f, true])));
    const firstInvalid = fields.find((f) => clientErrors[f]);
    if (firstInvalid) {
      refs[firstInvalid].current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) await signup(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate(location.state?.from || (isSignup ? '/new' : '/dashboard'), { replace: true });
    } catch (err) {
      if (err.field && refs[err.field]) {
        setServerFieldErrors({ [err.field]: err.message });
        refs[err.field].current?.focus();
      } else {
        setFormError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const locked = formError?.code === 'account_locked' || formError?.status === 429;

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-[400px]">
        <Link to="/" className="mb-8 flex justify-center" aria-label="DocuGen home">
          <Logo />
        </Link>
        <div className="border-t-2 border-brand pt-7">
          <h1 className="text-xl font-semibold tracking-tight">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            {isSignup ? 'Start generating documentation in under a minute.' : 'Log in to see your projects.'}
          </p>

          {formError && (
            <Alert
              className="mt-6"
              tone={locked ? 'warning' : 'error'}
              error={formError}
              title={formError.code === 'invalid_credentials' ? 'Incorrect email or password' : undefined}
            />
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            {isSignup && (
              <div>
                <Label htmlFor="name">Name</Label>
                <Input
                  ref={refs.name}
                  id="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={update('name')}
                  onBlur={blur('name')}
                  placeholder="Ada Lovelace"
                  maxLength={80}
                  invalid={Boolean(fieldError('name'))}
                  aria-describedby="name-error"
                />
                <FieldError id="name-error">{fieldError('name')}</FieldError>
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                ref={refs.email}
                id="email"
                type="email"
                autoComplete={isSignup ? 'email' : 'username'}
                value={form.email}
                onChange={update('email')}
                onBlur={blur('email')}
                placeholder="you@example.com"
                maxLength={254}
                invalid={Boolean(fieldError('email'))}
                aria-describedby="email-error"
              />
              <FieldError id="email-error">
                {fieldError('email')}
                {serverFieldErrors.email && isSignup && /already exists/i.test(serverFieldErrors.email) && (
                  <>
                    {' '}
                    <Link to="/login" className="underline underline-offset-2 hover:text-red-200">
                      Log in
                    </Link>
                  </>
                )}
              </FieldError>
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  ref={refs.password}
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={update('password')}
                  onBlur={blur('password')}
                  className="pr-11"
                  maxLength={128}
                  invalid={Boolean(fieldError('password'))}
                  aria-describedby="password-error password-strength"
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
              <FieldError id="password-error">{fieldError('password')}</FieldError>
              {isSignup && !fieldError('password') && <PasswordStrength id="password-strength" password={form.password} />}
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={submitting} disabled={locked && formError?.code === 'account_locked'}>
              {isSignup ? 'Create account' : 'Log in'}
            </Button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-zinc-400">
          {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          <Link to={isSignup ? '/login' : '/signup'} className="text-brand-ink hover:text-brand" state={location.state}>
            {isSignup ? 'Log in' : 'Sign up'}
          </Link>
        </p>
      </div>
    </div>
  );
}
