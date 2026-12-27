// Server calls that always end in a plain sentence a teacher can act on.

export class RequestError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
  }
}

export class AuthError extends Error {
  constructor() {
    super('Your sign-in expired. Please sign in again.');
    this.name = 'AuthError';
  }
}

const OFFLINE = 'Could not reach the server. Check your connection, then try again.';

// Vercel's own 413 and 504 pages are not JSON.
export function errorText(status, body) {
  try {
    const { error } = JSON.parse(body);
    if (typeof error === 'string' && error) return error;
  } catch {
    // Not JSON.
  }
  if (status === 413) return 'That is too big to send. Try a smaller file or shorter text.';
  if (status === 408 || status === 504) return 'The server took too long. Wait a minute, then try again.';
  if (status === 429) return 'Too many tries in a short time. Wait a few minutes, then try again.';
  if (status === 502 || status === 503) return 'The service is busy. Wait a minute, then try again.';
  return 'Something went wrong on the server. Please try again.';
}

export async function send(url, init, fetchFn = fetch) {
  let res;
  try {
    res = await fetchFn(url, init);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new RequestError(OFFLINE, 0);
  }
  if (res.status === 401) throw new AuthError();
  if (!res.ok) throw new RequestError(errorText(res.status, await res.text().catch(() => '')), res.status);
  return res;
}

export async function readJson(res) {
  let body;
  try {
    body = await res.text();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new RequestError(OFFLINE, 0);
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new RequestError(errorText(res.status, body), res.status);
  }
}

// Lets one task run at a time, so a double click does not send twice.
export function createGuard() {
  let busy = false;
  return async function run(task) {
    if (busy) return false;
    busy = true;
    try {
      await task();
      return true;
    } finally {
      busy = false;
    }
  };
}
