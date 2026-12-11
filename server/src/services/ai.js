// Every AI call in the app goes through this file. It tries each configured
// provider in turn (Claude, then the free OpenAI-compatible ones; see providers.js)
// and moves to the next when one fails, times out or runs out of quota.
import Anthropic from '@anthropic-ai/sdk';
import { HttpError } from '../lib/errors.js';
import { SYSTEM_PROMPT, docTaskPrompt, renderFiles, revisePrompt } from './prompts.js';
import { providerChain } from './providers.js';
import * as openaiCompat from './openaiCompat.js';

const TRUNCATED_NOTE = '\n\n**⚠ TODO: verify** This document was cut off because it reached the length limit.';
// A provider that sends nothing for this long is treated as stuck, and the next one is tried.
const FIRST_TEXT_TIMEOUT_MS = () => Number(process.env.AI_FIRST_TEXT_TIMEOUT_MS) || 45000;

const MODEL = () => process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

let client;
const getClient = () => (client ??= new Anthropic());

/** Turns SDK errors into friendly HTTP errors for the frontend. */
export function toHttpError(error) {
  if (error instanceof HttpError) return error;
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    console.error('Anthropic auth error:', error.message);
    return new HttpError(500, 'The AI service is not configured correctly. Check ANTHROPIC_API_KEY on the server.', { code: 'ai_auth' });
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new HttpError(429, 'The AI service is busy right now. Please try again in a minute.', { code: 'ai_rate_limited' });
  }
  if (error instanceof Anthropic.BadRequestError) {
    console.error('Anthropic bad request:', error.message);
    return new HttpError(400, 'The AI service rejected this request. The code may be too large; try fewer files.', { code: 'ai_bad_request' });
  }
  if (error instanceof Anthropic.APIConnectionError) {
    console.error('Anthropic connection error:', error.message);
    return new HttpError(503, "Couldn't reach the AI service. Please try again.", { code: 'ai_unreachable' });
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`Anthropic API error ${error.status}:`, error.message);
    return new HttpError(503, 'The AI service is temporarily unavailable. Please try again.', { code: 'ai_unavailable' });
  }
  if (error instanceof Anthropic.AnthropicError) {
    console.error('Anthropic client error:', error.message);
    return new HttpError(500, 'The AI service is not configured correctly.', { code: 'ai_auth' });
  }
  console.error(error);
  return new HttpError(500, 'Something went wrong while generating documentation.');
}

// ---- Cool-down: skip a provider for a while after it runs out or breaks ------

const coolUntil = new Map();
function coolDown(provider, error) {
  let seconds;
  if (error.code === 'ai_rate_limited') seconds = Math.min(Math.max(error.retryAfter || 60, 30), 3600);
  else if (['ai_auth', 'ai_model_missing', 'ai_billing'].includes(error.code)) seconds = 15 * 60;
  else if (error.status >= 500) seconds = 30;
  if (seconds) coolUntil.set(provider.id, Date.now() + seconds * 1000);
}
const isCool = (provider) => (coolUntil.get(provider.id) || 0) > Date.now();

/** Providers in order, skipping cooling ones unless every provider is cooling. */
function orderedProviders() {
  const chain = providerChain();
  if (chain.length === 0) {
    throw new HttpError(500, 'The AI service is not configured. Add an AI API key on the server.', { code: 'ai_not_configured' });
  }
  const ready = chain.filter((p) => !isCool(p));
  return ready.length ? ready : chain;
}

/**
 * Runs `attempt(provider, { signal, markText })` on each provider until one succeeds.
 * Once a provider has streamed text to the user it is not abandoned, because the
 * text on screen would no longer match.
 */
async function withFallback(task, attempt, userSignal, { timeoutMs = FIRST_TEXT_TIMEOUT_MS() } = {}) {
  const providers = orderedProviders();
  let lastError;
  let allRateLimited = true;

  for (const provider of providers) {
    const local = new AbortController();
    const abortLocal = () => local.abort();
    userSignal?.addEventListener('abort', abortLocal);
    let sentText = false;
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      local.abort();
    }, timeoutMs);
    const markText = () => {
      if (!sentText) clearTimeout(timer);
      sentText = true;
    };

    try {
      const result = await attempt(provider, { signal: local.signal, markText });
      console.log(`[ai] ${task} served by ${provider.name}`);
      return result;
    } catch (rawError) {
      if (userSignal?.aborted) throw rawError;
      const error = timedOut
        ? new HttpError(503, 'The AI service took too long to respond.', { code: 'ai_timeout' })
        : provider.kind === 'anthropic'
          ? toHttpError(rawError)
          : rawError instanceof HttpError
            ? rawError
            : new HttpError(503, 'The AI service failed unexpectedly.', { code: 'ai_unavailable' });
      if (sentText) throw error;
      console.warn(`[ai] ${task}: ${provider.name} failed (${error.code || error.status}), trying the next provider`);
      coolDown(provider, error);
      if (error.code !== 'ai_rate_limited') allRateLimited = false;
      lastError = error;
    } finally {
      clearTimeout(timer);
      userSignal?.removeEventListener('abort', abortLocal);
    }
  }

  if (allRateLimited && providers.length > 1) {
    throw new HttpError(429, 'All the AI services are busy or out of free quota right now. Please try again in a few minutes.', {
      code: 'ai_rate_limited',
    });
  }
  throw lastError;
}

// ---- Claude ------------------------------------------------------------------

function checkStop(message) {
  if (message.stop_reason === 'refusal') throw new HttpError(422, 'The AI declined to document this code.', { code: 'ai_refused' });
}

const textOf = (message) =>
  message.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();

/** Removes a ```markdown fence if the model wrapped the whole document in one. */
const unwrapFence = (text) => {
  const match = text.match(/^```(?:markdown|md)?\n([\s\S]*)\n```$/);
  return match ? match[1].trim() : text;
};

async function claudeStream({ files, task, onText, signal }) {
  const stream = getClient().messages.stream(
    {
      model: MODEL(),
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            // The code is identical across doc types, so cache it: generating
            // a second doc for the same project then reads it at ~10% of the cost.
            { type: 'text', text: renderFiles(files), cache_control: { type: 'ephemeral' } },
            { type: 'text', text: task },
          ],
        },
      ],
    },
    { signal },
  );
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') onText(event.delta.text);
  }
  const message = await stream.finalMessage();
  checkStop(message);
  return { text: textOf(message), truncated: message.stop_reason === 'max_tokens' };
}

async function claudeComplete({ files, task, signal }) {
  const message = await getClient().messages.create(
    {
      model: MODEL(),
      max_tokens: 16000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: renderFiles(files), cache_control: { type: 'ephemeral' } },
            { type: 'text', text: task },
          ],
        },
      ],
    },
    { signal },
  );
  checkStop(message);
  return textOf(message);
}

// ---- Public API ----------------------------------------------------------------

/**
 * Streams one document. Calls onText(delta) as text arrives and resolves
 * with the final Markdown.
 */
export async function streamDocument({ project, files, type, onText, signal }) {
  const task = docTaskPrompt(project, type);
  const { text, truncated } = await withFallback(
    `generate ${type}`,
    (provider, { signal: s, markText }) => {
      const emit = (delta) => {
        markText();
        onText(delta);
      };
      return provider.kind === 'anthropic'
        ? claudeStream({ files, task, onText: emit, signal: s })
        : openaiCompat.streamCompletion(provider, { system: SYSTEM_PROMPT, user: `${renderFiles(files)}\n\n${task}`, onText: emit, signal: s });
    },
    signal,
  );
  return unwrapFence(text) + (truncated ? TRUNCATED_NOTE : '');
}

/** Rewrites one "## " section of a document following the user's instruction. */
export async function reviseSection({ files, document, section, instruction }) {
  const task = revisePrompt({ document, section, instruction });
  const text = await withFallback('revise', (provider, { signal }) =>
    provider.kind === 'anthropic'
      ? claudeComplete({ files, task, signal })
      : openaiCompat.complete(provider, { system: SYSTEM_PROMPT, user: `${renderFiles(files)}\n\n${task}`, signal }),
    undefined,
    // Not streamed, so the whole answer has to arrive within the limit.
    { timeoutMs: 120000 },
  );
  return unwrapFence(text);
}
