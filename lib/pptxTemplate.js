const PptxGenJS = require('pptxgenjs');
const { line, lines, list, textHeight, paginate } = require('./pptx/text');
const { readImage, contain } = require('./pptx/images');
const { THEMES } = require('./pptx/themes');
const { cover, quiz, text, picture, LETTERS } = require('./pptx/layouts');

const MORE = ' (continued)';

// Largest heading size that fits. A heading too long even at 32 pt is cut with
// "…", and `full` carries the whole of it for the slide body.
function fitHeading(theme, title, suffix = '') {
  const box = theme.heading;
  const fits = (value, size) => textHeight(value, { font: theme.titleFont, size, bold: true, width: box.w }) <= box.h;
  const size = [36, 34, 32].find((s) => fits(title + suffix, s));
  if (size) return { value: title + suffix, size };
  const chars = Array.from(title);
  while (chars.length && !fits(`${chars.join('')}…${suffix}`, 32)) chars.pop();
  return { value: `${chars.join('').replace(/\s+\S*$/, '')}…${suffix}`, size: 32, full: title };
}

function headingOp(theme, heading) {
  const { x, y, w, h, align } = theme.heading;
  return text('Title', x, y, w, h, heading.value, heading.size, theme.title, { bold: true, align, valign: 'middle', font: theme.titleFont });
}

// A titled slide of flowing text, continued on more slides as needed.
function textSlides(theme, { title, blocks, notes, image, name = 'Body', sizes = [32, 30, 28, 26] }) {
  const head = fitHeading(theme, title);
  const all = head.full ? [{ text: head.full, bold: true }, ...blocks] : blocks;
  const { x, y, w, narrow, h } = theme.text;
  const box = { font: theme.font, width: image ? narrow : w, restWidth: w, height: h };
  // The biggest size that needs no more slides than the smallest one does.
  const at = (size) => paginate(all.map((b) => ({ ...b, size })), box);
  let pages = at(sizes[sizes.length - 1]);
  for (const size of sizes.slice(0, -1)) {
    const bigger = at(size);
    if (bigger.length <= pages.length) {
      pages = bigger;
      break;
    }
  }
  if (!pages.length) pages = [[]];
  return pages.map((page, i) => {
    const hasPicture = Boolean(image) && i === 0;
    return {
      notes,
      ops: [
        ...theme.decor(hasPicture),
        headingOp(theme, i ? fitHeading(theme, title, MORE) : head),
        ...(page.length ? [{ type: 'flow', name, x, y, w: hasPicture ? narrow : w, h, blocks: page }] : []),
        ...(hasPicture ? [picture(image.data, ...Object.values(contain(image, theme.picture)), `Picture for ${title}`)] : []),
      ],
    };
  });
}

const heading = (value) => ({ text: line(value), bold: true, keep: true, accent: true });
const paragraphs = (value) => lines(value).map((t) => ({ text: t }));
const bullets = (items) => list(items).flatMap((item) => lines(item)).map((t) => ({ text: t, bullet: true }));

function gradeLabel(value) {
  const grade = line(value);
  return /^\d+$/.test(grade) ? `Grade ${grade}` : grade;
}

const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

function dayName(day, number) {
  const title = line(day.title).replace(/^day\s*\d+(?!\w)\s*[:.)\-–—]*\s*/i, '');
  return title ? `Day ${number}: ${title}` : `Day ${number}`;
}

// "B. Epicenter" must not print as "B. B. Epicenter".
function choiceText(choice, i) {
  const value = line(choice);
  const lettered = value.match(/^\(?([A-D])[.)]\s+(.+)$/i);
  return lettered && lettered[1].toUpperCase() === LETTERS[i] ? lettered[2] : value;
}

function readDays(data) {
  return list(data.days).map((day, i) => {
    const number = Number.isInteger(day?.day) ? day.day : i + 1;
    return {
      ...day,
      number,
      name: dayName(day || {}, number),
      hours: Number(day?.durationHours) || 1,
      notes: line(day?.teacherNotes),
      questions: list(day?.checkForUnderstanding?.items).map((item) => {
        const choices = list(item?.choices).map(choiceText);
        const index = item?.correctIndex;
        return { question: line(item?.question), choices, answer: choices[index] ? `${LETTERS[index]}. ${choices[index]}` : '' };
      }),
    };
  });
}

function coverSlides(key, data, days, schoolHeader) {
  const theme = THEMES[key];
  const meta = data.meta || {};
  const topic = line(meta.topic) || 'Weekly Lesson';
  const perDay = Number(meta.hoursPerDay) || 1;
  const info = [line(meta.subject), gradeLabel(meta.gradeLevel), `${days.length} ${days.length === 1 ? 'day' : 'days'}, ${hours(perDay)} a day`].filter(Boolean);
  const notes = `Welcome the class and introduce the topic: ${topic}. Ask learners what they already know about it.`;
  const { fits, ops } = cover(key, { topic, info, schoolHeader });
  const slides = [{ notes, ops }];
  if (!fits) slides.push(...textSlides(theme, { title: 'Lesson details', blocks: [topic, ...info].map((t) => ({ text: t })), notes }));
  return slides;
}

function overviewSlides(theme, data, days) {
  const competency = paragraphs(data.meta?.competency);
  // The AI is asked to list the competency as the first goal; print it once.
  const same = (t) => String(t ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const goals = list(data.expectations).filter((goal) => !competency.length || same(goal) !== same(data.meta.competency));
  const objectives = bullets(goals);
  const blocks = [
    ...(competency.length ? [heading('Learning competency'), ...competency] : []),
    ...(objectives.length ? [heading('By the end of the week, learners can:'), ...objectives] : []),
    heading('Day by day'),
    ...days.map((d) => ({ text: `${d.name} (${hours(d.hours)})` })),
  ];
  return textSlides(theme, { title: 'This week', blocks, notes: 'Tell the class what they will learn this week and what happens each day.', sizes: [32, 30, 28, 26, 24] });
}

function quizSlides(key, day, item, index) {
  const theme = THEMES[key];
  const label = `Check your understanding: ${index + 1} of ${day.questions.length}`;
  const answer = item.answer ? `Answer: ${item.answer}` : 'No answer was marked for this question.';
  const notes = `${answer}\nGive learners time to think before anyone answers. Then ask one learner to explain the choice.`;
  const ops = quiz(key, { label, question: item.question, choices: item.choices });
  if (ops) return [{ notes, ops }];
  const blocks = [{ text: item.question, bold: true }, ...item.choices.map((c, i) => ({ text: `${LETTERS[i]}. ${c}`, span: i ? 0 : item.choices.length - 1 }))];
  return textSlides(theme, { title: label, blocks, notes, sizes: [28, 26, 24] });
}

function daySlides(key, day, image) {
  const theme = THEMES[key];
  const say = (fallback) => day.notes || fallback;
  const activity = day.activity || {};
  const tasks = list(activity.tasks).flatMap((t) => lines(t));
  const slides = textSlides(theme, {
    title: day.name,
    blocks: [heading('Objectives'), ...bullets(day.objectives)],
    notes: say('Read the objectives with the class and explain what they will be able to do after this lesson.'),
    image,
  });
  list(day.content?.sections).forEach((section, i) => {
    slides.push(...textSlides(theme, {
      title: line(section?.heading) || `${day.name}, part ${i + 1}`,
      blocks: list(section?.paragraphs).flatMap(paragraphs),
      notes: 'Explain this in your own words, give a local example, then ask one question to check.',
    }));
  });
  const activityName = line(activity.title);
  slides.push(...textSlides(theme, {
    title: activityName ? `Activity: ${activityName}` : 'Activity',
    blocks: [...paragraphs(activity.instructions), ...tasks.map((t, i) => ({ text: /^\d+[.)]\s/.test(t) ? t : `${i + 1}. ${t}` }))],
    notes: 'Read the instructions aloud, check that every group understands the task, then walk around while they work.',
  }));
  day.questions.forEach((item, i) => slides.push(...quizSlides(key, day, item, i)));
  return slides;
}

function endSlides(theme, data, days) {
  const key = days.filter((d) => d.questions.length).flatMap((d) => [
    { ...heading(`Day ${d.number}`), span: d.questions.length },
    ...d.questions.map((q, i) => ({ text: `${i + 1}. ${q.answer || 'No answer marked'}` })),
  ]);
  const slides = key.length
    ? textSlides(theme, { title: 'Answer key', blocks: key, notes: 'For checking. Show this only after the learners have answered.', sizes: [32, 30, 28, 26, 24] })
    : [];
  const sources = (items, label) => list(items).flatMap((item) => lines(item)).map((t) => ({ text: `${label}: ${t}`, bullet: true }));
  const references = [...sources(data.references?.books, 'Book'), ...sources(data.references?.onlineSources, 'Online')];
  if (references.length) {
    slides.push(...textSlides(theme, {
      title: 'References',
      name: 'References',
      blocks: references,
      notes: 'Check each source yourself before sharing it with learners.',
      sizes: [24, 22, 20],
    }));
  }
  return slides;
}

function draw(pres, theme, { ops, notes }) {
  const slide = pres.addSlide();
  slide.background = { color: theme.bg };
  for (const op of ops) {
    const at = { x: op.x, y: op.y, w: op.w, h: op.h };
    if (op.type === 'rect') {
      slide.addShape(op.round ? 'roundRect' : 'rect', {
        ...at,
        ...(op.round ? { rectRadius: 0.12 } : {}),
        fill: op.fill ? { color: theme[op.fill] || op.fill } : { type: 'none' },
        line: op.line ? { color: theme[op.line], width: 2 } : { type: 'none' },
      });
    } else if (op.type === 'picture') {
      slide.addImage({ ...at, data: op.data, altText: op.alt });
    } else {
      const base = { ...at, objectName: op.name, margin: 0, valign: op.valign || 'top', align: op.align || 'left', fontFace: op.font || theme.font };
      if (op.type === 'text') {
        slide.addText(op.value, { ...base, fontSize: op.size, color: op.color, bold: Boolean(op.bold) });
      } else {
        slide.addText(op.blocks.map((b, i) => ({
          text: b.text,
          options: {
            fontSize: b.size,
            bold: Boolean(b.bold),
            color: b.accent ? theme.accent : theme.body,
            bullet: b.bullet ? { indent: Math.round(b.size * 0.9) } : false,
            paraSpaceAfter: Math.round(b.size * 0.4),
            breakLine: i < op.blocks.length - 1,
          },
        })), base);
      }
    }
  }
  slide.addNotes(notes);
}

// images[i] is the picture for day i, as { mimeType, base64 } or null.
async function buildLessonPptx(moduleData, { images = [], theme = 'araw', schoolHeader = true } = {}) {
  const key = Object.hasOwn(THEMES, theme) ? theme : 'araw';
  const style = THEMES[key];
  const days = readDays(moduleData);
  const slides = [
    ...coverSlides(key, moduleData, days, schoolHeader),
    ...overviewSlides(style, moduleData, days),
    ...days.flatMap((day, i) => daySlides(key, day, readImage(images[i]))),
    ...endSlides(style, moduleData, days),
  ];
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';
  slides.forEach((slide) => draw(pres, style, slide));
  return pres.write({ outputType: 'nodebuffer' });
}

module.exports = { buildLessonPptx };
