import { generateImagesForDays } from '@/lib/gemini';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

const MAX_DAYS = 5;
const MAX_PROMPT_CHARS = 1000;

// Best-effort image generation: any day whose image call fails (missing key,
// rate limit, etc.) comes back as null and /api/build-pptx simply skips the
// image for that slide rather than failing the whole deck.
export async function POST(request) {
  try {
    const body = await readJson(request, BODY_LIMITS.generateImages);
    const { days } = body;

    // Each day is one Gemini call on the owner's quota, so the count is capped here.
    if (!Array.isArray(days) || days.length === 0 || days.length > MAX_DAYS) {
      return Response.json({ error: `"days" must be an array of 1 to ${MAX_DAYS} days.` }, { status: 400 });
    }
    const prompts = days.map((day) => ({ imagePrompt: String(day?.imagePrompt ?? '').slice(0, MAX_PROMPT_CHARS) }));

    const geminiApiKey = process.env.GEMINI_API_KEY;
    const images = await generateImagesForDays(prompts, geminiApiKey);

    return Response.json({ images });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('generate-images error:', error);
    return Response.json({ error: error.message || 'Failed to generate images.' }, { status: 500 });
  }
}
