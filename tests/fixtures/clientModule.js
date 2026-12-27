// Test data only.
function day(n) {
  return {
    day: n,
    title: `Day ${n} title`,
    durationHours: 1,
    objectives: ['Explain one idea.'],
    content: { sections: [{ heading: 'Heading', paragraphs: ['First.', 'Second.'] }] },
    activity: { title: 'Group task', instructions: 'Work in pairs.', tasks: ['Draw it.'] },
    checkForUnderstanding: {
      items: [0, 1, 2].map((i) => ({ question: `Question ${i + 1}?`, choices: ['a', 'b', 'c', 'd'], correctIndex: i })),
    },
    teacherNotes: 'Say hello.',
    imagePrompt: `picture ${n}`,
  };
}

function sampleModule() {
  return {
    meta: { subject: 'Science', gradeLevel: 'Grade 8', topic: 'Faults', competency: '', totalDays: 2, hoursPerDay: 1 },
    expectations: ['Know faults.'],
    days: [day(1), day(2)],
    references: { books: ['A book'], onlineSources: [] },
  };
}

module.exports = { sampleModule };
