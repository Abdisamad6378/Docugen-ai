import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { HttpError, unauthorized } from '../lib/errors.js';

const ISSUER = 'docugen-api';

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) {
    console.error('JWT_SECRET is missing or shorter than 32 characters.');
    throw new HttpError(500, 'The server is not configured correctly.', { code: 'server_misconfigured' });
  }
  return value;
}

/** Tokens carry the user's tokenVersion, so bumping it signs out every session. */
export function signToken(user) {
  return jwt.sign({ sub: String(user.id), ver: user.tokenVersion }, secret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
    issuer: ISSUER,
  });
}

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(unauthorized());

  let payload;
  try {
    payload = jwt.verify(token, secret(), { algorithms: ['HS256'], issuer: ISSUER });
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    return next(unauthorized('Your session has expired. Please log in again.', { code: 'session_expired' }));
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) }, select: { id: true, tokenVersion: true } });
    if (!user || user.tokenVersion !== payload.ver) {
      return next(unauthorized('You were signed out. Please log in again.', { code: 'session_revoked' }));
    }
    req.userId = user.id;
    next();
  } catch (error) {
    next(error);
  }
}
