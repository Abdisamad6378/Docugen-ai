/**
 * An error with an HTTP status that is safe to show to the user.
 * `code` is a stable machine-readable id; `field` names the form field at fault.
 */
export class HttpError extends Error {
  constructor(status, message, { code, field, retryAfter } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
    this.retryAfter = retryAfter;
  }
}

export const badRequest = (msg, opts) => new HttpError(400, msg, { code: 'invalid_request', ...opts });
export const unauthorized = (msg = 'Please log in to continue.', opts) => new HttpError(401, msg, { code: 'unauthenticated', ...opts });
export const notFound = (msg = 'Not found.') => new HttpError(404, msg, { code: 'not_found' });
export const tooMany = (msg, opts) => new HttpError(429, msg, { code: 'rate_limited', ...opts });
