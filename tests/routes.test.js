const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { registerHooks } = require('node:module');
const { pathToFileURL } = require('node:url');

// Resolve the "@/..." alias the way Next does, so route files load as they are.
const root = path.join(__dirname, '..');
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (!specifier.startsWith('@/')) return nextResolve(specifier, context);
    return { url: pathToFileURL(path.join(root, `${specifier.slice(2)}.js`)).href, shortCircuit: true };
  },
});
const load = (name) => import(pathToFileURL(path.join(root, 'app', 'api', name, 'route.js')).href);
const post = (body) => new Request('http://test/api', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});
const lessonBody = { subject: 'Science', gradeLevel: 'Grade 8', topic: 'Cells', totalDays: 3, hoursPerDay: 1 };

test.beforeEach((t) => {
  t.mock.method(console, 'error', () => {});
  delete process.env.GROQ_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_IMAGE_MODEL;
});

test('options reports whether pictures are available and the module limit', async () => {
  const { GET } = await load('options');
  assert.deepStrictEqual(await (await GET()).json(), { images: false, maxModuleChars: 6000 });
  process.env.GEMINI_API_KEY = 'k';
  process.env.GEMINI_IMAGE_MODEL = 'm';
  assert.strictEqual((await (await GET()).json()).images, true);
});

test('generate-module rejects bad day counts, competency and field types', async () => {
  const { POST } = await load('generate-module');
  for (const bad of [{ totalDays: 0 }, { totalDays: 6 }, { totalDays: 2.5 }, { totalDays: 'two' }, { competency: 5 }, { competency: 'x'.repeat(501) }, { topic: '   ' }]) {
    const response = await POST(post({ ...lessonBody, ...bad }));
    assert.strictEqual(response.status, 400, JSON.stringify(bad));
  }
});

test('generate-module says plainly when the server key is missing', async () => {
  const { POST } = await load('generate-module');
  const response = await POST(post({ ...lessonBody, totalDays: 1 }));
  assert.strictEqual(response.status, 503);
  assert.match((await response.json()).error, /not set up/i);
});

test('generate-module returns data, meta and truncated', async (t) => {
  const { POST } = await load('generate-module');
  const { makeLesson } = require('./fixtures/lesson');
  process.env.GROQ_API_KEY = 'test-key';
  t.mock.method(globalThis, 'fetch', async () => Response.json({ choices: [{ message: { content: JSON.stringify(makeLesson(1)) } }] }));
  const response = await POST(post({ ...lessonBody, totalDays: 1, competency: ' Describes cells ', existingContent: 'a'.repeat(7000) }));
  assert.strictEqual(response.status, 200);
  const body = await response.json();
  assert.strictEqual(body.truncated, true);
  assert.strictEqual(body.fallback, false);
  assert.deepStrictEqual(body.data.meta, { subject: 'Science', gradeLevel: 'Grade 8', topic: 'Cells', competency: 'Describes cells', totalDays: 1, hoursPerDay: 1 });
});

test('generate-images returns quota reasons for a mocked quota error', async (t) => {
  const { POST } = await load('generate-images');
  process.env.GEMINI_API_KEY = 'k';
  process.env.GEMINI_IMAGE_MODEL = 'm';
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 429 }));
  const response = await POST(post({ days: [{ day: 4, imagePrompt: 'a cell' }] }));
  assert.deepStrictEqual(await response.json(), { images: [null], errors: [{ day: 4, reason: 'quota' }] });
  assert.strictEqual((await POST(post({ days: [] }))).status, 400);
});

test('parse-module turns bad input into plain messages', async () => {
  const { POST } = await load('parse-module');
  for (const bad of ['null', '{"text": {}}', 'nope']) {
    const response = await POST(post(bad));
    assert.strictEqual(response.status, 400, bad);
  }
  const broken = await POST(new Request('http://test/api', { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=x' }, body: 'garbage' }));
  assert.strictEqual(broken.status, 400);
  assert.match((await broken.json()).error, /upload/i);
});
