import { cx } from '../components/ui.jsx';

// Client-side checks that mirror the server's rules (server/src/lib/validate.js),
// so most mistakes are caught before a request is sent.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMON = new Set(['password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop', '11111111', '00000000', 'iloveyou', 'abc12345', 'letmein1', 'welcome1', 'admin123', 'passw0rd']);

export function validateName(name) {
  if (!name.trim()) return 'Enter your name.';
  if (name.trim().length > 80) return 'Your name can be at most 80 characters.';
  return null;
}

export function validateEmail(email) {
  const value = email.trim();
  if (!value) return 'Enter your email address.';
  if (!EMAIL_RE.test(value)) return 'Enter an email address in the format name@example.com.';
  return null;
}

export function validateNewPassword(password, email = '') {
  if (!password) return 'Create a password.';
  if (password.length < 8) return `Use 8 or more characters (${8 - password.length} more to go).`;
  if (new TextEncoder().encode(password).length > 72) return 'Use 72 characters or fewer.';
  const lower = password.toLowerCase();
  const emailLower = email.trim().toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return 'That password is too easy to guess. Try a longer phrase.';
  if (emailLower && (lower === emailLower || lower === emailLower.split('@')[0])) return "Your password can't be the same as your email.";
  return null;
}

function score(password) {
  if (!password) return 0;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((re) => re.test(password)).length;
  let points = password.length >= 8 ? 1 : 0;
  if (password.length >= 12) points += 1;
  if (password.length >= 16 || variety >= 3) points += 1;
  if (password.length >= 12 && variety >= 3) points += 1;
  return points;
}

const LEVELS = [
  { label: 'Too short', color: 'bg-red-400' },
  { label: 'Weak', color: 'bg-red-400' },
  { label: 'Fair', color: 'bg-amber-400' },
  { label: 'Good', color: 'bg-brand' },
  { label: 'Strong', color: 'bg-emerald-400' },
];

/** Four-segment strength meter, like the ones on big sign-up forms. */
export function PasswordStrength({ password, id }) {
  const points = score(password);
  const level = LEVELS[points];
  return (
    <div id={id} className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cx('h-1 flex-1 rounded-full', i <= points ? level.color : 'bg-[#26262a]')} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">
        {password ? (
          <>
            Password strength: <span className="text-zinc-300">{level.label}</span>
          </>
        ) : (
          'Use 8 or more characters. A short phrase is easy to remember and hard to guess.'
        )}
      </p>
    </div>
  );
}
