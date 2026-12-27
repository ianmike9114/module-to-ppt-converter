import { isImageGenerationEnabled } from '@/lib/gemini';
import { MAX_EXISTING_CONTENT_CHARS } from '@/lib/groq';

// Read the settings on each request, not once at build time.
export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ images: isImageGenerationEnabled(), maxModuleChars: MAX_EXISTING_CONTENT_CHARS });
}
