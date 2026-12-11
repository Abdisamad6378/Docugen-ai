import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError, unauthorized } from '../lib/errors.js';
import { rateLimit } from '../lib/rateLimit.js';
import { publicUser } from '../lib/users.js';
import { readEmail, readName, readNewPassword } from '../lib/validate.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { getUsage } from '../services/usage.js';

const router = Router();

export const BCRYPT_ROUNDS = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

// Compared against when the email is unknown, so a missing account takes as
// long to reject as a wrong password (no timing-based account discovery).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many sign-in attempts from your network. Please wait 15 minutes and try again.',
});
const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many accounts created from your network. Please try again later.',
});

router.post('/signup', signupLimiter, async (req, res) => {
  const name = readName(req.body.name);
  const email = readEmail(req.body.email);
  const password = readNewPassword(req.body.password, { email });

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists. Log in instead.', { code: 'email_taken', field: 'email' });
  }

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS), lastLoginAt: new Date() },
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', authLimiter, async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase().slice(0, 254);
  const password = String(req.body.password || '').slice(0, 200);
  if (!email || !password) {
    throw new HttpError(400, 'Enter your email and password.', { code: 'credentials_required', field: email ? 'password' : 'email' });
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    const minutes = Math.ceil((user.lockedUntil - Date.now()) / 60000);
    await bcrypt.compare(password, DUMMY_HASH);
    throw new HttpError(
      429,
      `This account is temporarily locked after too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      { code: 'account_locked', retryAfter: minutes * 60 },
    );
  }

  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    if (user) {
      const failedLogins = user.failedLogins + 1;
      const lock = failedLogins >= MAX_FAILED_LOGINS;
      await prisma.user.update({
        where: { id: user.id },
        data: lock
          ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) }
          : { failedLogins },
      });
      if (lock) {
        throw new HttpError(429, `Too many failed attempts. For your security this account is locked for ${LOCK_MINUTES} minutes.`, {
          code: 'account_locked',
          retryAfter: LOCK_MINUTES * 60,
        });
      }
    }
    throw unauthorized("That email and password don't match. Check them and try again.", { code: 'invalid_credentials' });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  res.json({ token: signToken(updated), user: publicUser(updated) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw unauthorized('Account not found. Please log in again.');
  res.json({ user: publicUser(user), usage: await getUsage(user.id) });
});

export default router;
