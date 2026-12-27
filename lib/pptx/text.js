// Text cleaning, line estimates and page breaking. PowerPoint cannot be asked
// how tall a text box will be, so the estimates here lean wide on purpose.

// Removes what XML cannot hold (control characters, lone surrogates).
function clean(value) {
  if (value == null || typeof value === 'object') return '';
  return String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\uFFFE\uFFFF]|\p{Surrogate}/gu, '');
}

const line = (value) => clean(value).replace(/\s+/g, ' ').trim();

const lines = (value) => clean(value).split(/[\r\n]+/).map(line).filter(Boolean);

const list = (value) => (Array.isArray(value) ? value : []);

const FONT_WIDTH = { Calibri: 1, 'Trebuchet MS': 1.14, Georgia: 1.18 };

// Width of one character in ems of Calibri, rounded up.
function charWidth(ch) {
  if (/[ .,;:'’‘!|ijlI()[\]]/.test(ch)) return 0.3;
  if (/[frt\-/"“”]/.test(ch)) return 0.4;
  if (/[MWmw@%—]/.test(ch)) return 0.88;
  if (/\p{Lu}/u.test(ch)) return 0.66;
  return ch.codePointAt(0) > 0x2e7f ? 1.05 : 0.52;
}

// Lines the text takes in a box `width` inches wide, wrapping as PowerPoint does.
function lineCount(text, { font, size, width, bold }) {
  const em = (FONT_WIDTH[font] || 1.18) * (bold ? 1.07 : 1);
  const room = (width * 72 * 0.96) / (size * em);
  let count = 1;
  let used = 0;
  for (const word of String(text).split(/(?<= )/)) {
    const chars = Array.from(word);
    const wide = chars.reduce((sum, ch) => sum + charWidth(ch), 0);
    if (used + wide <= room) {
      used += wide;
    } else if (wide <= room) {
      count += 1;
      used = wide;
    } else {
      for (const ch of chars) {
        if (used + charWidth(ch) > room) {
          count += 1;
          used = 0;
        }
        used += charWidth(ch);
      }
    }
  }
  return count;
}

const textHeight = (text, style) => (lineCount(text, style) * style.size * 1.22) / 72;

const gap = (block) => (block.size * 0.4) / 72;
const indent = (block) => (block.bullet ? (block.size * 0.9) / 72 : 0);

function blockHeight(block, font, width) {
  return textHeight(block.text, { font, size: block.size, bold: block.bold, width: width - indent(block) });
}

function pageHeight(page, box, width = box.width) {
  return page.reduce((sum, b, i) => sum + blockHeight(b, box.font, width) + (i ? gap(page[i - 1]) : 0), 0);
}

// Splits a block so the first part is at most `room` tall, trying sentence ends
// first, then words, then letters, as far down as `levels` allows.
function split(block, room, font, width, levels) {
  const cutters = [(t) => t.split(/(?<=[.!?]["”’)]? )/), (t) => t.split(/(?<= )/), (t) => Array.from(t)];
  for (const cut of cutters.slice(0, levels)) {
    const units = cut(block.text);
    let low = 0;
    let high = units.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      const text = units.slice(0, mid).join('').trimEnd();
      if (blockHeight({ ...block, text }, font, width) <= room) low = mid;
      else high = mid - 1;
    }
    if (low > 0) {
      return [
        { ...block, text: units.slice(0, low).join('').trimEnd() },
        { ...block, text: units.slice(low).join('').trimStart(), bullet: false },
      ];
    }
  }
  return null;
}

function fill(blocks, box) {
  const queue = blocks.filter((b) => b.text);
  const pages = [];
  let page = [];
  const turn = () => {
    // A heading moves on with the text under it instead of ending a page.
    while (queue.length && page.at(-1)?.keep && page.some((block) => !block.keep)) queue.unshift(page.pop());
    pages.push(page);
    page = [];
  };
  while (queue.length) {
    const width = pages.length ? box.restWidth || box.width : box.width;
    const block = queue[0];
    const room = box.height - (page.length ? pageHeight(page, box, width) + gap(page[page.length - 1]) : 0);
    const height = blockHeight(block, box.font, width);
    const onlyHeadings = page.every((b) => b.keep);
    // A heading needs at least the first line of what follows it. A block with
    // `span` stays with that many blocks after it when they fit on one page.
    let needed = block.keep && queue[1] ? height + gap(block) + (queue[1].size * 1.22) / 72 : height;
    const group = block.span ? pageHeight(queue.slice(0, block.span + 1), box, width) : Infinity;
    const together = group <= box.height;
    if (together) needed = group;
    if (needed <= room || (!page.length && height <= room)) {
      page.push(queue.shift());
    } else if (!onlyHeadings && (block.keep || together || (height <= box.height && room < box.height * 0.35))) {
      turn();
    } else {
      const parts = split(block, room, box.font, width, onlyHeadings ? 3 : height > box.height ? 2 : 1);
      if (parts) {
        page.push(parts[0]);
        queue[0] = parts[1];
        turn();
      } else if (page.length) {
        turn();
      } else {
        page.push(queue.shift()); // one letter taller than the box; cannot happen with real boxes
      }
    }
  }
  if (page.length) pages.push(page);
  return pages;
}

// Pages of blocks. Uses the shortest page height that needs no extra page, so
// the last slide is not left almost empty.
function paginate(blocks, box) {
  let best = fill(blocks, box);
  if (best.length < 2) return best;
  // Never so short that lines which belong together would have to part.
  const groups = blocks.map((b, i) => (b.span ? pageHeight(blocks.slice(i, i + b.span + 1), box) : 0));
  const shortest = Math.max(box.height * 0.5, ...groups.filter((h) => h <= box.height));
  for (let height = box.height * 0.95; height >= shortest; height -= box.height * 0.05) {
    const pages = fill(blocks, { ...box, height });
    if (pages.length > best.length) break;
    best = pages;
  }
  return best;
}

module.exports = { clean, line, lines, list, lineCount, textHeight, pageHeight, paginate };
