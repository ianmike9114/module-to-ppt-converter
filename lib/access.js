// Shared-password gate for the whole app. The session cookie is stateless
// (expiry + HMAC keyed from APP_PASSWORD), so no database is needed and
// changing the password signs everyone out. Used by proxy.js and /api/login.
const crypto = require('crypto');

const SESSION_COOKIE = 'app_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MIN_PASSWORD_LENGTH = 12;

function isPasswordConfigured(password) {
  return typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH;
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest();
}

function checkPassword(input, password) {
  if (!isPasswordConfigured(password) || typeof input !== 'string') return false;
  return crypto.timingSafeEqual(sha256(input), sha256(password));
}

function sign(expiresAt, password) {
  return crypto.createHmac('sha256', sha256(`session:${password}`)).update(String(expiresAt)).digest('base64url');
}

function createSessionToken(password, now = Date.now()) {
  const expiresAt = now + SESSION_MAX_AGE_SECONDS * 1000;
  return `${expiresAt}.${sign(expiresAt, password)}`;
}

function isValidSessionToken(token, password, now = Date.now()) {
  if (!isPasswordConfigured(password) || typeof token !== 'string') return false;
  const [expiresAt, signature, extra] = token.split('.');
  if (!expiresAt || !signature || extra !== undefined) return false;
  if (!/^\d+$/.test(expiresAt) || Number(expiresAt) <= now) return false;
  const expected = Buffer.from(sign(expiresAt, password));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  MIN_PASSWORD_LENGTH,
  isPasswordConfigured,
  checkPassword,
  createSessionToken,
  isValidSessionToken,
};
