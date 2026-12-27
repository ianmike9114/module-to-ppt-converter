const test = require('node:test');
const assert = require('node:assert');
const { DRAFT_KEY, defaultDetails, saveDraft, loadDraft, clearDraft } = require('../lib/client/draft.js');
const { toForm } = require('../lib/client/lesson.js');
const { sampleModule } = require('./fixtures/clientModule.js');

function memory() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('saves and restores what was typed and edited', () => {
  const store = memory();
  const lesson = sampleModule();
  const state = {
    details: { ...defaultDetails(), subject: 'Science', paste: 'my module' },
    lesson, form: toForm(lesson), truncated: true, edited: true, screen: 'review',
  };
  state.form.days[0].title = 'half typed ';
  saveDraft(store, state);
  assert.deepStrictEqual(loadDraft(store), state);
});

test('nothing typed means nothing stored', () => {
  const store = memory();
  store.setItem(DRAFT_KEY, 'old');
  saveDraft(store, { details: defaultDetails(), lesson: null, form: null, truncated: false, edited: false, screen: 'details' });
  assert.strictEqual(store.getItem(DRAFT_KEY), null);
});

test('clearDraft removes the draft', () => {
  const store = memory();
  saveDraft(store, { details: { ...defaultDetails(), topic: 'x' }, lesson: null, form: null });
  assert.notStrictEqual(store.getItem(DRAFT_KEY), null);
  clearDraft(store);
  assert.strictEqual(loadDraft(store), null);
});

test('a broken or foreign draft is ignored, and blocked storage does not throw', () => {
  const store = memory();
  for (const bad of ['{', 'null', '{"v":99}', '{"v":1,"details":null}']) {
    store.setItem(DRAFT_KEY, bad);
    assert.strictEqual(loadDraft(store), null);
  }
  const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('no'); } };
  assert.strictEqual(loadDraft(blocked), null);
  saveDraft(blocked, { details: { ...defaultDetails(), topic: 'x' } });
  clearDraft(blocked);
  assert.strictEqual(loadDraft(undefined), null);
});

test('a draft review screen without a lesson falls back to details', () => {
  const store = memory();
  store.setItem(DRAFT_KEY, JSON.stringify({ v: 1, details: { topic: 'x' }, screen: 'review' }));
  const draft = loadDraft(store);
  assert.strictEqual(draft.screen, 'details');
  assert.strictEqual(draft.details.totalDays, '5');
});
