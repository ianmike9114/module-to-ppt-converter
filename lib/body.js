// Reads a request body with a hard byte cap, stopping as soon as it is passed,
// so a route never buffers more than it allows even when Content-Length is
// missing or wrong. Vercel itself rejects bodies over 4.5 MB.
const BODY_LIMITS = {
  login: 1024,
  generateModule: 1024 * 1024,
  generateImages: 256 * 1024,
  buildPptx: 4.5 * 1000 * 1000,
  upload: 4.5 * 1000 * 1000,
};

class BodyError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function tooLarge() {
  return new BodyError(413, 'That is too large for this app to process. Try a smaller file or shorter text.');
}

async function readBody(request, maxBytes) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw tooLarge();
  if (!request.body) return Buffer.alloc(0);

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

async function readJson(request, maxBytes) {
  const buffer = await readBody(request, maxBytes);
  let parsed;
  try {
    parsed = JSON.parse(buffer.toString('utf-8'));
  } catch {
    throw new BodyError(400, 'Request body must be valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new BodyError(400, 'Request body must be a JSON object.');
  }
  return parsed;
}

function bodyErrorResponse(error) {
  return error instanceof BodyError ? Response.json({ error: error.message }, { status: error.status }) : null;
}

module.exports = { BODY_LIMITS, BodyError, readBody, readJson, bodyErrorResponse };
