// Client for OpenAI-compatible chat APIs (Gemini, Groq, Cerebras, Mistral, OpenRouter).
// Every function takes one provider entry from providers.js.
import { HttpError } from '../lib/errors.js';

const maxTokens = () => Number(process.env.AI_MAX_TOKENS) || 16000;

async function failure(provider, res) {
  let detail = '';
  try {
    detail = (await res.text()).slice(0, 300);
  } catch {
    /* ignore */
  }
  console.error(`[ai] ${provider.name} returned ${res.status}:`, detail);
  const retryAfter = Number(res.headers.get('retry-after')) || undefined;
  if (res.status === 401 || res.status === 403) return new HttpError(500, 'The AI service is not configured correctly.', { code: 'ai_auth' });
  // 402: the account needs a plan or credits (Mistral's free tier must be switched on first).
  if (res.status === 402) return new HttpError(503, 'The AI account needs a plan or credits.', { code: 'ai_billing' });
  if (res.status === 404) return new HttpError(503, 'That AI model is not available.', { code: 'ai_model_missing' });
  if (res.status === 429) return new HttpError(429, 'The free AI service is busy or its limit was reached. Wait a minute and try again.', { code: 'ai_rate_limited', retryAfter });
  if (res.status === 400 || res.status === 413) {
    return new HttpError(400, 'The AI service rejected this request. The code may be too large; try fewer files.', { code: 'ai_bad_request' });
  }
  return new HttpError(503, 'The AI service is temporarily unavailable. Please try again.', { code: 'ai_unavailable' });
}

function request(provider, { system, user, stream, signal }) {
  return fetch(`${provider.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${provider.apiKey}`,
      // OpenRouter asks apps to identify themselves; other providers ignore these.
      'HTTP-Referer': process.env.CLIENT_URL?.split(',')[0] || 'https://docugen.app',
      'X-Title': 'DocuGen',
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: maxTokens(),
      stream,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal,
  }).catch((error) => {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error;
    console.error(`[ai] ${provider.name} connection error:`, error.message);
    throw new HttpError(503, "Couldn't reach the AI service. Please try again.", { code: 'ai_unreachable' });
  });
}

/** Streams a completion, calling onText(delta). Resolves with { text, truncated }. */
export async function streamCompletion(provider, { system, user, onText, signal }) {
  const res = await request(provider, { system, user, stream: true, signal });
  if (!res.ok) throw await failure(provider, res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let finish = null;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline;
    while ((newline = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      let chunk;
      try {
        chunk = JSON.parse(data);
      } catch {
        continue;
      }
      if (chunk.error) {
        console.error(`[ai] ${provider.name} stream error:`, chunk.error);
        const code = Number(chunk.error.code);
        throw new HttpError(code === 429 ? 429 : 503, 'The AI service stopped unexpectedly. Please try again.', {
          code: code === 429 ? 'ai_rate_limited' : 'ai_stream_error',
        });
      }
      const choice = chunk.choices?.[0];
      const delta = choice?.delta?.content;
      if (delta) {
        text += delta;
        onText?.(delta);
      }
      if (choice?.finish_reason) finish = choice.finish_reason;
    }
  }
  if (!text.trim()) throw new HttpError(503, 'The AI service returned an empty answer.', { code: 'ai_empty' });
  return { text: text.trim(), truncated: finish === 'length' };
}

/** One non-streamed completion. Resolves with the text. */
export async function complete(provider, { system, user, signal }) {
  const res = await request(provider, { system, user, stream: false, signal });
  if (!res.ok) throw await failure(provider, res);
  const data = await res.json();
  const text = String(data.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new HttpError(503, 'The AI service returned an empty answer.', { code: 'ai_empty' });
  return text;
}
