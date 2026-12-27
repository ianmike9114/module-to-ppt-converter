// Writes one made-up 5-day sample deck per theme to scripts/ to look at in PowerPoint.
const fs = require('fs');
const path = require('path');
const { buildLessonPptx } = require('../lib/pptxTemplate');
const { sample, png } = require('../tests/pptx-sample');

const picture = { mimeType: 'image/png', base64: png(640, 480) };
const DECKS = [
  ['araw', sample(), [picture, null, null, picture]],
  ['pisara', sample(), [picture]],
  ['dagat', sample(), [picture]],
  ['araw-long', sample({ long: true }), [picture]],
  ['pisara-long', sample({ long: true }), []],
  ['dagat-long', sample({ long: true }), [picture]],
];

(async () => {
  for (const [name, data, images] of DECKS) {
    const buffer = await buildLessonPptx(data, { theme: name.split('-')[0], images });
    const out = path.join(__dirname, `test-${name}.pptx`);
    fs.writeFileSync(out, buffer);
    console.log('Wrote', out, buffer.length, 'bytes');
  }
})();
