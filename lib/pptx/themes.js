// Slide themes from docs/prototype/index.html. Positions are inches on a
// 13.333 x 7.5 slide. `onTitle` is the colour of text on the title background.
const THEMES = {
  araw: {
    bg: 'FFF9EC', title: '7A3200', body: '2B2118', accent: 'A84B05', soft: 'FFE9A8', titleFont: 'Calibri', font: 'Calibri',
    heading: { x: 0.9, y: 0.3, w: 11.8, h: 1.15, align: 'left' },
    text: { x: 0.9, y: 1.8, w: 11.7, narrow: 7.7, h: 5.3 },
    picture: { x: 9, y: 1.8, w: 3.7, h: 4.9 },
    decor: () => [rect(0, 0, 0.35, 7.5, 'accent'), rect(0.9, 1.52, 1.6, 0.1, 'accent')],
  },
  pisara: {
    bg: '143D33', title: 'FFE08A', body: 'F5F7F0', accent: 'FFB169', soft: '1F5246', titleFont: 'Trebuchet MS', font: 'Trebuchet MS',
    heading: { x: 0.8, y: 0.3, w: 11.73, h: 1.15, align: 'center' },
    text: { x: 1.1, y: 1.95, w: 11.1, narrow: 7.4, h: 4.95 },
    picture: { x: 8.8, y: 2.15, w: 3.4, h: 4.55 },
    frame: true,
    decor: () => [rect(0.2, 0.2, 12.93, 7.1, null, { line: 'accent' }), rect(5.17, 1.52, 3, 0.08, 'accent'), rect(0.8, 1.75, 11.73, 5.35, 'soft', { round: true })],
  },
  dagat: {
    bg: 'FFFFFF', title: 'FFFFFF', body: '12272E', accent: '075E6B', soft: 'E2F2F1', titleFont: 'Georgia', font: 'Calibri',
    heading: { x: 0.7, y: 0.2, w: 11.9, h: 1.15, align: 'left' },
    text: { x: 0.7, y: 1.95, w: 11.9, narrow: 7.9, h: 5.25 },
    picture: { x: 9.15, y: 1.95, w: 3.95, h: 5.15 },
    decor: (hasPicture) => [rect(0, 0, 13.333, 1.55, 'accent'), ...(hasPicture ? [rect(8.9, 1.55, 4.433, 5.95, 'soft')] : [])],
  },
};

function rect(x, y, w, h, fill, extra = {}) {
  return { type: 'rect', x, y, w, h, fill, ...extra };
}

module.exports = { THEMES, rect };
