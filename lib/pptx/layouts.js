// The two special layouts: cover and one-question quiz slide. Each returns a
// list of drawing ops, with `fits` false when the text is too long for it.
const logos = require('../logos');
const { textHeight } = require('./text');
const { THEMES, rect } = require('./themes');

const text = (name, x, y, w, h, value, size, color, extra = {}) => ({ type: 'text', name, x, y, w, h, value, size, color, ...extra });
const picture = (data, x, y, w, h, alt) => ({ type: 'picture', data, x, y, w, h, alt });

const LETTERS = 'ABCD';

// White strip keeps the seals clean on any theme: DepEd and SDO left, ANHS right.
function header(x, w) {
  const logo = (key, left, alt) => picture(`image/png;base64,${logos[key]}`, left, 0.4, 1, 1, alt);
  const words = (y, value, bold) => text('Header', x + 2.35, y, w - 3.6, 0.5, value, bold ? 26 : 24, '1A1A1A', { bold, align: 'center', font: 'Calibri' });
  return [
    rect(x, 0.3, w, 1.2, 'FFFFFF'),
    logo('deped', x + 0.15, 'DepEd seal'),
    logo('sdo', x + 1.25, 'SDO Pangasinan II logo'),
    logo('anhs', x + w - 1.15, 'Anonang National High School seal'),
    words(0.4, 'Anonang National High School', true),
    words(0.92, 'Anonang, San Fabian, Pangasinan', false),
  ];
}

const COVER = {
  araw: {
    sizes: [48, 44, 40, 36, 32],
    title: (hd) => ({ x: 0.9, y: hd ? 2.5 : 1.8, w: 7.9, h: hd ? 4.5 : 5.2, valign: 'top' }),
    info: () => ({ x: 9.5, y: 2.3, w: 3, h: 4.2, align: 'center', valign: 'middle' }),
    join: '\n',
    decor: (hd) => [rect(0, 0, 0.35, 7.5, 'accent'), ...(hd ? header(0.8, 11.9) : []), rect(0.9, hd ? 2.2 : 1.5, 1.6, 0.12, 'accent'), rect(9.3, 2.1, 3.4, 4.6, 'soft', { round: true })],
  },
  pisara: {
    sizes: [54, 48, 44, 40, 36, 32],
    title: (hd) => ({ x: 1, y: hd ? 1.75 : 0.9, w: 11.33, h: hd ? 3 : 3.8, align: 'center', valign: 'middle' }),
    info: () => ({ x: 1, y: 5.15, w: 11.33, h: 1.9, align: 'center', valign: 'top' }),
    join: '  |  ',
    decor: (hd) => [rect(0.2, 0.2, 12.93, 7.1, null, { line: 'accent' }), ...(hd ? header(0.8, 11.73) : []), rect(5.17, 4.9, 3, 0.08, 'accent')],
  },
  dagat: {
    sizes: [54, 48, 44, 40, 36, 32],
    title: (hd) => ({ x: 0.9, y: hd ? 2 : 0.6, w: 11.5, h: hd ? 3.95 : 4.9, valign: 'middle' }),
    info: () => ({ x: 0.9, y: 6.15, w: 11.5, h: 1.3, valign: 'middle' }),
    join: '  |  ',
    decor: (hd) => [...(hd ? header(0.3, 12.73) : []), rect(0, hd ? 1.85 : 0, 13.333, hd ? 4.25 : 6.1, 'accent'), rect(0, 6.1, 13.333, 1.4, 'soft')],
  },
};

function cover(key, { topic, info, schoolHeader }) {
  const theme = THEMES[key];
  const spec = COVER[key];
  const box = spec.title(schoolHeader);
  const titleStyle = (size) => ({ font: theme.titleFont, size, bold: true, width: box.w });
  const size = spec.sizes.find((s) => textHeight(topic, titleStyle(s)) <= box.h);
  let shown = topic;
  if (!size) {
    const chars = Array.from(topic);
    while (chars.length && textHeight(`${chars.join('')}…`, titleStyle(32)) > box.h) chars.pop();
    shown = `${chars.join('').replace(/\s+\S*$/, '')}…`;
  }
  const infoBox = spec.info();
  const infoText = info.join(spec.join);
  const infoHeight = (s) => infoText.split('\n').reduce((sum, part) => sum + textHeight(part, { font: theme.font, size: s, width: infoBox.w }), 0);
  const infoSize = [26, 24].find((s) => infoHeight(s) <= infoBox.h);
  return {
    fits: Boolean(size && infoSize),
    ops: [
      ...spec.decor(schoolHeader),
      text('Title', box.x, box.y, box.w, box.h, shown, size || 32, key === 'dagat' ? 'FFFFFF' : theme.title, { bold: true, align: box.align, valign: box.valign, font: theme.titleFont }),
      ...(infoSize ? [text('Body', infoBox.x, infoBox.y, infoBox.w, infoBox.h, infoText, infoSize, theme.body, { align: infoBox.align, valign: infoBox.valign })] : []),
    ],
  };
}

// Height each choice needs, or null when they cannot all fit in `space`.
function rows(needs, space, gap, ideal) {
  const used = needs.reduce((a, b) => a + b, 0) + gap * (needs.length - 1);
  if (used > space) return null;
  const spare = (space - used) / needs.length;
  return needs.map((need) => Math.max(need, Math.min(need + spare, ideal)));
}

const QUIZ = {
  araw(theme, { label, question, choices }, size) {
    const need = (value, width, bold) => textHeight(value, { font: theme.font, size, width, bold });
    const qh = Math.max(0.6, need(question, 11.8, true));
    const top = 1.75 + qh + 0.2;
    const heights = rows(choices.map((c) => Math.max(0.8, need(c, 10.3) + 0.14)), 7.25 - top, 0.14, 0.95);
    if (!heights) return null;
    let y = top;
    return [
      rect(0, 0, 0.35, 7.5, 'accent'),
      rect(0.9, 1.52, 1.6, 0.1, 'accent'),
      text('Title', 0.9, 0.3, 11.8, 1.15, label, 36, theme.title, { bold: true, valign: 'middle', font: theme.titleFont }),
      text('Quiz question', 0.9, 1.75, 11.8, qh, question, size, theme.body, { bold: true }),
      ...choices.flatMap((choice, i) => {
        const h = heights[i];
        const at = y;
        y += h + 0.14;
        return [
          rect(0.9, at, 11.8, h, 'soft', { round: true }),
          rect(1.05, at + (h - 0.64) / 2, 0.66, 0.64, 'accent'),
          text('Quiz letter', 1.05, at + (h - 0.64) / 2, 0.66, 0.64, LETTERS[i], 24, theme.bg, { bold: true, align: 'center', valign: 'middle' }),
          text('Quiz choice', 2, at, 10.4, h, choice, size, theme.body, { valign: 'middle' }),
        ];
      }),
    ];
  },
  pisara(theme, { label, question, choices }, size) {
    const need = (value, width, bold) => textHeight(value, { font: theme.font, size, width, bold });
    const qh = Math.max(1, need(question, 11.33, true));
    const top = 1.7 + qh + 0.2;
    const pairs = [0, 1].map((r) => Math.max(1.2, ...choices.slice(r * 2, r * 2 + 2).map((c) => need(c, 4.45) + 0.2)));
    const heights = rows(pairs, 7.15 - top, 0.2, 1.75);
    if (!heights) return null;
    return [
      rect(0.2, 0.2, 12.93, 7.1, null, { line: 'accent' }),
      rect(5.17, 1.52, 3, 0.08, 'accent'),
      text('Title', 0.8, 0.3, 11.73, 1.15, label, 36, theme.title, { bold: true, align: 'center', valign: 'middle', font: theme.titleFont }),
      text('Quiz question', 1, 1.7, 11.33, qh, question, size, theme.body, { bold: true, align: 'center', valign: 'middle' }),
      ...choices.flatMap((choice, i) => {
        const x = 0.8 + (i % 2) * 5.98;
        const r = Math.floor(i / 2);
        const y = top + r * (heights[0] + 0.2);
        return [
          rect(x, y, 5.75, heights[r], 'soft', { round: true }),
          text('Quiz letter', x + 0.2, y, 0.8, heights[r], LETTERS[i], 36, theme.accent, { bold: true, valign: 'middle' }),
          text('Quiz choice', x + 1.1, y, 4.45, heights[r], choice, size, theme.body, { valign: 'middle' }),
        ];
      }),
    ];
  },
  dagat(theme, { label, question, choices }, size) {
    const qSize = size === 28 ? 34 : 32;
    if (textHeight(question, { font: theme.titleFont, size: qSize, width: 4.2 }) > 5.2) return null;
    const need = (value) => textHeight(value, { font: theme.font, size, width: 5.55 });
    const heights = rows(choices.map((c) => Math.max(1, need(c) + 0.16)), 6.9, 0.2, 1.4);
    if (!heights) return null;
    let y = (7.5 - heights.reduce((a, b) => a + b, 0) - 0.6) / 2;
    return [
      rect(0, 0, 5.2, 7.5, 'accent'),
      text('Quiz label', 0.5, 0.35, 4.3, 1.1, label.replace(': ', '\n'), 24, theme.title, { font: theme.titleFont }),
      text('Title quiz', 0.5, 1.7, 4.2, 5.4, question, qSize, theme.title, { valign: 'middle', font: theme.titleFont }),
      ...choices.flatMap((choice, i) => {
        const h = heights[i];
        const at = y;
        y += h + 0.2;
        return [
          rect(5.7, at, 7.1, h, 'soft'),
          rect(5.7, at, 0.12, h, 'accent'),
          text('Quiz letter', 6.05, at, 0.8, h, LETTERS[i], 32, theme.accent, { bold: true, valign: 'middle' }),
          text('Quiz choice', 7, at, 5.6, h, choice, size, theme.body, { valign: 'middle' }),
        ];
      }),
    ];
  },
};

// Null when the question or a choice is too long for one slide.
function quiz(key, content) {
  if (content.choices.length > 4) return null;
  for (const size of [28, 26, 24]) {
    const ops = QUIZ[key](THEMES[key], content, size);
    if (ops) return ops;
  }
  return null;
}

module.exports = { cover, quiz, text, picture, LETTERS };
