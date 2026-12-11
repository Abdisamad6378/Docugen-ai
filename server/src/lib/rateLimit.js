import { tooMany } from './errors.js';

/**
 * Small fixed-window rate limiter keyed by client IP (and optionally more).
 * In-memory, so on serverless it is per warm instance: a first line of defence.
 * Account lockout in routes/auth.js is the durable, database-backed protection.
 */
export function rateLimit({ windowMs, max, key = (req) => req.ip, message }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    }
    const id = key(req);
    let entry = hits.get(id);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(id, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.reset - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return next(tooMany(message || 'Too many requests. Please wait a moment and try again.', { retryAfter }));
    }
    next();
  };
}
