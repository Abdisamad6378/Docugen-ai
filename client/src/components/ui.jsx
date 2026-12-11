import { Link } from 'react-router';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { errorTitle } from '../lib/api.js';

export const cx = (...classes) => classes.filter(Boolean).join(' ');

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

const BUTTON_VARIANTS = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover',
  secondary: 'border border-line-strong bg-card text-zinc-100 hover:bg-[#232327]',
  ghost: 'text-zinc-300 hover:bg-white/5 hover:text-white',
  danger: 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20',
};

const BUTTON_SIZES = {
  sm: 'min-h-9 px-3 text-xs',
  md: 'min-h-11 px-3.5 text-sm',
  lg: 'min-h-12 px-5 text-sm',
};

export function Button({ variant = 'secondary', size = 'md', loading = false, disabled, to, className, children, ...props }) {
  const classes = cx(
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    focusRing,
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
    className,
  );
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...props} disabled={loading || disabled}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx('animate-spin', className || 'size-4')} aria-label="Loading" />;
}

export function Logo({ className }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-semibold tracking-tight text-ink', className)}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" fill="var(--color-brand)" />
        <path d="M10 7h8l5 5v13H10z" fill="none" stroke="#11130d" strokeWidth="2" strokeLinejoin="round" />
        <path d="M18 7v5h5" fill="none" stroke="#11130d" strokeWidth="2" strokeLinejoin="round" />
        <path d="M13 17h7M13 21h5" stroke="#11130d" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="text-base">DocuGen</span>
    </span>
  );
}

export function Label({ htmlFor, children, hint }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between text-xs font-medium text-zinc-300">
      {children}
      {hint && <span className="font-normal text-zinc-500">{hint}</span>}
    </label>
  );
}

export function Input({ className, invalid, icon: Icon, ...props }) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />}
      <input
        className={cx(
          'min-h-11 w-full rounded-lg border bg-[#0e0e10] px-3 text-sm text-ink placeholder:text-zinc-600 transition-colors',
          'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30',
          invalid ? 'border-red-500/70' : 'border-line-strong',
          Icon && 'pl-9',
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      />
    </div>
  );
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cx(
        'min-h-11 rounded-lg border border-line-strong bg-[#0e0e10] px-3 text-sm text-ink',
        'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

const BADGE_TONES = {
  neutral: 'border-[#38383e] bg-[#222226] text-zinc-300',
  brand: 'border-brand-line bg-brand-soft text-brand-ink',
  green: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
  blue: 'border-blue-500/25 bg-blue-500/10 text-blue-300',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  red: 'border-red-500/30 bg-red-500/10 text-red-300',
};

export function Badge({ tone = 'neutral', mono = false, className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs', mono && 'font-mono', BADGE_TONES[tone], className)}>
      {children}
    </span>
  );
}

/** Pill-style single choice control, e.g. Brief / Standard / Comprehensive. */
export function Segmented({ options, value, onChange, label, size = 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-line-strong bg-[#0e0e10] p-1">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.id)}
            className={cx(
              'flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs transition-colors',
              size === 'md' ? 'min-h-9' : 'min-h-11',
              focusRing,
              active ? 'bg-brand-soft text-brand-ink' : 'text-zinc-400 hover:text-zinc-100',
            )}
          >
            {option.icon && <option.icon className="size-3.5" aria-hidden />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center border-y border-line px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 text-brand">
          <Icon className="size-5" aria-hidden />
        </div>
      )}
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      {children && <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-400">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

const ALERT_TONES = {
  error: { icon: AlertCircle, bar: 'bg-red-400', icon_: 'text-red-400', bg: 'bg-red-500/[0.07]' },
  warning: { icon: AlertTriangle, bar: 'bg-amber-400', icon_: 'text-amber-400', bg: 'bg-amber-500/[0.07]' },
  success: { icon: CheckCircle2, bar: 'bg-emerald-400', icon_: 'text-emerald-400', bg: 'bg-emerald-500/[0.07]' },
  info: { icon: Info, bar: 'bg-sky-400', icon_: 'text-sky-400', bg: 'bg-sky-500/[0.07]' },
};

/**
 * A banner with a headline and an explanation, e.g. at the top of a form.
 * Pass `error` (an ApiError or Error) to fill title, message and reference id from it.
 */
export function Alert({ tone = 'error', title, error, children, action, className }) {
  if (!error && !title && !children) return null;
  const t = ALERT_TONES[tone];
  const Icon = t.icon;
  const heading = title ?? (error ? errorTitle(error) : null);
  const body = children ?? error?.message;
  return (
    <div role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'} className={cx('relative flex gap-3 overflow-hidden rounded-lg py-3 pl-4 pr-3', t.bg, className)}>
      <span className={cx('absolute inset-y-0 left-0 w-[3px]', t.bar)} aria-hidden />
      <Icon className={cx('mt-0.5 size-4 shrink-0', t.icon_)} aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        {heading && <p className="font-medium text-zinc-100">{heading}</p>}
        {body && <p className={cx('leading-6 text-zinc-300', heading && 'mt-0.5')}>{body}</p>}
        {error?.requestId && <p className="mt-1 font-mono text-[11px] text-zinc-500">Reference: {error.requestId}</p>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
}

/** Inline message under a single field. Give the field aria-describedby={id}. */
export function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 text-xs leading-5 text-red-300">
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Kept for existing forms: an error banner from a plain message. */
export function ErrorText({ children }) {
  if (!children) return null;
  return <Alert className="mt-3">{children}</Alert>;
}

export function Avatar({ user, size = 36, className }) {
  const initials = (user?.name || '?')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const style = { width: size, height: size, fontSize: Math.max(11, size * 0.36) };
  if (user?.avatar) {
    return <img src={user.avatar} alt="" style={style} className={cx('shrink-0 rounded-full object-cover', className)} />;
  }
  return (
    <span style={style} className={cx('flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-ink', className)} aria-hidden>
      {initials}
    </span>
  );
}

/** GitHub mark (brand icons were removed from lucide-react 1.x). */
export function Github({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} {...props}>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.27 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}
