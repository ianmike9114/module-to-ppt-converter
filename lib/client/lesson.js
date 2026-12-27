// Turns the lesson into editable text boxes and back, and finds empty boxes.

export function toLines(text) {
  return String(text ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
}

const joined = (list) => (list || []).join('\n');
const clean = (text) => String(text ?? '').trim();

export function toForm(data) {
  return {
    expectations: joined(data.expectations),
    days: (data.days || []).map((day) => ({
      title: day.title || '',
      objectives: joined(day.objectives),
      sections: (day.content?.sections || []).map((section) => ({
        heading: section.heading || '',
        paragraphs: joined(section.paragraphs),
      })),
      activityTitle: day.activity?.title || '',
      instructions: day.activity?.instructions || '',
      tasks: joined(day.activity?.tasks),
      questions: (day.checkForUnderstanding?.items || []).map((item) => ({
        question: item.question || '',
        choices: [0, 1, 2, 3].map((i) => String(item.choices?.[i] ?? '')),
        correctIndex: item.correctIndex ?? 0,
      })),
      teacherNotes: day.teacherNotes || '',
    })),
    books: joined(data.references?.books),
    onlineSources: joined(data.references?.onlineSources),
  };
}

export function fromForm(form, data) {
  return {
    ...data,
    expectations: toLines(form.expectations),
    days: form.days.map((edit, i) => {
      const day = data.days[i];
      return {
        ...day,
        title: clean(edit.title),
        objectives: toLines(edit.objectives),
        content: {
          ...day.content,
          sections: edit.sections.map((section) => ({
            heading: clean(section.heading),
            paragraphs: toLines(section.paragraphs),
          })),
        },
        activity: {
          ...day.activity,
          title: clean(edit.activityTitle),
          instructions: clean(edit.instructions),
          tasks: toLines(edit.tasks),
        },
        checkForUnderstanding: {
          ...day.checkForUnderstanding,
          items: edit.questions.map((q) => ({
            question: clean(q.question),
            choices: q.choices.map(clean),
            correctIndex: q.correctIndex,
          })),
        },
        teacherNotes: clean(edit.teacherNotes),
      };
    }),
    references: { books: toLines(form.books), onlineSources: toLines(form.onlineSources) },
  };
}

// The first empty box in screen order, or null. `id` is the box's element id.
export function findProblem(form) {
  if (!toLines(form.expectations).length) {
    return { id: 'expectations', day: null, message: 'Fill in the goals for the week.' };
  }
  for (const [d, day] of form.days.entries()) {
    const fields = [
      ['title', day.title, 'the title'],
      ['objectives', day.objectives, 'the objectives'],
      ...day.sections.flatMap((s, i) => {
        const nth = day.sections.length > 1 ? ` ${i + 1}` : '';
        return [
          [`s${i}-heading`, s.heading, `lesson heading${nth}`],
          [`s${i}-paragraphs`, s.paragraphs, `lesson content${nth}`],
        ];
      }),
      ['activityTitle', day.activityTitle, 'the activity name'],
      ['instructions', day.instructions, 'the activity instructions'],
      ['tasks', day.tasks, 'the activity steps'],
      ...day.questions.flatMap((q, j) => [
        [`q${j}`, q.question, `question ${j + 1}`],
        ...q.choices.map((choice, c) => [`q${j}-c${c}`, choice, `question ${j + 1}, choice ${'ABCD'[c]}`]),
      ]),
    ];
    const empty = fields.find(([, value]) => !clean(value));
    if (empty) return { id: `d${d}-${empty[0]}`, day: d, message: `Day ${d + 1}: fill in ${empty[2]}.` };
  }
  return null;
}

export function findDetailsProblem(details, hasFile) {
  if (!clean(details.subject)) return { id: 'subject', message: 'Type the subject.' };
  if (!clean(details.gradeLevel)) return { id: 'grade', message: 'Choose the grade level.' };
  if (!clean(details.topic)) return { id: 'topic', message: 'Type the topic.' };
  if (details.mode === 'module' && !hasFile && !clean(details.paste)) {
    return { id: 'paste', message: 'Choose your module file or paste the module text.' };
  }
  return null;
}
