import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError, badRequest, unauthorized } from '../lib/errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { getUsage } from '../services/usage.js';

const router = Router();

const publicUser = ({ id, email, name, createdAt }) => ({ id, email, name, createdAt });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name) throw badRequest('Please enter your name.');
  if (!EMAIL_RE.test(email)) throw badRequest('Please enter a valid email address.');
  if (password.length < 8) throw badRequest('Password must be at least 8 characters.');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, 'An account with this email already exists.');

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw unauthorized('Incorrect email or password.');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw unauthorized('Account not found. Please log in again.');
  res.json({ user: publicUser(user), usage: await getUsage(user.id) });
});

export default router;
