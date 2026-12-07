export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (msg) => new HttpError(400, msg);
export const unauthorized = (msg = 'Please log in to continue.') => new HttpError(401, msg);
export const notFound = (msg = 'Not found.') => new HttpError(404, msg);
export const tooMany = (msg) => new HttpError(429, msg);
