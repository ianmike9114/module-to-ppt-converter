// Plain-text extraction for uploaded modules (.docx, .pdf, .txt), feeding
// "existingContent" in /api/generate-module. Anything else is rejected —
// reading a binary file as utf-8 used to send megabytes of junk to Groq and
// trip its request-size limit.
const mammoth = require('mammoth');
// Require the library file directly: pdf-parse's index.js runs a debug
// self-test (reading a bundled sample PDF) when module.parent is unset, which
// is the case under Next.js bundling.
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

// Notepad and Excel on school PCs may save text as UTF-16 ("Unicode") or in the
// Windows code page ("ANSI"); reading those as UTF-8 loses the ñ or everything.
function decodeText(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return new TextDecoder('utf-16le').decode(buffer);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

async function extractModuleText(fileName, buffer) {
  const name = (fileName || '').toLowerCase();

  if (name.endsWith('.docx')) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return result.value.trim();
    } catch (error) {
      console.error('mammoth error:', error);
      throw new Error('Could not read this Word file. It may be damaged. Save it again as .docx, or paste its text instead.');
    }
  }

  if (name.endsWith('.pdf')) {
    let text;
    try {
      // Copy first: this old pdf.js ignores byteOffset, so a small Buffer that sits
      // inside Node's shared pool is read from the wrong place.
      ({ text } = await pdfParse(new Uint8Array(buffer)));
    } catch (error) {
      console.error('pdf-parse error:', error);
      throw new Error('Could not read this PDF. Try saving the module as .docx, or paste its text instead.');
    }
    text = (text || '').trim();
    if (!text) {
      throw new Error('This PDF has no selectable text (it may be scanned images). Paste the module text instead.');
    }
    return text;
  }

  if (name.endsWith('.txt')) {
    return decodeText(buffer).trim();
  }

  throw new Error('Unsupported file type. Upload a .docx, .pdf, or .txt module, or paste the text.');
}

module.exports = { extractModuleText };
