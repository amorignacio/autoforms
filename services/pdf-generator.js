const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const fs = require('fs');

// Mapeo de nombres de fuente a StandardFonts de pdf-lib
const FONT_MAP = {
  'Helvetica': StandardFonts.Helvetica,
  'Arial': StandardFonts.Helvetica,
  'Calibri': StandardFonts.Helvetica,
  'Verdana': StandardFonts.Helvetica,
  'TimesRoman': StandardFonts.TimesRoman,
  'Courier': StandardFonts.Courier,
};

/**
 * Word-wrap text into lines that fit within maxWidth.
 * Splits on explicit \n first, then wraps each paragraph by words.
 * Falls back to character-level breaking for words longer than maxWidth.
 */
function wrapText(text, font, fontSize, maxWidth) {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/).filter(w => w.length > 0);
    if (words.length === 0) { lines.push(''); continue; }

    let currentLine = words[0];

    // If first word already exceeds maxWidth, break it by character
    if (font.widthOfTextAtSize(currentLine, fontSize) > maxWidth) {
      const broken = breakWord(currentLine, font, fontSize, maxWidth);
      for (let b = 0; b < broken.length - 1; b++) lines.push(broken[b]);
      currentLine = broken[broken.length - 1];
    }

    for (let i = 1; i < words.length; i++) {
      const testLine = currentLine + ' ' + words[i];
      if (font.widthOfTextAtSize(testLine, fontSize) <= maxWidth) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
        // Break long word by character if needed
        if (font.widthOfTextAtSize(currentLine, fontSize) > maxWidth) {
          const broken = breakWord(currentLine, font, fontSize, maxWidth);
          for (let b = 0; b < broken.length - 1; b++) lines.push(broken[b]);
          currentLine = broken[broken.length - 1];
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  return lines;
}

/**
 * Break a single word into chunks that fit within maxWidth.
 */
function breakWord(word, font, fontSize, maxWidth) {
  const chunks = [];
  let start = 0;
  while (start < word.length) {
    let end = start + 1;
    while (end <= word.length && font.widthOfTextAtSize(word.substring(start, end), fontSize) <= maxWidth) {
      end++;
    }
    // Back up one if we overshot (unless we haven't made progress)
    if (end > start + 1 && font.widthOfTextAtSize(word.substring(start, end), fontSize) > maxWidth) {
      end--;
    }
    chunks.push(word.substring(start, end));
    start = end;
  }
  return chunks;
}

/**
 * Detect image type from buffer magic bytes.
 * Returns 'png', 'jpeg', or null.
 */
function detectImageType(buffer) {
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
    return 'png';
  }
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) {
    return 'jpeg';
  }
  return null;
}

/**
 * Genera un PDF con los campos rellenados.
 * @param {string|Buffer} pdfSource - Ruta o buffer del PDF base
 * @param {Array} fields - Campos con coordenadas del template
 * @param {Object} values - Valores ingresados por el usuario { fieldId: value }
 * @param {Object} options - { includeBackground: true, images: { fieldId: Buffer } }
 * @returns {Buffer} PDF generado
 */
async function generatePdf(pdfSource, fields, values, options = {}) {
  const { includeBackground = true, images = {} } = options;

  const existingPdfBytes = Buffer.isBuffer(pdfSource) ? pdfSource : fs.readFileSync(pdfSource);
  let pdfDoc;

  if (includeBackground) {
    pdfDoc = await PDFDocument.load(existingPdfBytes);
  } else {
    const srcDoc = await PDFDocument.load(existingPdfBytes);
    pdfDoc = await PDFDocument.create();
    const srcPages = srcDoc.getPages();
    for (const srcPage of srcPages) {
      const { width, height } = srcPage.getSize();
      pdfDoc.addPage([width, height]);
    }
  }

  // Embeber fuentes
  const embeddedFonts = {};
  for (const [name, stdFont] of Object.entries(FONT_MAP)) {
    embeddedFonts[name] = await pdfDoc.embedFont(stdFont);
  }

  const pages = pdfDoc.getPages();

  for (const field of fields) {
    // Determine positions array (with fallback to legacy)
    const positions = (field.positions && field.positions.length > 0)
      ? field.positions
      : [{ page: field.page || 1, x: field.x, y: field.y }];

    if (field.type === 'image') {
      // Image field
      const imgBuffer = images[field.id] || images[field.name];
      if (!imgBuffer) continue;

      const imgType = detectImageType(imgBuffer);
      if (!imgType) continue;

      const embeddedImage = imgType === 'png'
        ? await pdfDoc.embedPng(imgBuffer)
        : await pdfDoc.embedJpg(imgBuffer);

      const fw = field.width || 100;
      const fh = field.height || 50;

      // Scale to fit bounding box
      const imgDims = embeddedImage.scale(1);
      const scaleX = fw / imgDims.width;
      const scaleY = fh / imgDims.height;
      const scale = Math.min(scaleX, scaleY);
      const drawW = imgDims.width * scale;
      const drawH = imgDims.height * scale;

      for (const pos of positions) {
        const pageIndex = (pos.page || 1) - 1;
        if (pageIndex >= pages.length) continue;
        const page = pages[pageIndex];
        const { height } = page.getSize();
        // Y: top-left origin -> bottom-left origin, place at top of bounding box
        const pdfY = height - pos.y - drawH;

        page.drawImage(embeddedImage, {
          x: pos.x,
          y: pdfY,
          width: drawW,
          height: drawH,
        });
      }
    } else {
      // Text-based field (text, textarea, number, date, etc.)
      const value = values[field.id] || values[field.name];
      if (value === undefined || value === null || value === '') continue;

      const fontKey = field.font_family || 'Helvetica';
      const font = embeddedFonts[fontKey] || embeddedFonts['Helvetica'];
      const fontSize = field.font_size || 12;
      const textValue = String(value);

      if (field.type === 'textarea' && field.width > 0 && field.height > 0) {
        // Textarea: wrap text and draw line by line within bounding box
        const lines = wrapText(textValue, font, fontSize, field.width);
        const lineHeight = fontSize * 1.2;
        const maxLines = Math.floor(field.height / lineHeight);

        for (const pos of positions) {
          const pageIndex = (pos.page || 1) - 1;
          if (pageIndex >= pages.length) continue;
          const page = pages[pageIndex];
          const { height } = page.getSize();

          for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
            const pdfY = height - pos.y - fontSize - (i * lineHeight);
            page.drawText(lines[i], {
              x: pos.x,
              y: pdfY,
              size: fontSize,
              font: font,
              color: rgb(0, 0, 0),
            });
          }
        }
      } else {
        // Simple text: draw at each position
        for (const pos of positions) {
          const pageIndex = (pos.page || 1) - 1;
          if (pageIndex >= pages.length) continue;
          const page = pages[pageIndex];
          const { height } = page.getSize();
          const pdfY = height - pos.y - fontSize;

          page.drawText(textValue, {
            x: pos.x,
            y: pdfY,
            size: fontSize,
            font: font,
            color: rgb(0, 0, 0),
          });
        }
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

/**
 * Genera un PDF particular: escribe textos en posiciones arbitrarias sobre un PDF.
 */
async function generateParticularPdf(pdfBuffer, entries, options = {}) {
  const { includeBackground = true } = options;

  let pdfDoc;

  if (includeBackground) {
    pdfDoc = await PDFDocument.load(pdfBuffer);
  } else {
    const srcDoc = await PDFDocument.load(pdfBuffer);
    pdfDoc = await PDFDocument.create();
    for (const srcPage of srcDoc.getPages()) {
      const { width, height } = srcPage.getSize();
      pdfDoc.addPage([width, height]);
    }
  }

  const embeddedFonts = {};
  for (const [name, stdFont] of Object.entries(FONT_MAP)) {
    embeddedFonts[name] = await pdfDoc.embedFont(stdFont);
  }

  const pages = pdfDoc.getPages();

  for (const entry of entries) {
    if (!entry.text) continue;
    const pageIndex = (entry.page || 1) - 1;
    if (pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const { height } = page.getSize();

    const fontKey = entry.fontFamily || 'Helvetica';
    const font = embeddedFonts[fontKey] || embeddedFonts['Helvetica'];
    const fontSize = entry.fontSize || 12;

    const pdfY = height - entry.y - fontSize;

    page.drawText(String(entry.text), {
      x: entry.x,
      y: pdfY,
      size: fontSize,
      font: font,
      color: rgb(0, 0, 0),
    });
  }

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

module.exports = { generatePdf, generateParticularPdf };
