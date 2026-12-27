const { line, list } = require('./text');
const { THEMES } = require('./themes');

function fileName(topic) {
  const slug = line(topic)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
  return `${slug || 'lesson-deck'}.pptx`;
}

// Laying out slides slows down sharply with very long text, and one oversized
// lesson would hold up everyone else. A full 5-day lesson is about 25,000.
const MAX_LESSON_CHARS = 60000;

// { error } for a request that cannot be built, otherwise { options }.
function parseBuildRequest(body, validate = require('../schema').validateForSlides) {
  const { moduleData, images, theme = 'araw', schoolHeader = true } = body;
  if (!Object.hasOwn(THEMES, theme)) return { error: 'Unknown slide theme. Choose Araw, Pisara or Dagat.' };
  if (!moduleData || !Array.isArray(moduleData.days) || !moduleData.days.length) {
    return { error: 'There is no lesson to put into slides.' };
  }
  if (images != null && !Array.isArray(images)) return { error: 'The pictures were not sent correctly.' };
  if (moduleData.days.length > 5 || list(images).length > 5) return { error: 'A deck can have at most 5 days and 5 pictures.' };
  if (JSON.stringify(moduleData).length > MAX_LESSON_CHARS) {
    return { error: 'The lesson is too long to build. Shorten the longest boxes, then try again.' };
  }
  const problems = validate(moduleData);
  if (problems.length) return { error: `The lesson is not complete. ${problems.slice(0, 3).join(' ')}` };
  return { options: { theme, images: images || [], schoolHeader: schoolHeader !== false } };
}

module.exports = { fileName, parseBuildRequest };
