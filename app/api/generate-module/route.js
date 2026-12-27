import { generateDaySplitModule, LessonError } from '@/lib/groq';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

const MAX_FIELD_CHARS = 200;
const MAX_COMPETENCY_CHARS = 500;

const badRequest = (error) => Response.json({ error }, { status: 400 });

export async function POST(request) {
  try {
    const body = await readJson(request, BODY_LIMITS.generateModule);
    const { existingContent } = body;

    const fields = [body.subject, body.gradeLevel, body.topic];
    if (fields.some((field) => typeof field !== 'string' || !field.trim())) {
      return badRequest('Please fill in the subject, grade level and topic.');
    }
    if (fields.some((field) => field.length > MAX_FIELD_CHARS)) {
      return badRequest(`Keep the subject, grade level and topic to ${MAX_FIELD_CHARS} characters each.`);
    }
    const [subject, gradeLevel, topic] = fields.map((field) => field.trim());

    const competency = body.competency ?? '';
    if (typeof competency !== 'string' || competency.length > MAX_COMPETENCY_CHARS) {
      return badRequest(`Keep the learning competency to ${MAX_COMPETENCY_CHARS} characters.`);
    }
    if (existingContent != null && typeof existingContent !== 'string') {
      return badRequest('The module text must be plain text.');
    }

    const totalDays = Number(body.totalDays ?? 5);
    if (!Number.isInteger(totalDays) || totalDays < 1 || totalDays > 5) {
      return badRequest('Choose 1 to 5 days.');
    }

    const hoursPerDay = Number(body.hoursPerDay) || 1;
    if (hoursPerDay < 1 || hoursPerDay > 2) {
      return badRequest('Choose 1 to 2 hours per day.');
    }

    const lesson = { subject, gradeLevel, topic, competency: competency.trim(), totalDays, hoursPerDay };

    // Server-held key only — the client never sends or sees this, so
    // co-teachers using the hosted app never need their own Groq account.
    const { data, model, fallback, truncated } = await generateDaySplitModule({
      ...lesson,
      groqApiKey: process.env.GROQ_API_KEY,
      existingContent: existingContent?.trim() || undefined,
    });

    data.meta = lesson;
    data.days.forEach((day, i) => {
      day.day = i + 1;
      day.teacherNotes = day.teacherNotes?.trim() || '';
    });

    return Response.json({ data, model, fallback, truncated });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    if (error instanceof LessonError) return Response.json({ error: error.message }, { status: error.status });
    console.error('generate-module error:', error);
    return Response.json({ error: 'The lesson could not be made, so please try again.' }, { status: 500 });
  }
}
