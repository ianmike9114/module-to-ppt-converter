const test = require('node:test');
const assert = require('node:assert');
const { validateForSlides, validateDaySplitModule } = require('../lib/schema');
const { makeLesson } = require('./fixtures/lesson');

test('accepts any 1 to 5 day lesson, with or without teacher notes', () => {
  for (let days = 1; days <= 5; days += 1) assert.deepStrictEqual(validateForSlides(makeLesson(days)), []);
  const lesson = makeLesson(2);
  delete lesson.days[0].teacherNotes;
  lesson.days[1].teacherNotes = '';
  delete lesson.days[0].imagePrompt;
  assert.deepStrictEqual(validateForSlides(lesson), []);
});

test('rejects 0 or 6 days and non-objects', () => {
  assert.ok(validateForSlides(makeLesson(0)).length);
  assert.ok(validateForSlides(makeLesson(6)).length);
  for (const bad of [null, undefined, 'x', []]) assert.ok(validateForSlides(bad).length);
});

test('every slide text field must be a non-empty string, reported in plain words', () => {
  const breakers = [
    (l) => { l.days[0].title = '  '; },
    (l) => { l.days[0].objectives = [{}]; },
    (l) => { l.days[0].content.sections[0].heading = 5; },
    (l) => { l.days[0].content.sections[0].paragraphs = ['']; },
    (l) => { l.days[0].activity.instructions = ''; },
    (l) => { l.days[0].activity.tasks = [null]; },
    (l) => { l.days[0].checkForUnderstanding.items[1].question = ''; },
    (l) => { l.days[0].checkForUnderstanding.items[1].choices[2] = ''; },
    (l) => { l.days[0].checkForUnderstanding.items[1].correctIndex = 1.5; },
    (l) => { l.days[0].teacherNotes = ['x']; },
    (l) => { l.expectations = ['']; },
    (l) => { l.references.books = [3]; },
    (l) => { l.meta.topic = ''; },
    (l) => { l.days[0] = null; },
  ];
  for (const breakIt of breakers) {
    const lesson = makeLesson(1);
    breakIt(lesson);
    const errors = validateForSlides(lesson);
    assert.ok(errors.length >= 1, breakIt.toString());
    assert.ok(errors.every((e) => typeof e === 'string' && !/[[\]"]|correctIndex/.test(e)), errors.join());
  }
});

test('AI answers need the exact day count, 3 questions and an image prompt', () => {
  assert.deepStrictEqual(validateDaySplitModule(makeLesson(2), { totalDays: 2 }), []);
  assert.ok(validateDaySplitModule(makeLesson(1), { totalDays: 2 }).length);
  const lesson = makeLesson(1);
  lesson.days[0].checkForUnderstanding.items.pop();
  lesson.days[0].imagePrompt = '';
  assert.strictEqual(validateDaySplitModule(lesson, { totalDays: 1 }).length, 2);
  assert.ok(validateDaySplitModule(null, { totalDays: 1 }).length);
});
