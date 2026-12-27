const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { extractModuleText } = require('../lib/extractText');

test('extracts text from a PDF', async () => {
  const buffer = fs.readFileSync(path.join(__dirname, 'fixtures', 'sample.pdf'));
  const text = await extractModuleText('Module_Wk4.PDF', buffer);
  assert.match(text, /Hello Module Text/);
});

test('reads .txt as utf-8', async () => {
  assert.strictEqual(await extractModuleText('notes.txt', Buffer.from('  Aralin 1  ')), 'Aralin 1');
});

test('reads .txt saved by Windows as ANSI or Unicode, keeping the ñ', async () => {
  const ansi = Buffer.from('Niño at Señora', 'latin1');
  assert.strictEqual(await extractModuleText('a.txt', ansi), 'Niño at Señora');
  const unicode = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Niño', 'utf16le')]);
  assert.strictEqual(await extractModuleText('a.txt', unicode), 'Niño');
});

test('rejects unsupported file types instead of sending binary to the AI', async () => {
  await assert.rejects(extractModuleText('slides.pptx', Buffer.from('PK...')), /\.docx, \.pdf, or \.txt/);
});

test('rejects a PDF with no extractable text (scanned images)', async () => {
  await assert.rejects(extractModuleText('scan.pdf', Buffer.from('%PDF-1.4 not really')), /PDF/);
});

test('a damaged Word file gives a plain message', async (t) => {
  t.mock.method(console, 'error', () => {});
  await assert.rejects(extractModuleText('module.docx', Buffer.from('not a zip')), /Could not read this Word file/);
});
