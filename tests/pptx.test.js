const test = require('node:test');
const assert = require('node:assert');
const JSZip = require('jszip');
const { buildLessonPptx } = require('../lib/pptxTemplate');
const { sample, png } = require('./pptx-sample');
const { clean, lineCount, paginate, pageHeight } = require('../lib/pptx/text');
const { imageSize } = require('../lib/pptx/images');
const { fileName, parseBuildRequest } = require('../lib/pptx/request');
const logos = require('../lib/logos');

const THEMES = ['araw', 'pisara', 'dagat'];
const unescape = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const squash = (s) => String(s).replace(/\s+/g, '');
const textOf = (xml) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unescape(m[1])).join(' ');

async function open(data, opts) {
  const zip = await JSZip.loadAsync(await buildLessonPptx(data, opts));
  const count = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length;
  const slides = [];
  for (let n = 1; n <= count; n += 1) {
    const xml = await zip.file(`ppt/slides/slide${n}.xml`).async('string');
    const rels = await zip.file(`ppt/slides/_rels/slide${n}.xml.rels`).async('string');
    const note = rels.match(/notesSlide(\d+)\.xml/);
    const noteXml = note ? await zip.file(`ppt/notesSlides/notesSlide${note[1]}.xml`).async('string') : '';
    const shapes = [...xml.matchAll(/<p:sp>[\s\S]*?<\/p:sp>/g)].map((m) => ({
      name: (m[0].match(/<p:cNvPr id="\d+" name="([^"]*)"/) || [])[1] || '',
      xml: m[0],
      text: textOf(m[0]),
    }));
    slides.push({ xml, shapes, text: textOf(xml), notes: textOf(noteXml.replace(/<a:fld[\s\S]*?<\/a:fld>/g, '')) });
  }
  return { zip, slides };
}

const bodyText = (slides) => squash(slides.flatMap((s) => s.shapes.filter((p) => /^(Body|References)/.test(p.name)).map((p) => p.text)).join(''));
const isQuiz = (s) => s.shapes.some((p) => p.name.startsWith('Quiz'));

function checkSizes(slides) {
  for (const [i, slide] of slides.entries()) {
    for (const shape of slide.shapes) {
      const min = shape.name.startsWith('Title') ? 3200 : shape.name.startsWith('References') ? 1800 : 2400;
      for (const m of shape.xml.matchAll(/ sz="(\d+)"/g)) assert.ok(Number(m[1]) >= min, `slide ${i + 1} ${shape.name}: ${m[1]}`);
    }
    assert.doesNotMatch(slide.xml, /normAutofit|spAutoFit/);
  }
}

for (const theme of THEMES) {
  test(`${theme}: order, sizes, notes and no lost text`, async () => {
    const data = sample();
    const { slides } = await open(data, { theme });
    checkSizes(slides);
    for (const [i, s] of slides.entries()) assert.ok(s.notes.trim().length > 10, `slide ${i + 1} has no notes`);
    assert.match(slides[0].text, /Earthquakes and Faults/);
    assert.match(slides[0].text, /Grade 8/);
    assert.doesNotMatch(slides[0].text, /Grade Grade/);
    assert.match(slides[1].text, /This week/);
    assert.strictEqual(slides.filter(isQuiz).length, 15);
    const all = slides.map((s) => s.text).join(' ');
    assert.ok(all.indexOf('Answer key') > all.lastIndexOf('1 of 3'));
    assert.ok(all.indexOf('References') > all.indexOf('Answer key'));
    assert.doesNotMatch(all, /Day 1: Day 1/);
    const body = bodyText(slides) + squash(all);
    for (const day of data.days) {
      const wanted = [...day.objectives, ...day.content.sections.flatMap((s) => s.paragraphs), day.activity.instructions, ...day.activity.tasks,
        ...day.checkForUnderstanding.items.flatMap((q) => [q.question, ...q.choices])];
      for (const t of wanted) assert.ok(body.includes(squash(t)), `lost: ${t}`);
    }
  });

  test(`${theme}: quiz slides do not change with the answer; notes and key give it`, async () => {
    const a = sample();
    const b = sample();
    b.days.forEach((d) => d.checkForUnderstanding.items.forEach((q) => { q.correctIndex = 3; }));
    a.days.forEach((d) => d.checkForUnderstanding.items.forEach((q) => { q.correctIndex = 1; }));
    const one = await open(a, { theme });
    const two = await open(b, { theme });
    const quizA = one.slides.filter(isQuiz);
    const quizB = two.slides.filter(isQuiz);
    assert.deepStrictEqual(quizA.map((s) => s.xml), quizB.map((s) => s.xml));
    assert.match(quizA[0].notes, /Answer: B\. /);
    assert.match(quizB[0].notes, /Answer: D\. /);
    assert.match(one.slides.map((s) => s.text).join(' '), /1\. B\. /);
  });

  test(`${theme}: very long text continues and nothing is dropped`, async () => {
    const data = sample({ days: 1, long: true });
    const { slides } = await open(data, { theme });
    checkSizes(slides);
    const all = slides.map((s) => s.text).join(' ');
    assert.match(all, /\(continued\)/);
    const choiceSlide = slides.find((s) => s.text.includes('stay and watch the sea'));
    assert.ok(choiceSlide.text.includes('go back inside the house'), 'the four choices are split over two slides');
    const body = bodyText(slides) + squash(all);
    const day = data.days[0];
    const q = day.checkForUnderstanding.items[0];
    const wanted = [data.meta.topic, data.meta.competency, day.title.replace(/^Day 1 - /, ''), day.content.sections[0].heading,
      ...day.content.sections[0].paragraphs, ...day.objectives, ...day.activity.tasks, q.question, ...q.choices,
      ...data.references.books];
    for (const t of wanted) assert.ok(body.includes(squash(t)), `lost: ${t.slice(0, 60)}`);
    for (const s of slides) assert.ok(s.notes.trim().length > 10);
  });
}

test('header puts three logos on the cover, and can be turned off', async () => {
  const on = await open(sample({ days: 1 }), { theme: 'araw' });
  assert.strictEqual((on.slides[0].xml.match(/<p:pic>/g) || []).length, 3);
  assert.match(on.slides[0].text, /Anonang National High School.*Anonang, San Fabian, Pangasinan/);
  const off = await open(sample({ days: 1 }), { theme: 'araw', schoolHeader: false });
  assert.doesNotMatch(off.slides[0].xml, /<p:pic>/);
  assert.doesNotMatch(off.slides[0].text, /National High School/);
});

test('logos are the unaltered official files', () => {
  for (const k of ['deped', 'sdo', 'anhs']) {
    const { width, height } = imageSize(Buffer.from(logos[k], 'base64'));
    assert.strictEqual(width, height);
  }
});

test('a picture keeps its proportions and a bad picture is ignored', async () => {
  const data = sample({ days: 2 });
  const images = [{ mimeType: 'image/png', base64: png(400, 200) }, { mimeType: 'image/png', base64: 'not-a-picture' }];
  const { slides } = await open(data, { theme: 'pisara', schoolHeader: false, images });
  const pics = slides.flatMap((s) => [...s.xml.matchAll(/<p:pic>[\s\S]*?<a:ext cx="(\d+)" cy="(\d+)"/g)]);
  assert.strictEqual(pics.length, 1);
  assert.ok(Math.abs(pics[0][1] / pics[0][2] - 2) < 0.01);
});

test('characters XML cannot hold are removed; ñ and curly quotes stay', async () => {
  const data = sample({ days: 1 });
  data.meta.topic = 'Piña\u0000 at “Wika”\u000B <&>\uD800';
  data.days[0].teacherNotes = 'Sabihin ang “kumusta”\u0001 sa klase ngayon.';
  const { slides, zip } = await open(data, { theme: 'dagat' });
  assert.match(slides[0].text, /Piña at “Wika” <&>/);
  for (const name of Object.keys(zip.files).filter((f) => f.endsWith('.xml'))) {
    assert.doesNotMatch(await zip.file(name).async('string'), /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/, name);
  }
  assert.strictEqual(clean('a\u0002b\uFFFF 😀\uDC00'), 'ab 😀');
});

test('line estimates are wider for Georgia and Trebuchet, and long words wrap', () => {
  const text = 'The quick brown fox jumps over the lazy dog '.repeat(6);
  const calibri = lineCount(text, { font: 'Calibri', size: 26, width: 8 });
  assert.ok(lineCount(text, { font: 'Georgia', size: 26, width: 8 }) > calibri);
  assert.ok(lineCount(text, { font: 'Trebuchet MS', size: 26, width: 8 }) >= calibri);
  assert.ok(lineCount('x'.repeat(300), { font: 'Calibri', size: 26, width: 4 }) >= 12);
});

test('paginate keeps every page inside the box and keeps every character', () => {
  const box = { font: 'Georgia', width: 6, height: 3 };
  const blocks = [{ text: 'Heading', size: 26, bold: true, keep: true }, { text: 'One sentence here. '.repeat(60).trim(), size: 26 },
    { text: 'y'.repeat(900), size: 26 }];
  const pages = paginate(blocks, box);
  assert.ok(pages.length > 2);
  for (const page of pages) assert.ok(pageHeight(page, box) <= box.height);
  assert.strictEqual(squash(pages.flat().map((b) => b.text).join('')), squash(blocks.map((b) => b.text).join('')));
});

test('file name is never empty', () => {
  assert.strictEqual(fileName('Ang Piña at Niño'), 'ang-pina-at-nino.pptx');
  assert.strictEqual(fileName('地震'), 'lesson-deck.pptx');
  assert.strictEqual(fileName(undefined), 'lesson-deck.pptx');
  assert.ok(fileName('a'.repeat(500)).length <= 70);
});

test('build request: theme, images, lesson errors and defaults', () => {
  const moduleData = sample({ days: 1 });
  const ok = () => [];
  assert.match(parseBuildRequest({ moduleData, theme: 'neon' }, ok).error, /theme/i);
  assert.match(parseBuildRequest({}, ok).error, /lesson/i);
  assert.match(parseBuildRequest({ moduleData, images: 'x' }, ok).error, /picture/i);
  assert.match(parseBuildRequest({ moduleData: sample({ days: 6 }) }, ok).error, /5 days/);
  assert.match(parseBuildRequest({ moduleData }, () => ['Day 1 needs a title.']).error, /Day 1 needs a title/);
  const { options } = parseBuildRequest({ moduleData }, ok);
  assert.deepStrictEqual(options, { theme: 'araw', images: [], schoolHeader: true });
  assert.strictEqual(parseBuildRequest({ moduleData, schoolHeader: false }, ok).options.schoolHeader, false);
});

test('build request: a lesson too long to lay out in time is refused in plain words', () => {
  const moduleData = sample({ days: 5 });
  assert.ok(parseBuildRequest({ moduleData }, () => []).options);
  moduleData.days[0].content.sections[0].paragraphs = ['z'.repeat(70000)];
  assert.match(parseBuildRequest({ moduleData }, () => []).error, /too long/i);
});

test('lines with a span stay together on one page', () => {
  const box = { font: 'Calibri', width: 8, height: 3.6 };
  const group = (name, count) => [{ text: name, size: 24, keep: true, span: count },
    ...Array.from({ length: count }, (_, i) => ({ text: `line ${i}`, size: 24 }))];
  const pages = paginate([...group('Day 1', 1), ...group('Day 2', 5)], box);
  assert.deepStrictEqual(pages.map((p) => p[0].text), ['Day 1', 'Day 2']);
});

test('a heading is never left alone at the bottom of a page', () => {
  const box = { font: 'Calibri', width: 8, height: 3 };
  const line = (text, extra) => ({ text, size: 24, ...extra });
  const tall = 'word '.repeat(35).trim(); // several lines and no sentence end
  const pages = paginate([line('one'), line('two'), line('three'), line('Day by day', { keep: true }), line(tall)], box);
  for (const page of pages) assert.ok(!page.at(-1).keep, `stranded: ${page.at(-1).text}`);
});

test('the competency is printed once even when the AI repeats it as a goal', async () => {
  const data = sample();
  data.meta.competency = 'Explain how faults generate earthquakes.';
  data.expectations = ['explain how faults generate  earthquakes', 'Tell the focus from the epicenter.'];
  const { slides } = await open(data, { theme: 'araw' });
  const week = squash(slides.filter((s) => s.text.includes('This week')).map((s) => s.text).join('')).toLowerCase();
  assert.strictEqual(week.split('explainhowfaultsgenerateearthquakes').length - 1, 1);
  assert.match(week, /tellthefocus/);
});

test('the teacher script is on the day opener only, not repeated on every lesson slide', async () => {
  const data = sample();
  data.days[0].teacherNotes = 'UNIQUE SCRIPT for day one.';
  const { slides } = await open(data, { theme: 'araw' });
  assert.strictEqual(slides.filter((s) => s.notes.includes('UNIQUE SCRIPT')).length, 1);
  assert.ok(slides.every((s) => s.notes.trim()));
});
