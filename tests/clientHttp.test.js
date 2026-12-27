const test = require('node:test');
const assert = require('node:assert');
const { errorText, send, readJson, createGuard } = require('../lib/client/http.js');

const reply = (status, body) => new Response(body, { status });

test('uses the server sentence when the answer is JSON', () => {
  assert.strictEqual(errorText(400, '{"error":"Pick a file."}'), 'Pick a file.');
});

test('plain words for answers that are not JSON', () => {
  assert.match(errorText(413, 'Request Entity Too Large FUNCTION_PAYLOAD_TOO_LARGE'), /too big/i);
  assert.match(errorText(504, '<html>timeout</html>'), /took too long/i);
  assert.match(errorText(429, ''), /too many/i);
  assert.match(errorText(503, ''), /busy/i);
  assert.match(errorText(500, '<html>'), /went wrong/i);
  assert.doesNotMatch(errorText(500, '<html>'), /<html>/);
});

test('send: ok passes, 401 is an AuthError, errors keep the status', async () => {
  assert.strictEqual((await send('/x', {}, async () => reply(200, 'ok'))).status, 200);
  await assert.rejects(send('/x', {}, async () => reply(401, '{}')), { name: 'AuthError' });
  await assert.rejects(send('/x', {}, async () => reply(413, 'nope')), { name: 'RequestError', status: 413 });
});

test('send: no connection gets a plain message, cancel stays a cancel', async () => {
  await assert.rejects(send('/x', {}, async () => { throw new TypeError('fetch failed'); }), /connection/i);
  await assert.rejects(send('/x', {}, async () => { throw new DOMException('stop', 'AbortError'); }), { name: 'AbortError' });
});

test('readJson rejects an HTML page sent with 200', async () => {
  assert.deepStrictEqual(await readJson(reply(200, '{"a":1}')), { a: 1 });
  await assert.rejects(readJson(reply(200, '<html>')), { name: 'RequestError' });
});

test('a second click while busy does nothing, and the guard reopens', async () => {
  const run = createGuard();
  let count = 0;
  let release;
  const first = run(() => new Promise((resolve) => { count += 1; release = resolve; }));
  assert.strictEqual(await run(async () => { count += 1; }), false);
  release();
  assert.strictEqual(await first, true);
  await assert.rejects(run(async () => { throw new Error('x'); }));
  assert.strictEqual(await run(async () => { count += 1; }), true);
  assert.strictEqual(count, 2);
});
