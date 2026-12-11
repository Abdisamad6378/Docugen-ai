import { randomUUID } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Prisma } from '@prisma/client';
import { HttpError } from './lib/errors.js';
import { rateLimit } from './lib/rateLimit.js';
import authRoutes from './routes/auth.js';
import accountRoutes from './routes/account.js';
import projectRoutes from './routes/projects.js';
import documentRoutes from './routes/documents.js';
import githubRoutes from './routes/github.js';

const app = express();

// Vercel sits in front of the app, so trust its X-Forwarded-For for req.ip.
app.set('trust proxy', 1);
app.disable('x-powered-by');

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''));

// Every response gets an id, shown to users on server errors so a report can be matched to the logs.
app.use((req, res, next) => {
  req.id = randomUUID().slice(0, 8);
  res.set('X-Request-Id', req.id);
  next();
});
// A JSON API: no scripts, frames or embedding allowed.
app.use(
  helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(cors({ origin: allowedOrigins, exposedHeaders: ['X-Request-Id', 'Retry-After'], maxAge: 600 }));
app.use(express.json({ limit: '1mb' }));
// Coarse per-IP ceiling for the whole API; tighter limits sit on sensitive routes.
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 300 }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/github', githubRoutes);

app.use((_req, res) => res.status(404).json({ error: "This endpoint doesn't exist.", code: 'not_found' }));

// Express 5 forwards errors thrown in async handlers here.
// Response shape: { error: message, code, field?, retryAfter?, requestId? }
app.use((err, req, res, _next) => {
  if (err instanceof HttpError) {
    const { status, message, code, field, retryAfter } = err;
    return res.status(status).json({ error: message, code, field, retryAfter, requestId: status >= 500 ? req.id : undefined });
  }
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That request is too large.', code: 'payload_too_large' });
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({ error: 'The request was not valid JSON.', code: 'invalid_json' });
  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error(`[${req.id}]`, err);
    return res.status(503).json({
      error: "We can't reach the database right now. Please try again in a moment.",
      code: 'database_unavailable',
      requestId: req.id,
    });
  }
  console.error(`[${req.id}]`, err);
  res.status(500).json({ error: 'Something went wrong on our end. Please try again.', code: 'internal_error', requestId: req.id });
});

export default app;
