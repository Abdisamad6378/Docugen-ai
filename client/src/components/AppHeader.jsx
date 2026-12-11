import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { LayoutGrid, LogOut, Settings, User } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Avatar, Logo, cx } from './ui.jsx';

export function UsageMeter({ usage, className }) {
  if (!usage) return null;
  const pct = Math.min(100, (usage.used / usage.limit) * 100);
  return (
    <div className={cx('min-w-40', className)} title="AI generations used today (resets at midnight UTC)">
      <div className="mb-1 flex justify-between text-xs text-zinc-400">
        <span>Generations today</span>
        <span className="font-mono text-zinc-300">
          {usage.used} / {usage.limit}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-[#26262a]">
        <div className={cx('h-full rounded-full', pct >= 100 ? 'bg-red-400' : 'bg-brand')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  if (!user) return null;
  const item = 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-zinc-300 hover:bg-white/5 hover:text-zinc-100';
  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar user={user} size={36} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-40 w-64 rounded-lg border border-line-strong bg-card p-1">
          <div className="flex items-center gap-3 border-b border-line px-3 py-3">
            <Avatar user={user} size={36} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-100">{user.name}</p>
              <p className="truncate text-xs text-zinc-500">{user.email}</p>
            </div>
          </div>
          <div className="py-1">
            <button role="menuitem" onClick={() => go('/dashboard')} className={item}>
              <LayoutGrid className="size-4" aria-hidden /> Dashboard
            </button>
            <button role="menuitem" onClick={() => go('/settings#profile')} className={item}>
              <User className="size-4" aria-hidden /> Your profile
            </button>
            <button role="menuitem" onClick={() => go('/settings')} className={item}>
              <Settings className="size-4" aria-hidden /> Account settings
            </button>
          </div>
          <div className="border-t border-line pt-1">
            <button
              role="menuitem"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className={item}
            >
              <LogOut className="size-4" aria-hidden /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppHeader() {
  const { usage } = useAuth();
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-7">
        <div className="flex items-center gap-8">
          <Link to="/dashboard" aria-label="DocuGen dashboard">
            <Logo />
          </Link>
          <nav className="hidden sm:block">
            <NavLink
              to="/dashboard"
              className={({ isActive }) => cx('text-sm', isActive ? 'text-zinc-100' : 'text-zinc-400 hover:text-zinc-100')}
            >
              Dashboard
            </NavLink>
          </nav>
        </div>
        <div className="flex items-center gap-5">
          <UsageMeter usage={usage} className="hidden md:block" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
