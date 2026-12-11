import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listRepoFiles } from '../services/github.js';
import { rateLimit } from '../lib/rateLimit.js';

const router = Router();

// Lists a public repo's files with a suggested selection, without saving anything.
router.post('/preview', requireAuth, rateLimit({ windowMs: 60 * 1000, max: 20, key: (req) => `user:${req.userId}` }), async (req, res) => {
  res.json(await listRepoFiles(req.body.repoUrl));
});

export default router;
