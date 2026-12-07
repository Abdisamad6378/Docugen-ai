import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { listRepoFiles } from '../services/github.js';

const router = Router();

// Lists a public repo's files with a suggested selection, without saving anything.
router.post('/preview', requireAuth, async (req, res) => {
  res.json(await listRepoFiles(req.body.repoUrl));
});

export default router;
