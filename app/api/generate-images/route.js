import { generateImagesForDays } from '@/lib/gemini';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

const MAX_DAYS = 5;
const MAX_PROMPT_CHARS = 1000;

// Best-effort: a day without a picture comes back as null with a reason, and
// /api/build-pptx builds that day without one.
export async function POST(request) {
  try {
    const body = await readJson(request, BODY_LIMITS.generateImages);
    const { days } = body;

    // Each day is one Gemini call on the owner's quota, so the count is capped here.
    if (!Array.isArray(days) || days.length === 0 || days.length > MAX_DAYS) {
      return Response.json({ error: `Send 1 to ${MAX_DAYS} days for pictures.` }, { status: 400 });
    }
    const requests = days.map((entry, i) => ({
      day: Number.isInteger(entry?.day) ? entry.day : i + 1,
      imagePrompt: String(entry?.imagePrompt ?? '').slice(0, MAX_PROMPT_CHARS),
    }));

    return Response.json(await generateImagesForDays(requests));
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('generate-images error:', error);
    return Response.json({ error: 'Pictures could not be made, so please try again.' }, { status: 500 });
  }
}
