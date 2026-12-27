import { extractModuleText } from '@/lib/extractText';
import { BODY_LIMITS, bodyErrorResponse, readBody } from '@/lib/body';

// lib/groq.js only uses the first few thousand characters; this just keeps the
// response, and the /api/generate-module request built from it, small.
const MAX_TEXT_CHARS = 100000;

// Extracts plain text from an uploaded existing module so it can be passed to
// Groq as "existingContent" reference material in /api/generate-module.
// Supports: .docx (e.g. exported from ModuleGenerator-Desktop), .pdf, .txt,
// and pasted-text/JSON bodies sent directly as plain text.
export async function POST(request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    const raw = await readBody(request, BODY_LIMITS.upload);

    if (contentType.includes('multipart/form-data')) {
      let formData;
      try {
        formData = await new Response(raw, { headers: { 'Content-Type': contentType } }).formData();
      } catch {
        return Response.json({ error: 'The upload did not arrive complete, so please choose the file again.' }, { status: 400 });
      }
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        return Response.json({ error: 'No file uploaded.' }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      try {
        const extractedText = await extractModuleText(file.name, buffer);
        return Response.json({ extractedText: extractedText.slice(0, MAX_TEXT_CHARS) });
      } catch (error) {
        return Response.json({ error: error.message }, { status: 400 });
      }
    }

    // Plain pasted text/JSON sent as a JSON body: { text: "..." }
    let text;
    try {
      ({ text } = JSON.parse(raw.toString('utf-8')));
    } catch {
      return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
    }
    if (text != null && typeof text !== 'string') {
      return Response.json({ error: 'The pasted module must be plain text.' }, { status: 400 });
    }
    return Response.json({ extractedText: (text || '').trim().slice(0, MAX_TEXT_CHARS) });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('parse-module error:', error);
    return Response.json({ error: 'The module could not be read, so please try again.' }, { status: 500 });
  }
}
