const test = require('node:test');
const assert = require('node:assert');
const { BodyError, readBody, readJson } = require('../lib/body');

function post(body, headers = {}) {
  return new Request('http://x.test/', { method: 'POST', body, headers, duplex: 'half' });
}

test('returns a body within the limit', async () => {
  assert.strictEqual((await readBody(post('hello'), 5)).toString(), 'hello');
});

test('rejects by Content-Length without reading', async () => {
  await assert.rejects(readBody(post('x', { 'content-length': '99' }), 5), (e) => e instanceof BodyError && e.status === 413);
});

test('rejects an oversized stream that declares no length', async () => {
  const stream = new ReadableStream({
    start(c) { c.enqueue(new Uint8Array(4)); c.enqueue(new Uint8Array(4)); c.close(); },
  });
  await assert.rejects(readBody(post(stream), 5), (e) => e.status === 413);
});

test('readJson gives 400 for bad JSON and non-objects', async () => {
  await assert.rejects(readJson(post('{nope'), 100), (e) => e.status === 400);
  await assert.rejects(readJson(post('[1]'), 100), (e) => e.status === 400);
  assert.deepStrictEqual(await readJson(post('{"a":1}'), 100), { a: 1 });
});
