const test = require('node:test');
const assert = require('node:assert');
const { toLines, toForm, fromForm, findProblem, findDetailsProblem } = require('../lib/client/lesson.js');
const { sampleModule } = require('./fixtures/clientModule.js');

test('toLines trims and drops blank lines', () => {
  assert.deepStrictEqual(toLines(' a \r\n\n b\n  '), ['a', 'b']);
  assert.deepStrictEqual(toLines(undefined), []);
});

test('lesson goes to the edit form and back without losing anything', () => {
  const data = sampleModule();
  assert.deepStrictEqual(fromForm(toForm(data), data), data);
});

test('edits reach the lesson, untouched fields stay', () => {
  const data = sampleModule();
  const form = toForm(data);
  form.days[0].title = '  New title ';
  form.days[0].objectives = 'One\nTwo\n';
  form.days[0].questions[0].correctIndex = 3;
  form.days[0].sections[0].paragraphs = 'P1\n\nP2';
  const out = fromForm(form, data);
  assert.strictEqual(out.days[0].title, 'New title');
  assert.deepStrictEqual(out.days[0].objectives, ['One', 'Two']);
  assert.strictEqual(out.days[0].checkForUnderstanding.items[0].correctIndex, 3);
  assert.deepStrictEqual(out.days[0].content.sections[0].paragraphs, ['P1', 'P2']);
  assert.strictEqual(out.days[0].imagePrompt, data.days[0].imagePrompt);
  assert.strictEqual(out.days[0].durationHours, 1);
  assert.strictEqual(data.days[0].title, 'Day 1 title');
});

test('toForm copes with missing optional parts', () => {
  const form = toForm({ days: [{}] });
  assert.strictEqual(form.days[0].teacherNotes, '');
  assert.deepStrictEqual(form.days[0].questions, []);
  assert.strictEqual(form.books, '');
});

test('a complete lesson has no problem; optional fields may be empty', () => {
  const form = toForm(sampleModule());
  form.books = '';
  form.onlineSources = '';
  form.days[0].teacherNotes = '';
  assert.strictEqual(findProblem(form), null);
});

test('the first empty field is named with its day', () => {
  const form = toForm(sampleModule());
  form.days[1].questions[2].choices[1] = '  ';
  form.days[1].tasks = '\n';
  assert.deepStrictEqual(findProblem(form), { id: 'd1-tasks', day: 1, message: 'Day 2: fill in the activity steps.' });
  form.days[1].tasks = 'x';
  assert.deepStrictEqual(findProblem(form), { id: 'd1-q2-c1', day: 1, message: 'Day 2: fill in question 3, choice B.' });
});

test('empty week goals come before the days', () => {
  const form = toForm(sampleModule());
  form.expectations = '';
  form.days[0].title = '';
  assert.strictEqual(findProblem(form).id, 'expectations');
  assert.strictEqual(findProblem(form).day, null);
});

test('details: required fields in order, then the module source', () => {
  const d = { mode: 'topic', subject: '', gradeLevel: '', topic: '', paste: '' };
  assert.strictEqual(findDetailsProblem(d, false).id, 'subject');
  d.subject = 'Science';
  assert.strictEqual(findDetailsProblem(d, false).id, 'grade');
  d.gradeLevel = 'Grade 8';
  assert.strictEqual(findDetailsProblem(d, false).id, 'topic');
  d.topic = 'Faults';
  assert.strictEqual(findDetailsProblem(d, false), null);
  d.mode = 'module';
  assert.strictEqual(findDetailsProblem(d, false).id, 'paste');
  assert.strictEqual(findDetailsProblem(d, true), null);
  d.paste = 'text';
  assert.strictEqual(findDetailsProblem(d, false), null);
});
