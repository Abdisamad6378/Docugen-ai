import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError, badRequest } from '../lib/errors.js';
import { rateLimit } from '../lib/rateLimit.js';
import { publicUser } from '../lib/users.js';
import { readEmail, readName, readNewPassword } from '../lib/validate.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { BCRYPT_ROUNDS } from './auth.js';

const router = Router();
router.use(requireAuth);

// Password checks on this router are rate limited per user, so a stolen
// session can't be used to brute-force the password.
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  key: (req) => `user:${req.userId}`,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

async function loadUser(req) {
  return prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
}

async function checkPassword(user, password, field = 'currentPassword') {
  const ok = await bcrypt.compare(String(password || '').slice(0, 200), user.passwordHash);
  if (!ok) throw new HttpError(403, "That password isn't right.", { code: 'wrong_password', field });
}

// Name and email. Changing the email needs the current password.
router.patch('/profile', passwordLimiter, async (req, res) => {
  const user = await loadUser(req);
  const data = {};
  if (req.body.name !== undefined) data.name = readName(req.body.name);
  if (req.body.email !== undefined) {
    const email = readEmail(req.body.email);
    if (email !== user.email) {
      await checkPassword(user, req.body.currentPassword);
      const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (taken) throw new HttpError(409, 'Another account already uses this email.', { code: 'email_taken', field: 'email' });
      data.email = email;
    }
  }
  const updated = await prisma.user.update({ where: { id: user.id }, data });
  res.json({ user: publicUser(updated) });
});

// Profile picture, sent as a data: URL that the browser has already resized.
const MAX_AVATAR_BYTES = 200 * 1024;
const SIGNATURES = {
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
};

router.put('/avatar', async (req, res) => {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(req.body.image || ''));
  if (!match) throw badRequest('Upload a PNG, JPG or WebP image.', { code: 'avatar_type', field: 'avatar' });
  const [, mime, base64] = match;
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length > MAX_AVATAR_BYTES) throw badRequest('That image is too large. Use one under 200 KB.', { code: 'avatar_size', field: 'avatar' });
  // Check the file really is the image type it claims to be.
  if (!SIGNATURES[mime](bytes)) throw badRequest("That file doesn't look like a valid image.", { code: 'avatar_invalid', field: 'avatar' });

  const updated = await prisma.user.update({ where: { id: req.userId }, data: { avatar: `data:${mime};base64,${base64}` } });
  res.json({ user: publicUser(updated) });
});

router.delete('/avatar', async (req, res) => {
  const updated = await prisma.user.update({ where: { id: req.userId }, data: { avatar: null } });
  res.json({ user: publicUser(updated) });
});

// Changing the password signs out every other session.
router.post('/password', passwordLimiter, async (req, res) => {
  const user = await loadUser(req);
  await checkPassword(user, req.body.currentPassword);
  const password = readNewPassword(req.body.newPassword, { email: user.email, field: 'newPassword' });
  if (await bcrypt.compare(password, user.passwordHash)) {
    throw badRequest('Choose a password you are not already using.', { code: 'password_reused', field: 'newPassword' });
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      passwordChangedAt: new Date(),
      tokenVersion: { increment: 1 },
    },
  });
  res.json({ token: signToken(updated), user: publicUser(updated) });
});

// Signs out every device, then hands this one a fresh token.
router.post('/sessions/revoke', async (req, res) => {
  const updated = await prisma.user.update({ where: { id: req.userId }, data: { tokenVersion: { increment: 1 } } });
  res.json({ token: signToken(updated), user: publicUser(updated) });
});

// Everything stored about the user, as a JSON download.
router.get('/export', async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.userId },
    include: { projects: { include: { files: true, documents: true }, orderBy: { createdAt: 'asc' } } },
  });
  const { passwordHash: _h, tokenVersion: _v, failedLogins: _f, lockedUntil: _l, ...safe } = user;
  res.set('Content-Disposition', 'attachment; filename="docugen-export.json"');
  res.json({ exportedAt: new Date().toISOString(), account: safe });
});

router.delete('/', passwordLimiter, async (req, res) => {
  const user = await loadUser(req);
  await checkPassword(user, req.body.password, 'password');
  await prisma.user.delete({ where: { id: user.id } }); // projects, files and docs cascade
  res.status(204).end();
});

export default router;
