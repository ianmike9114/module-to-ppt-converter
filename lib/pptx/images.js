// Pixel size of a PNG, GIF or JPEG, so pictures are placed without stretching.
function imageSize(buffer) {
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer.length > 10 && buffer.toString('latin1', 0, 4) === 'GIF8') {
    return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
  }
  if (buffer.length > 4 && buffer.readUInt16BE(0) === 0xffd8) {
    let at = 2;
    while (at + 9 < buffer.length && buffer[at] === 0xff) {
      const marker = buffer[at + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buffer.readUInt16BE(at + 7), height: buffer.readUInt16BE(at + 5) };
      }
      at += 2 + buffer.readUInt16BE(at + 2);
    }
  }
  return null;
}

// A usable picture from the request, or null.
function readImage(image) {
  if (!image || !/^image\/(png|jpeg|gif)$/.test(image.mimeType) || typeof image.base64 !== 'string') return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(image.base64)) return null;
  const size = imageSize(Buffer.from(image.base64, 'base64'));
  if (!size || !size.width || !size.height) return null;
  return { data: `${image.mimeType};base64,${image.base64}`, ...size };
}

// The largest rectangle with the picture's proportions, centred in the box.
function contain({ width, height }, box) {
  const scale = Math.min(box.w / width, box.h / height);
  const w = width * scale;
  const h = height * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

module.exports = { imageSize, readImage, contain };
