const { PDFDocument } = require('pdf-lib');
const {
  Document, Packer, Paragraph, TextRun, ImageRun,
  FrameAnchorType, HeightRule, SectionType,
  HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
} = require('docx');
const fs = require('fs');

// Mapeo de fuentes a docx
const DOCX_FONT_MAP = {
  'Helvetica': 'Arial',
  'Arial': 'Arial',
  'Calibri': 'Calibri',
  'Verdana': 'Verdana',
  'TimesRoman': 'Times New Roman',
  'Courier': 'Courier New',
};

// 1 PDF point = 20 twips, 1 PDF point = 12700 EMU
const PT_TO_TWIPS = 20;

// Approximate average character widths at 1pt (for word-wrapping estimation)
const AVG_CHAR_WIDTH = {
  'Helvetica': 0.52, 'Arial': 0.52, 'Calibri': 0.46,
  'Verdana': 0.58, 'TimesRoman': 0.45, 'Courier': 0.60,
};

/**
 * Approximate word-wrap for Word generator (no exact font metrics available).
 * Uses average character widths to estimate line breaks.
 */
function approxWrapText(text, fontFamily, fontSize, maxWidthPt) {
  const avgWidth = (AVG_CHAR_WIDTH[fontFamily] || 0.50) * fontSize;
  const maxChars = Math.max(10, Math.floor(maxWidthPt / avgWidth));

  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') { lines.push(''); continue; }
    const words = para.split(/\s+/).filter(w => w.length > 0);
    if (words.length === 0) { lines.push(''); continue; }

    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = currentLine + ' ' + words[i];
      if (test.length > maxChars) {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = test;
      }
    }
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Renderiza páginas de un PDF a imágenes PNG.
 */
async function renderPdfToImages(pdfSource) {
  const { pdf } = await import('pdf-to-img');
  const doc = await pdf(pdfSource, { scale: 2 });
  const images = [];
  for await (const image of doc) {
    images.push(image);
  }
  return images;
}

/**
 * Crea los children de una sección Word para una página:
 * imagen de fondo (opcional) + textos/imágenes con posicionamiento absoluto (frames).
 */
function buildWordPageChildren(pageImage, textItems, pdfWidth, pdfHeight) {
  const children = [];

  // Imagen de fondo flotante detrás del texto
  if (pageImage) {
    const imgWidthPx = Math.round(pdfWidth * (96 / 72));
    const imgHeightPx = Math.round(pdfHeight * (96 / 72));
    children.push(new Paragraph({
      children: [
        new ImageRun({
          data: pageImage,
          transformation: { width: imgWidthPx, height: imgHeightPx },
          floating: {
            horizontalPosition: {
              relative: HorizontalPositionRelativeFrom.PAGE,
              offset: 0,
            },
            verticalPosition: {
              relative: VerticalPositionRelativeFrom.PAGE,
              offset: 0,
            },
            wrap: { type: TextWrappingType.NONE },
            behindDocument: true,
          },
        }),
      ],
    }));
  }

  // Items posicionados con frames absolutos
  for (const item of textItems) {
    const xTwips = Math.round(item.x * PT_TO_TWIPS);
    const yTwips = Math.round(item.y * PT_TO_TWIPS);

    if (item.type === 'image' && item.imageBuffer) {
      // Image field
      const fw = item.width || 100;
      const fh = item.height || 50;
      const widthTwips = Math.round(fw * PT_TO_TWIPS);
      const heightTwips = Math.round(fh * PT_TO_TWIPS);
      // Convert PDF points to pixels (96 DPI)
      const imgWidthPx = Math.round(fw * (96 / 72));
      const imgHeightPx = Math.round(fh * (96 / 72));

      children.push(new Paragraph({
        frame: {
          position: { x: xTwips, y: yTwips },
          width: widthTwips,
          height: heightTwips,
          rule: HeightRule.ATLEAST,
          anchor: {
            horizontal: FrameAnchorType.PAGE,
            vertical: FrameAnchorType.PAGE,
          },
        },
        children: [
          new ImageRun({
            data: item.imageBuffer,
            transformation: { width: imgWidthPx, height: imgHeightPx },
          }),
        ],
      }));
    } else if (item.type === 'textarea' && item.width > 0 && item.height > 0) {
      // Textarea field with explicit dimensions and word-wrapping
      const fontName = DOCX_FONT_MAP[item.fontFamily] || 'Arial';
      const fontSize = item.fontSize || 12;
      const widthTwips = Math.round(item.width * PT_TO_TWIPS);
      const heightTwips = Math.round(item.height * PT_TO_TWIPS);

      // Pre-wrap text into lines (frame auto-wrap may not work in all renderers)
      const lines = approxWrapText(item.text, item.fontFamily || 'Helvetica', fontSize, item.width);
      const textChildren = [];
      for (let i = 0; i < lines.length; i++) {
        if (i > 0) {
          textChildren.push(new TextRun({ break: 1, font: fontName, size: fontSize * 2 }));
        }
        textChildren.push(new TextRun({
          text: lines[i],
          font: fontName,
          size: fontSize * 2,
        }));
      }

      children.push(new Paragraph({
        frame: {
          position: { x: xTwips, y: yTwips },
          width: widthTwips,
          height: heightTwips,
          rule: HeightRule.ATLEAST,
          anchor: {
            horizontal: FrameAnchorType.PAGE,
            vertical: FrameAnchorType.PAGE,
          },
        },
        children: textChildren,
      }));
    } else {
      // Simple text
      const fontName = DOCX_FONT_MAP[item.fontFamily] || 'Arial';
      const fontSize = item.fontSize || 12;
      const widthTwips = Math.round((pdfWidth - item.x) * PT_TO_TWIPS);
      const heightTwips = Math.round(fontSize * PT_TO_TWIPS * 1.5);

      children.push(new Paragraph({
        frame: {
          position: { x: xTwips, y: yTwips },
          width: widthTwips,
          height: heightTwips,
          rule: HeightRule.ATLEAST,
          anchor: {
            horizontal: FrameAnchorType.PAGE,
            vertical: FrameAnchorType.PAGE,
          },
        },
        children: [
          new TextRun({
            text: item.text,
            font: fontName,
            size: fontSize * 2,
          }),
        ],
      }));
    }
  }

  if (children.length === 0) {
    children.push(new Paragraph({ children: [] }));
  }

  return children;
}

/**
 * Crea secciones Word a partir de páginas PDF, campos y opcionalmente imágenes de fondo.
 */
function buildWordSections(srcPages, fieldsByPage, pageImages, includeBackground) {
  const sections = [];
  for (let pageIdx = 0; pageIdx < srcPages.length; pageIdx++) {
    const pageNum = pageIdx + 1;
    const { width: pdfWidth, height: pdfHeight } = srcPages[pageIdx].getSize();
    const pageWidthTwips = Math.round(pdfWidth * PT_TO_TWIPS);
    const pageHeightTwips = Math.round(pdfHeight * PT_TO_TWIPS);

    const textItems = fieldsByPage[pageNum] || [];
    const pageImage = includeBackground ? pageImages[pageIdx] : null;

    sections.push({
      properties: {
        ...(pageIdx > 0 ? { type: SectionType.NEXT_PAGE } : {}),
        page: {
          size: { width: pageWidthTwips, height: pageHeightTwips },
          margin: { top: 0, bottom: 0, left: 0, right: 0 },
        },
      },
      children: buildWordPageChildren(pageImage, textItems, pdfWidth, pdfHeight),
    });
  }
  return sections;
}

/**
 * Genera un Word (.docx) desde un template con posicionamiento absoluto.
 * @param {Object} options - { includeBackground, images: { fieldId: Buffer } }
 */
async function generateWord(pdfSource, fields, values, options = {}) {
  const { includeBackground = true, images = {} } = options;

  const existingPdfBytes = Buffer.isBuffer(pdfSource) ? pdfSource : fs.readFileSync(pdfSource);
  const srcDoc = await PDFDocument.load(existingPdfBytes);
  const srcPages = srcDoc.getPages();

  let pageImages = [];
  if (includeBackground) {
    pageImages = await renderPdfToImages(existingPdfBytes);
  }

  // Agrupar campos por página (multi-posición)
  const fieldsByPage = {};

  for (const field of fields) {
    const positions = (field.positions && field.positions.length > 0)
      ? field.positions
      : [{ page: field.page || 1, x: field.x, y: field.y }];

    if (field.type === 'image') {
      const imgBuffer = images[field.id] || images[field.name];
      if (!imgBuffer) continue;

      for (const pos of positions) {
        const page = pos.page || 1;
        if (!fieldsByPage[page]) fieldsByPage[page] = [];
        fieldsByPage[page].push({
          type: 'image',
          imageBuffer: imgBuffer,
          x: pos.x,
          y: pos.y,
          width: field.width || 100,
          height: field.height || 50,
        });
      }
    } else {
      const value = values[field.id] || values[field.name];
      if (value === undefined || value === null || value === '') continue;

      for (const pos of positions) {
        const page = pos.page || 1;
        if (!fieldsByPage[page]) fieldsByPage[page] = [];
        fieldsByPage[page].push({
          type: field.type || 'text',
          text: String(value),
          x: pos.x,
          y: pos.y,
          fontFamily: field.font_family || 'Helvetica',
          fontSize: field.font_size || 12,
          width: field.width || 0,
          height: field.height || 0,
        });
      }
    }
  }

  const sections = buildWordSections(srcPages, fieldsByPage, pageImages, includeBackground);
  const doc = new Document({ sections });
  return await Packer.toBuffer(doc);
}

/**
 * Genera un Word particular con posicionamiento absoluto.
 */
async function generateParticularWord(pdfBuffer, entries, options = {}) {
  const { includeBackground = true } = options;

  const srcDoc = await PDFDocument.load(pdfBuffer);
  const srcPages = srcDoc.getPages();

  let pageImages = [];
  if (includeBackground) {
    pageImages = await renderPdfToImages(pdfBuffer);
  }

  // Agrupar entries por página
  const entriesByPage = {};
  for (const entry of entries) {
    if (!entry.text) continue;
    const page = entry.page || 1;
    if (!entriesByPage[page]) entriesByPage[page] = [];
    entriesByPage[page].push({
      text: String(entry.text),
      x: entry.x,
      y: entry.y,
      fontFamily: entry.fontFamily || 'Helvetica',
      fontSize: entry.fontSize || 12,
    });
  }

  const sections = buildWordSections(srcPages, entriesByPage, pageImages, includeBackground);
  const doc = new Document({ sections });
  return await Packer.toBuffer(doc);
}

module.exports = { generateWord, generateParticularWord };
