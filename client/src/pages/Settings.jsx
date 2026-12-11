import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Camera, Download, Eye, EyeOff, LogOut, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { PasswordStrength, validateEmail, validateName, validateNewPassword } from '../lib/forms.jsx';
import AppHeader, { UsageMeter } from '../components/AppHeader.jsx';
import { Alert, Avatar, Button, FieldError, Input, Label, cx } from '../components/ui.jsx';
import { useToast } from '../components/Toast.jsx';

const SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'password', label: 'Password' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'usage', label: 'Usage' },
  { id: 'data', label: 'Your data' },
  { id: 'danger', label: 'Delete account' },
];

const formatDate = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';

/** Crops the image to a centred square and shrinks it to 256 px, so uploads stay small. */
async function resizeAvatar(file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  bitmap.close?.();
  const webp = canvas.toDataURL('image/webp', 0.85);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
}

function Section({ id, title, description, children, tone }) {
  return (
    <section id={id} className="scroll-mt-24 grid gap-6 border-t border-line py-10 first:border-t-0 first:pt-0 lg:grid-cols-[14rem_1fr]">
      <div>
        <h2 className={cx('font-semibold', tone === 'danger' ? 'text-red-300' : 'text-zinc-100')}>{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-6 text-zinc-400">{description}</p>}
      </div>
      <div className="max-w-lg">{children}</div>
    </section>
  );
}

function PasswordInput({ id, value, onChange, invalid, autoComplete, inputRef, describedBy }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        ref={inputRef}
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className="pr-11"
        maxLength={128}
        invalid={invalid}
        aria-describedby={describedBy}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-200"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function ProfileSection() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState({ name: user.name, email: user.email, currentPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');

  const emailChanged = form.email.trim().toLowerCase() !== user.email;
  const dirty = form.name.trim() !== user.name || emailChanged;
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: null }));
  };

  async function save(e) {
    e.preventDefault();
    setFormError(null);
    const next = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      currentPassword: emailChanged && !form.currentPassword ? 'Enter your current password to change your email.' : null,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSaving(true);
    try {
      const body = { name: form.name };
      if (emailChanged) Object.assign(body, { email: form.email, currentPassword: form.currentPassword });
      const data = await api('/account/profile', { method: 'PATCH', body });
      updateUser(data.user);
      setForm({ name: data.user.name, email: data.user.email, currentPassword: '' });
      toast('Profile updated');
    } catch (err) {
      if (err.field) setErrors({ [err.field]: err.message });
      else setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarError('');
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return setAvatarError('Choose a PNG, JPG, WebP or GIF image.');
    if (file.size > 10 * 1024 * 1024) return setAvatarError('That image is over 10 MB. Choose a smaller one.');
    setAvatarBusy(true);
    try {
      const image = await resizeAvatar(file);
      const data = await api('/account/avatar', { method: 'PUT', body: { image } });
      updateUser(data.user);
      toast('Profile picture updated');
    } catch (err) {
      setAvatarError(err.message || "We couldn't read that image. Try a different file.");
    } finally {
      setAvatarBusy(false);
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      const data = await api('/account/avatar', { method: 'DELETE' });
      updateUser(data.user);
      toast('Profile picture removed');
    } catch (err) {
      setAvatarError(err.message);
    } finally {
      setAvatarBusy(false);
    }
  }

  return (
    <Section id="profile" title="Profile" description="Your name and picture appear in the app. Your email is used to log in.">
      <div className="flex items-center gap-5">
        <div className="relative">
          <Avatar user={user} size={72} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-zinc-100 text-zinc-900 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            aria-label="Upload a new profile picture"
            disabled={avatarBusy}
          >
            <Camera className="size-4" aria-hidden />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => fileRef.current?.click()} loading={avatarBusy}>
            Upload picture
          </Button>
          {user.avatar && (
            <Button size="sm" variant="ghost" onClick={removeAvatar} disabled={avatarBusy}>
              Remove
            </Button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={onFile} />
      </div>
      <p className="mt-3 text-xs text-zinc-500">Square images work best. We crop and resize it to 256 × 256.</p>
      <FieldError>{avatarError}</FieldError>

      <form onSubmit={save} className="mt-8 space-y-4" noValidate>
        <Alert error={formError} />
        <div>
          <Label htmlFor="profile-name">Name</Label>
          <Input id="profile-name" value={form.name} onChange={set('name')} maxLength={80} autoComplete="name" invalid={Boolean(errors.name)} aria-describedby="profile-name-error" />
          <FieldError id="profile-name-error">{errors.name}</FieldError>
        </div>
        <div>
          <Label htmlFor="profile-email">Email</Label>
          <Input id="profile-email" type="email" value={form.email} onChange={set('email')} maxLength={254} autoComplete="email" invalid={Boolean(errors.email)} aria-describedby="profile-email-error" />
          <FieldError id="profile-email-error">{errors.email}</FieldError>
        </div>
        {emailChanged && (
          <div>
            <Label htmlFor="profile-current-password" hint="Required to change your email">
              Current password
            </Label>
            <PasswordInput
              id="profile-current-password"
              value={form.currentPassword}
              onChange={set('currentPassword')}
              autoComplete="current-password"
              invalid={Boolean(errors.currentPassword)}
              describedBy="profile-current-password-error"
            />
            <FieldError id="profile-current-password-error">{errors.currentPassword}</FieldError>
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button type="submit" variant="primary" loading={saving} disabled={!dirty}>
            Save changes
          </Button>
          {dirty && (
            <Button type="button" variant="ghost" onClick={() => { setForm({ name: user.name, email: user.email, currentPassword: '' }); setErrors({}); }}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Section>
  );
}

function PasswordSection() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const empty = { currentPassword: '', newPassword: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: null }));
  };

  async function submit(e) {
    e.preventDefault();
    setFormError(null);
    const next = {
      currentPassword: form.currentPassword ? null : 'Enter your current password.',
      newPassword: validateNewPassword(form.newPassword, user.email),
      confirm: form.confirm === form.newPassword ? null : "The passwords don't match.",
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSaving(true);
    try {
      const data = await api('/account/password', { method: 'POST', body: { currentPassword: form.currentPassword, newPassword: form.newPassword } });
      updateUser(data.user, data.token);
      setForm(empty);
      toast('Password changed. Other devices have been signed out.');
    } catch (err) {
      if (err.field) setErrors({ [err.field]: err.message });
      else setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section
      id="password"
      title="Password"
      description={`Changing your password signs you out everywhere else. Last changed: ${user.passwordChangedAt ? formatDate(user.passwordChangedAt) : 'never'}.`}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Alert error={formError} />
        <div>
          <Label htmlFor="current-password">Current password</Label>
          <PasswordInput id="current-password" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" invalid={Boolean(errors.currentPassword)} describedBy="current-password-error" />
          <FieldError id="current-password-error">{errors.currentPassword}</FieldError>
        </div>
        <div>
          <Label htmlFor="new-password">New password</Label>
          <PasswordInput id="new-password" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" invalid={Boolean(errors.newPassword)} describedBy="new-password-error" />
          <FieldError id="new-password-error">{errors.newPassword}</FieldError>
          {!errors.newPassword && <PasswordStrength password={form.newPassword} />}
        </div>
        <div>
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <PasswordInput id="confirm-password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" invalid={Boolean(errors.confirm)} describedBy="confirm-password-error" />
          <FieldError id="confirm-password-error">{errors.confirm}</FieldError>
        </div>
        <Button type="submit" variant="primary" loading={saving} disabled={!form.currentPassword && !form.newPassword}>
          Change password
        </Button>
      </form>
    </Section>
  );
}

function SessionsSection() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function revoke() {
    if (!window.confirm('Sign out of DocuGen on every other browser and device?')) return;
    setBusy(true);
    setError(null);
    try {
      const data = await api('/account/sessions/revoke', { method: 'POST' });
      updateUser(data.user, data.token);
      toast('Signed out of all other devices');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section id="sessions" title="Sessions" description="If you used DocuGen on a shared or lost device, sign it out from here.">
      <dl className="divide-y divide-line border-y border-line text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-zinc-400">Last login</dt>
          <dd className="text-zinc-200">{formatDate(user.lastLoginAt)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-zinc-400">Member since</dt>
          <dd className="text-zinc-200">{formatDate(user.createdAt)}</dd>
        </div>
      </dl>
      <Alert error={error} className="mt-4" />
      <Button className="mt-5" onClick={revoke} loading={busy}>
        <LogOut className="size-4" aria-hidden /> Sign out of all other devices
      </Button>
    </Section>
  );
}

function UsageSection() {
  const { usage, refresh } = useAuth();
  useEffect(() => {
    refresh();
  }, [refresh]);
  return (
    <Section id="usage" title="Usage" description="Each document you generate or section you revise uses one generation.">
      <UsageMeter usage={usage} className="max-w-sm" />
      <p className="mt-3 text-xs text-zinc-500">Your allowance resets every day at midnight UTC.</p>
    </Section>
  );
}

function DataSection() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const data = await api('/account/export');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `docugen-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('Your data export has downloaded');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section id="data" title="Your data" description="Download a copy of your account, projects, source files and generated documents as JSON.">
      <Alert error={error} className="mb-4" />
      <Button onClick={download} loading={busy}>
        <Download className="size-4" aria-hidden /> Download my data
      </Button>
    </Section>
  );
}

function DangerSection() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function remove(e) {
    e.preventDefault();
    setError(null);
    if (!password) return setFieldError('Enter your password to confirm.');
    setBusy(true);
    try {
      await api('/account', { method: 'DELETE', body: { password } });
      logout();
      navigate('/', { replace: true });
      toast('Your account and all its data have been deleted');
    } catch (err) {
      if (err.field) setFieldError(err.message);
      else setError(err);
      setBusy(false);
    }
  }

  return (
    <Section id="danger" title="Delete account" tone="danger" description="Permanently deletes your account, every project and every generated document. This can't be undone.">
      {!open ? (
        <Button variant="danger" onClick={() => setOpen(true)}>
          <Trash2 className="size-4" aria-hidden /> Delete my account
        </Button>
      ) : (
        <form onSubmit={remove} className="space-y-4 border-l-2 border-red-500/60 pl-5" noValidate>
          <Alert tone="warning" title="This is permanent">
            Consider downloading your data first. Once deleted, your projects and documents can't be recovered.
          </Alert>
          <Alert error={error} />
          <div>
            <Label htmlFor="delete-password">Your password</Label>
            <PasswordInput
              id="delete-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldError('');
              }}
              autoComplete="current-password"
              invalid={Boolean(fieldError)}
              describedBy="delete-password-error"
            />
            <FieldError id="delete-password-error">{fieldError}</FieldError>
          </div>
          <label className="flex items-start gap-2.5 text-sm text-zinc-300">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 size-4 accent-red-500" />
            I understand that my account and all of its data will be permanently deleted.
          </label>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" loading={busy} disabled={!confirmed}>
              Permanently delete account
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setOpen(false); setPassword(''); setConfirmed(false); setFieldError(''); setError(null); }}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}

export default function Settings() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="mx-auto max-w-[1200px] px-5 py-10 md:px-7">
        <div className="flex items-center gap-4 border-b border-line pb-8">
          <Avatar user={user} size={48} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">Account settings</h1>
            <p className="truncate text-sm text-zinc-400">{user.email}</p>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-[10rem_minmax(0,1fr)]">
          <nav aria-label="Settings sections" className="min-w-0 md:sticky md:top-8 md:self-start">
            <ul className="flex gap-1 overflow-x-auto text-sm md:flex-col">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={cx(
                      'block whitespace-nowrap rounded-md px-3 py-2 hover:bg-white/5',
                      s.id === 'danger' ? 'text-red-300/90 hover:text-red-200' : 'text-zinc-400 hover:text-zinc-100',
                    )}
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <ProfileSection />
            <PasswordSection />
            <SessionsSection />
            <UsageSection />
            <DataSection />
            <DangerSection />
          </div>
        </div>
      </div>
    </div>
  );
}
