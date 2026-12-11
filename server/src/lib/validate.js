import { badRequest } from './errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// A few of the most breached passwords; length rules catch most of the rest.
const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123',
  'qwertyuiop', '11111111', '00000000', 'iloveyou', 'abc12345', 'letmein1', 'welcome1',
  'admin123', 'passw0rd', 'football', 'baseball', 'sunshine', 'princess', 'trustno1',
]);

export function readName(value) {
  const name = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!name) throw badRequest('Enter your name.', { code: 'name_required', field: 'name' });
  if (name.length > 80) throw badRequest('Your name can be at most 80 characters.', { code: 'name_too_long', field: 'name' });
  return name;
}

export function readEmail(value) {
  const email = String(value ?? '').trim().toLowerCase();
  if (!email) throw badRequest('Enter your email address.', { code: 'email_required', field: 'email' });
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    throw badRequest('Enter an email address in the format name@example.com.', { code: 'email_invalid', field: 'email' });
  }
  return email;
}

/** Validates a new password. `field` lets the settings page point at the right input. */
export function readNewPassword(value, { email, field = 'password' } = {}) {
  const password = String(value ?? '');
  if (password.length < 8) throw badRequest('Use 8 or more characters for your password.', { code: 'password_too_short', field });
  // bcrypt only uses the first 72 bytes, and huge inputs waste CPU.
  if (Buffer.byteLength(password) > 72) throw badRequest('Use 72 characters or fewer for your password.', { code: 'password_too_long', field });
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower) || /^(.)\1+$/.test(password)) {
    throw badRequest('That password is too easy to guess. Try a longer phrase or mix in numbers and symbols.', { code: 'password_weak', field });
  }
  if (email && (lower === email || lower === email.split('@')[0])) {
    throw badRequest("Your password can't be the same as your email.", { code: 'password_weak', field });
  }
  return password;
}

export function readText(value, { label, max, field, required = true }) {
  const text = String(value ?? '').trim();
  if (required && !text) throw badRequest(`Enter a ${label}.`, { field });
  if (text.length > max) throw badRequest(`The ${label} can be at most ${max} characters.`, { field });
  return text;
}
