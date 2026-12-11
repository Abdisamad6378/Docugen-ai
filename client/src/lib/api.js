const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'docugen_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, { code, field, requestId, retryAfter } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }
}

/** A short headline for an error, in the style of "Something went wrong" banners. */
export function errorTitle(error) {
  const status = error?.status;
  if (status === 0) return navigator.onLine === false ? "You're offline" : "Can't connect";
  if (error?.code === 'account_locked') return 'Account temporarily locked';
  if (status === 401) return 'Signed out';
  if (status === 403) return 'Not allowed';
  if (status === 404) return 'Not found';
  if (status === 409) return 'Already in use';
  if (status === 413) return 'Too large';
  if (status === 429) return 'Slow down';
  if (status >= 500) return 'Something went wrong';
  return "That didn't work";
}

const networkError = () =>
  new ApiError(
    navigator.onLine === false
      ? 'Check your internet connection, then try again.'
      : "We couldn't reach DocuGen. Check your connection and try again.",
    0,
    { code: 'network_error' },
  );

function headers(json = true) {
  const h = {};
  if (json) h['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function handleError(res, { authRequest = false } = {}) {
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* not JSON, e.g. a gateway error page */
  }
  const message =
    data.error ||
    (res.status >= 500 ? 'Something went wrong on our end. Please try again in a moment.' : `The request failed (error ${res.status}).`);
  // A 401 on login means wrong credentials, not an expired session.
  if (res.status === 401 && !authRequest) {
    tokenStore.clear();
    window.dispatchEvent(new Event('docugen:unauthorized'));
  }
  throw new ApiError(message, res.status, {
    code: data.code,
    field: data.field,
    retryAfter: data.retryAfter,
    requestId: data.requestId || res.headers.get('X-Request-Id') || undefined,
  });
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
    throw networkError();
  }
  if (!res.ok) await handleError(res, { authRequest: path.startsWith('/auth/login') || path.startsWith('/auth/signup') });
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
    throw networkError();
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
      else if (event === 'error') throw new ApiError(payload.message, payload.status, { code: payload.code });
    }
  }

  if (!document) throw new ApiError('Generation stopped unexpectedly. Please try again.', 0);
  return document;
}
