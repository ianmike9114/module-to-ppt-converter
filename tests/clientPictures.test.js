const test = require('node:test');
const assert = require('node:assert');
const { makePictures, fitSize } = require('../lib/client/pictures.js');
const { AuthError, RequestError } = require('../lib/client/http.js');

const days = [1, 2, 3].map((n) => ({ day: n, imagePrompt: `p${n}` }));
const ok = async (d) => ({ images: [{ base64: `img${d.day}`, mimeType: 'image/png' }], errors: [] });
const same = async (image) => image;

test('asks for one picture at a time and keeps the day order', async () => {
  let active = 0;
  const asked = [];
  const result = await makePictures({
    days,
    resize: same,
    request: async (d) => {
      active += 1;
      assert.strictEqual(active, 1);
      asked.push(d);
      await null;
      active -= 1;
      return ok(d);
    },
  });
  assert.deepStrictEqual(asked, days);
  assert.deepStrictEqual(result.images.map((i) => i.base64), ['img1', 'img2', 'img3']);
  assert.deepStrictEqual(result.missing, []);
  assert.strictEqual(result.stopReason, null);
});

for (const reason of ['quota', 'disabled']) {
  test(`stops after ${reason} and names the days without pictures`, async () => {
    let calls = 0;
    const result = await makePictures({
      days,
      resize: same,
      request: async (d) => {
        calls += 1;
        return d.day === 1 ? ok(d) : { images: [null], errors: [{ day: d.day, reason }] };
      },
    });
    assert.strictEqual(calls, 2);
    assert.deepStrictEqual(result.missing, [2, 3]);
    assert.strictEqual(result.stopReason, reason);
    assert.strictEqual(result.images.length, 3);
  });
}

test('one failed picture, a server error or a bad resize never stops the rest', async () => {
  const result = await makePictures({
    days,
    request: async (d) => {
      if (d.day === 1) throw new RequestError('boom', 500);
      return ok(d);
    },
    resize: async (image) => {
      if (image.base64 === 'img2') throw new Error('bad image');
      return image;
    },
  });
  assert.deepStrictEqual(result.missing, [1, 2]);
  assert.strictEqual(result.images[2].base64, 'img3');
  assert.strictEqual(result.stopReason, null);
});

test('a rate limit stops the loop like a quota', async () => {
  const result = await makePictures({ days, resize: same, request: async () => { throw new RequestError('slow down', 429); } });
  assert.strictEqual(result.stopReason, 'quota');
  assert.deepStrictEqual(result.missing, [1, 2, 3]);
});

test('expired sign-in and cancel are passed on', async () => {
  await assert.rejects(makePictures({ days, resize: same, request: async () => { throw new AuthError(); } }), { name: 'AuthError' });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(makePictures({ days, resize: same, request: ok, signal: controller.signal }), { name: 'AbortError' });
});

test('pictures already made are not asked for again', async () => {
  const cache = new Map();
  let calls = 0;
  const request = async (d) => { calls += 1; return ok(d); };
  await makePictures({ days, request, resize: same, cache });
  const again = await makePictures({ days, request, resize: same, cache });
  assert.strictEqual(calls, 3);
  assert.strictEqual(again.images[2].base64, 'img3');
});

test('fitSize shrinks to 1024 keeping proportions, never enlarges', () => {
  assert.deepStrictEqual(fitSize(2048, 1024), { width: 1024, height: 512 });
  assert.deepStrictEqual(fitSize(1000, 4000), { width: 256, height: 1024 });
  assert.deepStrictEqual(fitSize(800, 600), { width: 800, height: 600 });
});
