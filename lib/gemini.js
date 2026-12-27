// Lesson pictures through the Gemini REST API. Every picture is best-effort:
// a missing one is reported with a reason and the deck still builds.
// There is no default model on purpose: current image models may cost money,
// so nothing is called until GEMINI_IMAGE_MODEL is set.
const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';
const IMAGE_TIMEOUT_MS = 25000;
// The route has 60 s on Vercel, however many pictures were asked for.
const TOTAL_BUDGET_MS = 50000;

function isImageGenerationEnabled(env = process.env) {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_IMAGE_MODEL);
}

// Returns { image } or { image: null, reason: 'quota' | 'failed' }.
async function generateImage(prompt, env, timeoutMs) {
  const failed = { image: null, reason: 'failed' };
  if (!prompt.trim()) return failed;

  try {
    const response = await fetch(`${API_ROOT}/${encodeURIComponent(env.GEMINI_IMAGE_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `A clean, classroom-appropriate illustration: ${prompt}` }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      console.error('Gemini image error:', response.status, (await response.text()).slice(0, 500));
      return response.status === 429 ? { image: null, reason: 'quota' } : failed;
    }

    const parts = (await response.json()).candidates?.[0]?.content?.parts || [];
    const data = parts.find((part) => part.inlineData?.data)?.inlineData;
    if (!data) return failed;
    return { image: { base64: data.data, mimeType: data.mimeType || 'image/png' } };
  } catch (error) {
    console.error('Gemini image error:', error.message);
    return failed;
  }
}

// days: [{ day, imagePrompt }]. Returns { images, errors: [{ day, reason }] }.
async function generateImagesForDays(days, env = process.env, { timeoutMs = IMAGE_TIMEOUT_MS, budgetMs = TOTAL_BUDGET_MS } = {}) {
  const images = [];
  const errors = [];
  const deadline = Date.now() + budgetMs;
  let stopped = isImageGenerationEnabled(env) ? null : 'disabled';

  // Sequential: the free-tier limit is per minute, and after a quota error
  // there is no point asking again.
  for (const { day, imagePrompt } of days) {
    const left = deadline - Date.now();
    let result = { image: null, reason: stopped || 'failed' };
    if (!stopped && left > 0) result = await generateImage(imagePrompt, env, Math.min(timeoutMs, left));
    if (result.reason === 'quota') stopped = 'quota';
    images.push(result.image);
    if (!result.image) errors.push({ day, reason: result.reason });
  }
  return { images, errors };
}

module.exports = { generateImagesForDays, isImageGenerationEnabled };
