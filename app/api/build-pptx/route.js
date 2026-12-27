import { buildLessonPptx } from '@/lib/pptxTemplate';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

export async function POST(request) {
  try {
    const body = await readJson(request, BODY_LIMITS.buildPptx);
    const { moduleData, images } = body;

    if (!moduleData || !Array.isArray(moduleData.days)) {
      return Response.json({ error: 'moduleData with a "days" array is required.' }, { status: 400 });
    }

    if (moduleData.days.length > 5 || (images != null && (!Array.isArray(images) || images.length > 5))) {
      return Response.json({ error: 'A deck can have at most 5 days and 5 images.' }, { status: 400 });
    }

    const buffer = await buildLessonPptx(moduleData, images || []);
    const filename = `${(moduleData.meta?.topic || 'lesson-deck').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pptx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('build-pptx error:', error);
    return Response.json({ error: error.message || 'Failed to build presentation.' }, { status: 500 });
  }
}
