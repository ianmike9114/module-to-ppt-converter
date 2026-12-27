const test = require('node:test');
const assert = require('node:assert');
const { checkPassword, createSessionToken, isPasswordConfigured, isValidSessionToken, SESSION_MAX_AGE_SECONDS } = require('../lib/access');

const PASSWORD = 'correct horse battery';

test('short or missing passwords count as not configured', () => {
  assert.strictEqual(isPasswordConfigured(undefined), false);
  assert.strictEqual(isPasswordConfigured('short'), false);
  assert.strictEqual(isPasswordConfigured('a'.repeat(7)), false);
  assert.strictEqual(isPasswordConfigured('a'.repeat(8)), true);
  assert.strictEqual(isPasswordConfigured(PASSWORD), true);
});

test('checkPassword accepts only the exact password and fails closed', () => {
  assert.strictEqual(checkPassword(PASSWORD, PASSWORD), true);
  assert.strictEqual(checkPassword('wrong', PASSWORD), false);
  assert.strictEqual(checkPassword({ a: 1 }, PASSWORD), false);
  assert.strictEqual(checkPassword('', ''), false);
  assert.strictEqual(checkPassword(undefined, undefined), false);
});

test('session token is valid until it expires', () => {
  const now = 1000000;
  const token = createSessionToken(PASSWORD, now);
  assert.strictEqual(isValidSessionToken(token, PASSWORD, now + 1), true);
  assert.strictEqual(isValidSessionToken(token, PASSWORD, now + SESSION_MAX_AGE_SECONDS * 1000), false);
});

test('session token is rejected when tampered, malformed, or the password changed', () => {
  const token = createSessionToken(PASSWORD);
  const [expiresAt, signature] = token.split('.');
  assert.strictEqual(isValidSessionToken(`${Number(expiresAt) + 1000}.${signature}`, PASSWORD), false);
  assert.strictEqual(isValidSessionToken(`${expiresAt}.AAAA`, PASSWORD), false);
  assert.strictEqual(isValidSessionToken(`${token}.x`, PASSWORD), false);
  assert.strictEqual(isValidSessionToken('', PASSWORD), false);
  assert.strictEqual(isValidSessionToken(undefined, PASSWORD), false);
  assert.strictEqual(isValidSessionToken(token, 'a different password'), false);
  assert.strictEqual(isValidSessionToken(token, undefined), false);
});
