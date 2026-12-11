import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { badRequest, notFound } from '../lib/errors.js';
import { rateLimit } from '../lib/rateLimit.js';
import { readText } from '../lib/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { LIMITS, fetchRepoFiles, listRepoFiles } from '../services/github.js';
import { DOC_TYPES } from '../services/prompts.js';
import { streamDocument, toHttpError } from '../services/ai.js';
import { consumeGeneration, refundGeneration } from '../services/usage.js';

const router = Router();
router.use(requireAuth);

const githubLimiter = rateLimit({ windowMs: 60 * 1000, max: 10, key: (req) => `user:${req.userId}` });

const DETAIL_LEVELS = ['brief', 'standard', 'comprehensive'];
const AUDIENCES = ['beginner', 'experienced'];

const LANGUAGE_EXT = {
  javascript: 'js', typescript: 'ts', python: 'py', java: 'java', go: 'go', ruby: 'rb', php: 'php',
  csharp: 'cs', rust: 'rs', kotlin: 'kt', swift: 'swift', sql: 'sql', shell: 'sh', cpp: 'cpp', c: 'c',
};

function readOptions(body) {
  const options = {};
  if (body.detailLevel !== undefined) {
    if (!DETAIL_LEVELS.includes(body.detailLevel)) throw badRequest('Invalid detail level.');
    options.detailLevel = body.detailLevel;
  }
  if (body.audience !== undefined) {
    if (!AUDIENCES.includes(body.audience)) throw badRequest('Invalid audience.');
    options.audience = body.audience;
  }
  return options;
}

async function findOwnedProject(req, include) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw notFound('Project not found.');
  const project = await prisma.project.findFirst({ where: { id, userId: req.userId }, include });
  if (!project) throw notFound('Project not found.');
  return project;
}

// List the user's projects for the dashboard.
router.get('/', async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { userId: req.userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: { select: { files: true } },
      documents: { select: { type: true } },
    },
  });
  res.json({ projects });
});

// Create a project from pasted code.
router.post('/', async (req, res) => {
  const name = readText(req.body.name, { label: 'project name', max: 100, field: 'name' });
  const code = String(req.body.code || '');
  const language = String(req.body.language || 'javascript').toLowerCase();
  if (!LANGUAGE_EXT[language]) throw badRequest('Choose a language from the list.', { field: 'language' });
  if (!code.trim()) throw badRequest('Paste some code first.', { field: 'code' });
  const sizeBytes = Buffer.byteLength(code);
  if (sizeBytes > LIMITS.maxTotalBytes) {
    throw badRequest(`That's too much code (${Math.round(sizeBytes / 1024)} KB). The limit is ${LIMITS.maxTotalBytes / 1024} KB.`);
  }

  // Keep the file name to a plain relative path.
  const fileName =
    String(req.body.fileName || '')
      .trim()
      .replace(/\\/g, '/')
      .replace(/^(\.\.?\/)+|^\/+/g, '')
      .replace(/[^\w./-]/g, '_')
      .slice(0, 200) || `main.${LANGUAGE_EXT[language]}`;
  const project = await prisma.project.create({
    data: {
      userId: req.userId,
      name,
      sourceType: 'paste',
      language,
      ...readOptions(req.body),
      files: { create: [{ path: fileName, content: code, sizeBytes }] },
    },
  });
  res.status(201).json({ project });
});

// Create a project from a public GitHub repo and a list of selected file paths.
router.post('/github', githubLimiter, async (req, res) => {
  const paths = Array.isArray(req.body.paths) ? [...new Set(req.body.paths.map(String))] : [];
  if (paths.length === 0) throw badRequest('Select at least one file.');
  if (paths.length > LIMITS.maxFiles) throw badRequest(`Select at most ${LIMITS.maxFiles} files.`);

  // Re-check the selection against the repo instead of trusting the client.
  const repo = await listRepoFiles(req.body.repoUrl);
  const eligible = new Map(repo.files.map((f) => [f.path, f.size]));
  const unknown = paths.find((p) => !eligible.has(p));
  if (unknown) throw badRequest(`${unknown} can't be included.`);
  const total = paths.reduce((sum, p) => sum + eligible.get(p), 0);
  if (total > LIMITS.maxTotalBytes) {
    throw badRequest(`The selected files are ${Math.round(total / 1024)} KB. Deselect some files to stay under ${LIMITS.maxTotalBytes / 1024} KB.`);
  }

  const files = await fetchRepoFiles(repo, paths);
  const project = await prisma.project.create({
    data: {
      userId: req.userId,
      name: readText(req.body.name, { label: 'project name', max: 100, field: 'name', required: false }) || repo.repo,
      sourceType: 'github',
      repoUrl: repo.repoUrl,
      language: repo.language?.toLowerCase() ?? null,
      ...readOptions(req.body),
      files: { create: files },
    },
  });
  res.status(201).json({ project });
});

// One project with its file list (without contents) and documents.
router.get('/:id', async (req, res) => {
  const project = await findOwnedProject(req, {
    files: { select: { id: true, path: true, sizeBytes: true }, orderBy: { path: 'asc' } },
    documents: { orderBy: { createdAt: 'asc' } },
  });
  res.json({ project });
});

router.delete('/:id', async (req, res) => {
  const project = await findOwnedProject(req);
  await prisma.project.delete({ where: { id: project.id } });
  res.status(204).end();
});

/**
 * Generates one document and streams it back as server-sent events:
 *   event: delta  data: { text }
 *   event: done   data: { document }
 *   event: error  data: { message, status }
 */
router.post('/:id/generate', async (req, res) => {
  const type = String(req.body.type || '');
  if (!DOC_TYPES[type]) throw badRequest('Unknown document type.');

  let project = await findOwnedProject(req, { files: true });
  const options = readOptions(req.body);
  if (Object.keys(options).length) {
    project = { ...project, ...(await prisma.project.update({ where: { id: project.id }, data: options })) };
  }

  await consumeGeneration(req.userId);

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  // Stop calling the AI if the user closes the page.
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });

  let receivedText = false;
  try {
    const content = await streamDocument({
      project,
      files: project.files,
      type,
      signal: controller.signal,
      onText: (text) => {
        receivedText = true;
        send('delta', { text });
      },
    });

    const document = await prisma.document.upsert({
      where: { projectId_type: { projectId: project.id, type } },
      create: { projectId: project.id, type, content },
      update: { content, version: { increment: 1 } },
    });
    await prisma.project.update({ where: { id: project.id }, data: { updatedAt: new Date() } });
    send('done', { document });
  } catch (error) {
    if (controller.signal.aborted) return;
    if (!receivedText) await refundGeneration(req.userId);
    const httpError = toHttpError(error);
    send('error', { message: httpError.message, status: httpError.status });
  } finally {
    res.end();
  }
});

export default router;
