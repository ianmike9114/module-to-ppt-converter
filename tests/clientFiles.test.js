const test = require('node:test');
const assert = require('node:assert');
const { fileName, dayNames, pictureNotice } = require('../lib/client/files.js');

test('file name from the topic', () => {
  assert.strictEqual(fileName('Earthquakes and Faults'), 'earthquakes-and-faults.pptx');
  assert.strictEqual(fileName('  Ang Pañitikan: Bahagi 1! '), 'ang-panitikan-bahagi-1.pptx');
  assert.strictEqual(fileName('???'), 'lesson-deck.pptx');
  assert.strictEqual(fileName(undefined), 'lesson-deck.pptx');
  assert.ok(fileName('a'.repeat(300)).length <= 85);
});

test('day names read as a sentence', () => {
  assert.strictEqual(dayNames([2]), 'Day 2');
  assert.strictEqual(dayNames([2, 4]), 'Day 2 and Day 4');
  assert.strictEqual(dayNames([1, 2, 4]), 'Day 1, Day 2 and Day 4');
});

test('picture notice names days and reason, or is empty', () => {
  assert.strictEqual(pictureNotice([], null), '');
  assert.match(pictureNotice([2, 4], null), /^Pictures for Day 2 and Day 4 could not be made\./);
  assert.match(pictureNotice([3], 'quota'), /limit/i);
  assert.match(pictureNotice([1], 'disabled'), /turned off/i);
});
