import { createImportJob } from '@/lib/canva/client';
import { withCanva } from '@/lib/canva/withCanva';
import { BODY_LIMITS, bodyErrorResponse, readBody } from '@/lib/body';

export async function POST(request) {
  const title = new URL(request.url).searchParams.get('title')?.slice(0, 200) || '';
  let bytes;
  try {
    bytes = await readBody(request, BODY_LIMITS.upload);
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    throw error;
  }
  if (bytes.length === 0) return Response.json({ error: 'No .pptx file was sent.' }, { status: 400 });

  return withCanva(async (accessToken) => {
    const job = await createImportJob(accessToken, { title, bytes });
    return { jobId: job.id };
  });
}
