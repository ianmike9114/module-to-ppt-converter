// Shared internal schema for a day-split lesson deck. One object of this
// shape flows from either /api/generate-module or /api/parse-module into
// /api/generate-images and /api/build-pptx.
//
// {
//   meta: { subject, gradeLevel, topic, competency, totalDays, hoursPerDay },
//   expectations: string[],
//   days: [{                          // 1 to 5
//     day: number,
//     title: string,
//     durationHours: number,
//     objectives: string[],
//     content: { sections: [{ heading, paragraphs: string[] }] },
//     activity: { title, instructions, tasks: string[] },
//     checkForUnderstanding: { items: [{ question, choices: string[4], correctIndex }] },
//     teacherNotes: string,           // may be missing or empty
//     imagePrompt: string,
//     imageBase64: string | null,
//   }],
//   references: { books: string[], onlineSources: string[] },
// }

const MAX_DAYS = 5;

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim().length > 0;

function needText(errors, value, label) {
  if (!isText(value)) errors.push(`${label} is empty.`);
}

function needTextList(errors, value, label) {
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(`${label} list is empty.`);
    return;
  }
  value.forEach((entry, i) => needText(errors, entry, `${label} ${i + 1}`));
}

// Checks every field of one day that ends up as text on a slide.
function checkDayText(errors, day, label) {
  needText(errors, day.title, `${label}: the title`);
  needTextList(errors, day.objectives, `${label}: objective`);

  const sections = day.content?.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    errors.push(`${label}: there is no lesson content.`);
  } else {
    sections.forEach((section, i) => {
      needText(errors, section?.heading, `${label}: the heading of section ${i + 1}`);
      needTextList(errors, section?.paragraphs, `${label}, section ${i + 1}: paragraph`);
    });
  }

  needText(errors, day.activity?.title, `${label}: the activity title`);
  needText(errors, day.activity?.instructions, `${label}: the activity instructions`);
  needTextList(errors, day.activity?.tasks, `${label}: activity step`);

  const items = day.checkForUnderstanding?.items;
  if (!Array.isArray(items) || items.length === 0) {
    errors.push(`${label}: there are no quiz questions.`);
  } else {
    items.forEach((item, i) => {
      const name = `${label}, question ${i + 1}`;
      needText(errors, item?.question, `${name}: the question`);
      if (!Array.isArray(item?.choices) || item.choices.length !== 4) {
        errors.push(`${name}: there must be exactly 4 choices.`);
      } else {
        item.choices.forEach((choice, c) => needText(errors, choice, `${name}: choice ${c + 1}`));
      }
      if (!Number.isInteger(item?.correctIndex) || item.correctIndex < 0 || item.correctIndex > 3) {
        errors.push(`${name}: no correct answer is chosen.`);
      }
    });
  }

  if (day.teacherNotes != null && typeof day.teacherNotes !== 'string') {
    errors.push(`${label}: the teacher notes must be text.`);
  }
}

// References may be empty lists, but an entry that is there must have text.
function checkReferences(errors, references) {
  if (!isObject(references) || !Array.isArray(references.books) || !Array.isArray(references.onlineSources)) {
    errors.push('The references are missing their book and online source lists.');
    return;
  }
  references.books.forEach((entry, i) => needText(errors, entry, `Book reference ${i + 1}`));
  references.onlineSources.forEach((entry, i) => needText(errors, entry, `Online reference ${i + 1}`));
}

// Used by /api/build-pptx on the lesson the teacher reviewed (and may have edited).
function validateForSlides(moduleData) {
  if (!isObject(moduleData)) return ['There is no lesson to build.'];
  const errors = [];

  const meta = moduleData.meta;
  needText(errors, meta?.subject, 'The subject');
  needText(errors, meta?.gradeLevel, 'The grade level');
  needText(errors, meta?.topic, 'The topic');
  if (meta?.competency != null && typeof meta.competency !== 'string') errors.push('The learning competency must be text.');

  needTextList(errors, moduleData.expectations, 'Expectation');

  const days = moduleData.days;
  if (!Array.isArray(days) || days.length < 1 || days.length > MAX_DAYS) {
    errors.push(`A lesson must have 1 to ${MAX_DAYS} days.`);
    return errors;
  }
  days.forEach((day, i) => {
    const label = `Day ${i + 1}`;
    if (!isObject(day)) {
      errors.push(`${label} is missing.`);
      return;
    }
    if (!Number.isInteger(day.day) || day.day < 1) errors.push(`${label}: the day number is missing.`);
    if (!Number.isFinite(day.durationHours) || day.durationHours <= 0) errors.push(`${label}: the number of hours is missing.`);
    checkDayText(errors, day, label);
  });

  checkReferences(errors, moduleData.references);
  return errors;
}

// Used on the AI's answer: stricter than validateForSlides (exact day count,
// 1-2 hours, 3 questions a day, a picture description).
function validateDaySplitModule(parsed, params) {
  if (!isObject(parsed)) return ['The answer must be one JSON object.'];
  const errors = [];
  const totalDays = params.totalDays || MAX_DAYS;

  needTextList(errors, parsed.expectations, 'Expectation');

  if (!Array.isArray(parsed.days) || parsed.days.length !== totalDays) {
    errors.push(`"days" must contain exactly ${totalDays} entries.`);
    return errors;
  }

  parsed.days.forEach((day, i) => {
    const label = `Day ${i + 1}`;
    if (!isObject(day)) {
      errors.push(`${label} is missing.`);
      return;
    }
    checkDayText(errors, day, label);
    if (typeof day.durationHours !== 'number' || day.durationHours < 1 || day.durationHours > 2) {
      errors.push(`${label}: durationHours must be a number between 1 and 2.`);
    }
    const items = day.checkForUnderstanding?.items;
    if (Array.isArray(items) && items.length !== 3) errors.push(`${label}: there must be exactly 3 quiz questions.`);
    needText(errors, day.imagePrompt, `${label}: imagePrompt`);
  });

  checkReferences(errors, parsed.references);
  return errors;
}

module.exports = { validateDaySplitModule, validateForSlides };
