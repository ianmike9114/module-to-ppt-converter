const test = require('node:test');
const assert = require('node:assert');
const { createLimiter, ruleFor } = require('../lib/rateLimit');

test('AI routes get strict limits, other API routes the default, pages none', () => {
  assert.strictEqual(ruleFor('/api/generate-module').limit, 10);
  assert.strictEqual(ruleFor('/api/generate-module/').limit, 10);
  assert.strictEqual(ruleFor('/api/canva/import/job-1').limit, 300);
  assert.strictEqual(ruleFor('/'), null);
});

test('blocks past the limit, then resets after the window', () => {
  const hit = createLimiter();
  const rule = { bucket: 'b', limit: 2, windowMs: 1000 };
  assert.strictEqual(hit('ip', rule, 0).allowed, true);
  assert.strictEqual(hit('ip', rule, 1).allowed, true);
  const blocked = hit('ip', rule, 2);
  assert.strictEqual(blocked.allowed, false);
  assert.strictEqual(blocked.retryAfterSeconds, 1);
  assert.strictEqual(hit('ip', rule, 1000).allowed, true);
});

test('IPs and buckets are counted separately', () => {
  const hit = createLimiter();
  const a = { bucket: 'a', limit: 1, windowMs: 1000 };
  const b = { bucket: 'b', limit: 1, windowMs: 1000 };
  assert.strictEqual(hit('one', a, 0).allowed, true);
  assert.strictEqual(hit('one', a, 0).allowed, false);
  assert.strictEqual(hit('two', a, 0).allowed, true);
  assert.strictEqual(hit('one', b, 0).allowed, true);
});

test('pictures are asked for one at a time, so they get a higher limit', () => {
  assert.strictEqual(ruleFor('/api/generate-images').limit, 50);
});

test('a whole faculty can sign in from one school connection', () => {
  assert.ok(ruleFor('/api/login').limit >= 30);
});
