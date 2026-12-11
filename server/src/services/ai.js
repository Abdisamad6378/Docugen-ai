// Every Claude API call in the app goes through this file, so swapping the
// model (CLAUDE_MODEL) only means changing this one place.
import Anthropic from '@anthropic-ai/sdk';
import { HttpError } from '../lib/errors.js';
import { SYSTEM_PROMPT, docTaskPrompt, renderFiles, revisePrompt } from './prompts.js';

const MODEL = () => process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

// Low effort keeps thinking short. Timed against Haiku 5.5's default (medium) on a README:
// first words in ~1 s instead of ~7 s, finished in ~9.5 s instead of ~20 s, same sections covered.
const OUTPUT_CONFIG = { effort: 'low' };

let client;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new HttpError(500, 'The AI service is not configured. Set ANTHROPIC_API_KEY on the server.', { code: 'ai_not_configured' });
  }
  return (client ??= new Anthropic());
}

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
    return new HttpError(500, 'The AI service is not configured correctly. Check ANTHROPIC_API_KEY on the server.', { code: 'ai_auth' });
  }
  console.error(error);
  return new HttpError(500, 'Something went wrong while generating documentation.');
}

function checkStop(message) {
  if (message.stop_reason === 'refusal') {
    throw new HttpError(422, 'The AI declined to document this code.', { code: 'ai_refused' });
  }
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

// The code is identical across doc types, so cache it: generating a second doc
// for the same project then reads it at ~10% of the cost.
const userContent = (files, task) => [
  { type: 'text', text: renderFiles(files), cache_control: { type: 'ephemeral' } },
  { type: 'text', text: task },
];

/**
 * Streams one document. Calls onText(delta) as text arrives and resolves
 * with the final Markdown.
 */
export async function streamDocument({ project, files, type, onText, signal }) {
  const stream = getClient().messages.stream(
    {
      model: MODEL(),
      max_tokens: 16000,
      output_config: OUTPUT_CONFIG,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent(files, docTaskPrompt(project, type)) }],
    },
    { signal },
  );

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      onText(event.delta.text);
    }
  }

  const message = await stream.finalMessage();
  checkStop(message);
  let markdown = unwrapFence(textOf(message));
  if (message.stop_reason === 'max_tokens') {
    markdown += '\n\n**⚠ TODO: verify** This document was cut off because it reached the length limit.';
  }
  return markdown;
}

/** Rewrites one "## " section of a document following the user's instruction. */
export async function reviseSection({ files, document, section, instruction }) {
  const message = await getClient().messages.create({
    model: MODEL(),
    max_tokens: 16000,
    output_config: OUTPUT_CONFIG,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent(files, revisePrompt({ document, section, instruction })) }],
  });
  checkStop(message);
  return unwrapFence(textOf(message));
}
