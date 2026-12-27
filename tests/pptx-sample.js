// Made-up lesson data and a plain generated picture, for the slide tests and scripts/test-pptx.js.
const zlib = require('zlib');

function crc(buf) {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}

// Sky, ground and a sun.
function png(width, height) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sun = (x - width * 0.75) ** 2 + (y - height * 0.25) ** 2 < (height * 0.13) ** 2;
      const ground = y > height * 0.65 + Math.sin(x / width * 6) * height * 0.05;
      raw.set(sun ? [255, 196, 0] : ground ? [86, 128, 70] : [150, 200, 235], y * (width * 3 + 1) + 1 + x * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

const TITLES = ['Day 1: What is a fault?', 'Seismic waves', 'Measuring an earthquake', 'Faults in the Philippines', 'Staying safe: “Duck, Cover, Hold”', 'Extra day'];

function day(i) {
  const n = i + 1;
  return {
    day: n,
    title: TITLES[i],
    durationHours: 1,
    objectives: [`Explain the main idea of lesson ${n} in your own words.`, 'Identify examples found in Pangasinan and nearby provinces.', 'Work safely with a partner during the activity.'],
    content: {
      sections: [
        { heading: 'The big idea', paragraphs: ['A fault is a break in rock where blocks of the crust move past each other.', 'Sudden movement releases energy as seismic waves. The point underground where it starts is called the focus.'] },
        { heading: 'Sa ating lugar', paragraphs: ['Ang Pilipinas ay malapit sa maraming fault, kaya madalas makaramdam ng lindol ang mga tao. Ang mga batang tulad ninyo ay dapat maging handa.', 'The East Zambales Fault and the Philippine Fault are two that people in Central and Northern Luzon hear about.'] },
      ],
    },
    activity: { title: 'Model a fault', instructions: 'Work in groups of four. Use two stacks of books to show how blocks of rock move.', tasks: ['Slide the stacks past each other.', 'Draw what you saw.', 'Label the fault line and the direction of movement.', 'Share one finding with the class.'] },
    checkForUnderstanding: {
      items: [
        { question: 'Which point on the surface is directly above the focus?', choices: ['Fault line', 'Epicenter', 'Trench', 'Crater'], correctIndex: 1 },
        { question: 'Ano ang dapat gawin habang lumilindol?', choices: ['Tumakbo agad palabas', 'Mag-duck, cover, and hold', 'Sumakay sa elevator', 'Tumayo sa tabi ng bintana'], correctIndex: 1 },
        { question: 'What do seismic waves carry?', choices: ['Water', 'Magma', 'Energy released by the sudden movement of rock', 'Sand'], correctIndex: 2 },
      ],
    },
    teacherNotes: 'Ask learners if they remember the last earthquake they felt. Let two or three share. Then connect their stories to the lesson.',
    imagePrompt: 'a simple landscape with a fault line',
  };
}

const LONG = 'Learners study how the movement of large blocks of rock along a fault releases stored energy that travels outward as seismic waves and shakes the ground, buildings and roads in nearby communities. '
  + 'Ang mga mag-aaral ay inaasahang makapagpaliwanag kung bakit nagkakaroon ng lindol at paano makapaghahanda ang bawat pamilya sa kanilang barangay. ';

function sample({ days = 5, long = false } = {}) {
  const data = {
    meta: { subject: 'Science', gradeLevel: 'Grade 8', topic: 'Earthquakes and Faults', competency: 'Using models or illustrations, explain how movements along faults generate earthquakes.', totalDays: days, hoursPerDay: 1 },
    expectations: ['Explain how movement along faults causes earthquakes.', 'Tell the difference between the focus and the epicenter.', 'Plan what to do before, during and after an earthquake.'],
    days: Array.from({ length: days }, (_, i) => day(i)),
    references: { books: ['Science 8 Learner’s Material. Department of Education.'], onlineSources: ['https://www.phivolcs.dost.gov.ph/index.php/earthquake/introduction-to-earthquake'] },
  };
  if (long) {
    data.meta.topic = 'Understanding How Earthquakes Happen Along Active Faults in Northern and Central Luzon and What Every Family in Barangay Anonang Can Do to Prepare, Respond and Recover Together Safely';
    data.meta.competency = LONG.repeat(2).trim();
    const d = data.days[0];
    d.title = 'Day 1 - Looking closely at faults, the focus, the epicenter, seismic waves and the many ways that the shaking of the ground can change the places where we live, study and work every day';
    d.content.sections[0].heading = 'What really happens deep underground when two enormous blocks of the crust suddenly slip past one another after many years of slowly building up stress';
    d.content.sections[0].paragraphs = [LONG.repeat(5).trim(), `${'Pinakanakapagpapabagabagaparapanibagong'.repeat(4)} ${LONG}`.trim()];
    d.objectives = Array.from({ length: 9 }, (_, i) => `Objective ${i + 1}: explain, with an example from your own barangay, how ground shaking affects homes and schools.`);
    d.activity.tasks = Array.from({ length: 12 }, (_, i) => `Step ${i + 1}: record what your group observes and compare it with another group before writing a conclusion.`);
    const q = d.checkForUnderstanding.items[0];
    q.question = 'After a very strong earthquake, your family is at home near the coast and you notice that the sea has suddenly pulled back much farther than usual. Based on what you learned about faults under the sea, what is the safest thing for your family to do right away?';
    q.choices = q.choices.map((c, i) => `${c}: ${['stay and watch the sea carefully so that you can tell your neighbors what happens next', 'move to higher ground at once without waiting for an official announcement from anyone', 'go to the shore to collect the fish that were left behind when the water moved away', 'go back inside the house and wait there until the barangay officials arrive to fetch you'][i]}`);
    data.references.books = Array.from({ length: 14 }, (_, i) => `Reference ${i + 1}: A made-up sample book title about the Earth and its moving crust for junior high school learners.`);
  }
  return data;
}

module.exports = { sample, png };
