import { buildLessonPptx } from '@/lib/pptxTemplate';
import { fileName, parseBuildRequest } from '@/lib/pptx/request';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

export async function POST(request) {
  try {
    const body = await readJson(request, BODY_LIMITS.buildPptx);
    const { error, options } = parseBuildRequest(body);
    if (error) return Response.json({ error }, { status: 400 });

    const buffer = await buildLessonPptx(body.moduleData, options);

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'Content-Disposition': `attachment; filename="${fileName(body.moduleData.meta?.topic)}"`,
      },
    });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('build-pptx error:', error);
    return Response.json({ error: 'The slides could not be built. Please try again.' }, { status: 500 });
  }
}
