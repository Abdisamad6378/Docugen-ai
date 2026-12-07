const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'docugen_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function headers(json = true) {
  const h = {};
  if (json) h['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function handleError(res) {
  let message = `Request failed (${res.status}).`;
  try {
    const data = await res.json();
    if (data.error) message = data.error;
  } catch {
    /* not JSON */
  }
  if (res.status === 401) {
    tokenStore.clear();
    window.dispatchEvent(new Event('docugen:unauthorized'));
  }
  throw new ApiError(message, res.status);
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: headers(body !== undefined),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (!res.ok) await handleError(res);
  if (res.status === 204) return null;
  return res.json();
}

/**
 * Generates one document, calling onDelta(text) as text streams in.
 * Resolves with the saved document.
 */
export async function streamGenerate(projectId, body, { onDelta, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}/api/projects/${projectId}/generate`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (!res.ok) await handleError(res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let document = null;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary;
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const raw = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      let event = 'message';
      let data = '';
      for (const line of raw.split('\n')) {
        if (line.startsWith('event: ')) event = line.slice(7);
        else if (line.startsWith('data: ')) data += line.slice(6);
      }
      if (!data) continue;
      const payload = JSON.parse(data);

      if (event === 'delta') onDelta?.(payload.text);
      else if (event === 'done') document = payload.document;
      else if (event === 'error') throw new ApiError(payload.message, payload.status);
    }
  }

  if (!document) throw new ApiError('Generation stopped unexpectedly. Please try again.', 0);
  return document;
}
