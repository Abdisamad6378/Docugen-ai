import { Link } from 'react-router';
import { Loader2 } from 'lucide-react';

export const cx = (...classes) => classes.filter(Boolean).join(' ');

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400';

const BUTTON_VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-hover shadow-[0_0_24px_-8px_rgba(124,92,255,0.7)]',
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
        <rect width="32" height="32" rx="8" fill="#7C5CFF" />
        <path d="M10 7h8l5 5v13H10z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M18 7v5h5" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 18l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#fff" />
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
  violet: 'border-[#4b3869] bg-[#292035] text-violet-200',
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
              active ? 'bg-[#2a2633] text-violet-200' : 'text-zinc-400 hover:text-zinc-100',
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
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-16 text-center">
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-[#4b3869] bg-[#292035] text-violet-200">
          <Icon className="size-5" aria-hidden />
        </div>
      )}
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      {children && <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-400">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-2 text-xs text-red-300">
      {children}
    </p>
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
