// Made-up test lesson. No real teacher or learner data.
function makeDay(n) {
  return {
    day: n,
    title: `Day ${n} title`,
    durationHours: 1,
    objectives: ['Name the parts of a cell.'],
    content: { sections: [{ heading: 'Cells', paragraphs: ['A cell is the basic unit of life.'] }] },
    activity: { title: 'Draw a cell', instructions: 'Work in pairs.', tasks: ['Draw and label.'] },
    checkForUnderstanding: {
      items: [1, 2, 3].map((q) => ({ question: `Question ${q}?`, choices: ['right', 'wrong b', 'wrong c', 'wrong d'], correctIndex: 0 })),
    },
    teacherNotes: 'Ask the class what they know. Show one drawing.',
    imagePrompt: 'a learner drawing a cell',
  };
}

function makeLesson(totalDays = 1) {
  return {
    meta: { subject: 'Science', gradeLevel: 'Grade 8', topic: 'Cells', competency: '', totalDays, hoursPerDay: 1 },
    expectations: ['Explain what a cell is.'],
    days: Array.from({ length: totalDays }, (_, i) => makeDay(i + 1)),
    references: { books: [], onlineSources: [] },
  };
}

module.exports = { makeDay, makeLesson };
