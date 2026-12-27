const test = require('node:test');
const assert = require('node:assert');
const { generateImagesForDays, isImageGenerationEnabled } = require('../lib/gemini');

const env = { GEMINI_API_KEY: 'secret-key', GEMINI_IMAGE_MODEL: 'test-image-model' };
const days = [{ day: 1, imagePrompt: 'a cell' }, { day: 2, imagePrompt: 'a leaf' }];
const reply = (status, body) => new Response(JSON.stringify(body), { status });
const picture = () => reply(200, { candidates: [{ content: { parts: [{ text: 'ok' }, { inlineData: { data: 'QUJD', mimeType: 'image/png' } }] } }] });

test.beforeEach((t) => { t.mock.method(console, 'error', () => {}); });

test('images are on only with both the key and the model', () => {
  assert.strictEqual(isImageGenerationEnabled(env), true);
  assert.strictEqual(isImageGenerationEnabled({ GEMINI_API_KEY: 'k' }), false);
  assert.strictEqual(isImageGenerationEnabled({ GEMINI_IMAGE_MODEL: 'm' }), false);
});

test('without the model or key no call is made', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => picture());
  const result = await generateImagesForDays(days, { GEMINI_API_KEY: 'k' });
  assert.strictEqual(fetchMock.mock.callCount(), 0);
  assert.deepStrictEqual(result.images, [null, null]);
  assert.deepStrictEqual(result.errors, [{ day: 1, reason: 'disabled' }, { day: 2, reason: 'disabled' }]);
});

test('calls REST with the key in a header, never in the URL', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => picture());
  const result = await generateImagesForDays([days[0]], env);
  assert.deepStrictEqual(result, { images: [{ base64: 'QUJD', mimeType: 'image/png' }], errors: [] });
  const [url, init] = fetchMock.mock.calls[0].arguments;
  assert.strictEqual(url, 'https://generativelanguage.googleapis.com/v1beta/models/test-image-model:generateContent');
  assert.strictEqual(init.headers['x-goog-api-key'], 'secret-key');
  assert.ok(!url.includes('secret-key') && !init.body.includes('secret-key'));
  assert.ok(init.signal);
});

test('quota gives reason quota and stops calling', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => reply(429, { error: { message: 'quota' } }));
  const result = await generateImagesForDays(days, env);
  assert.strictEqual(fetchMock.mock.callCount(), 1);
  assert.deepStrictEqual(result.images, [null, null]);
  assert.deepStrictEqual(result.errors, [{ day: 1, reason: 'quota' }, { day: 2, reason: 'quota' }]);
});

test('errors, missing pictures and empty prompts give reason failed', async (t) => {
  const replies = [reply(500, {}), reply(200, { candidates: [] })];
  t.mock.method(globalThis, 'fetch', async () => replies.shift());
  const result = await generateImagesForDays([...days, { day: 3, imagePrompt: '  ' }], env);
  assert.deepStrictEqual(result.errors.map((e) => e.reason), ['failed', 'failed', 'failed']);
});

test('a slow provider is cut off per image and overall', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', (url, init) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, 5000);
    init.signal.addEventListener('abort', () => { clearTimeout(timer); reject(init.signal.reason); });
  }));
  const started = Date.now();
  const result = await generateImagesForDays([...days, ...days], env, { timeoutMs: 100, budgetMs: 150 });
  assert.ok(Date.now() - started < 1000);
  assert.ok(fetchMock.mock.callCount() <= 2);
  assert.deepStrictEqual(result.errors.map((e) => e.reason), ['failed', 'failed', 'failed', 'failed']);
});
