// Gets the day pictures one at a time. A picture that fails never blocks the file.

const MAX_SIDE = 1024;
const STOP_REASONS = ['quota', 'disabled'];

export function fitSize(width, height, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

// Browser only: redraws a picture as a small JPEG so five of them stay under the upload limit.
export async function resizeToJpeg({ base64, mimeType }) {
  const picture = new Image();
  picture.src = `data:${mimeType};base64,${base64}`;
  await picture.decode();
  const canvas = document.createElement('canvas');
  Object.assign(canvas, fitSize(picture.naturalWidth, picture.naturalHeight));
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return { base64: canvas.toDataURL('image/jpeg', 0.85).split(',')[1], mimeType: 'image/jpeg' };
}

export async function makePictures({ days, request, resize = resizeToJpeg, cache = new Map(), onProgress, signal }) {
  const images = days.map(() => null);
  const missing = [];
  let stopReason = null;

  for (const [i, { day, imagePrompt }] of days.entries()) {
    signal?.throwIfAborted();
    if (cache.has(imagePrompt)) {
      images[i] = cache.get(imagePrompt);
      continue;
    }
    if (stopReason) {
      missing.push(day);
      continue;
    }
    onProgress?.(i + 1, days.length);
    try {
      const answer = await request({ day, imagePrompt }, signal);
      const image = answer.images?.[0];
      if (image) {
        images[i] = await resize(image);
        cache.set(imagePrompt, images[i]);
        continue;
      }
      const reason = answer.errors?.[0]?.reason;
      if (STOP_REASONS.includes(reason)) stopReason = reason;
    } catch (error) {
      if (error.name === 'AuthError' || error.name === 'AbortError') throw error;
      if (error.status === 429) stopReason = 'quota';
    }
    missing.push(day);
  }

  return { images, missing, stopReason };
}
