import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { badRequest, notFound } from '../lib/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { getSection, replaceSection } from '../lib/markdown.js';
import { reviseSection, toHttpError } from '../services/ai.js';
import { consumeGeneration, refundGeneration } from '../services/usage.js';

const router = Router();
router.use(requireAuth);

const MAX_DOC_BYTES = 200 * 1024;

async function findOwnedDocument(req, includeFiles = false) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw notFound('Document not found.');
  const document = await prisma.document.findFirst({
    where: { id, project: { userId: req.userId } },
    include: includeFiles ? { project: { include: { files: true } } } : undefined,
  });
  if (!document) throw notFound('Document not found.');
  return document;
}

// Save manual edits.
router.put('/:id', async (req, res) => {
  const content = req.body.content;
  if (typeof content !== 'string') throw badRequest('Missing document content.');
  if (Buffer.byteLength(content) > MAX_DOC_BYTES) throw badRequest('This document is too large to save.');

  const existing = await findOwnedDocument(req);
  const document = await prisma.document.update({ where: { id: existing.id }, data: { content } });
  res.json({ document });
});

// Ask the AI to rewrite one "## " section.
router.post('/:id/revise', async (req, res) => {
  const heading = String(req.body.heading || '').trim();
  const instruction = String(req.body.instruction || '').trim();
  if (!heading || heading.length > 200) throw badRequest('Missing section heading.');
  if (!instruction) throw badRequest('Tell the AI how to change this section.');
  if (instruction.length > 1000) throw badRequest('Keep the instruction under 1,000 characters.');

  const existing = await findOwnedDocument(req, true);
  const section = getSection(existing.content, heading);
  if (!section) throw notFound(`Couldn't find the "${heading}" section in this document.`);

  await consumeGeneration(req.userId);
  let revised;
  try {
    revised = await reviseSection({
      files: existing.project.files,
      document: existing.content,
      section,
      instruction,
    });
  } catch (error) {
    await refundGeneration(req.userId);
    throw toHttpError(error);
  }

  // Make sure the section keeps its heading so it can be found and revised again.
  if (!/^##\s/.test(revised)) revised = `## ${heading}\n\n${revised}`;
  const content = replaceSection(existing.content, heading, revised);
  const document = await prisma.document.update({ where: { id: existing.id }, data: { content } });
  res.json({ document });
});

export default router;
