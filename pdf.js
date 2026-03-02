import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import * as form02 from './data/form02.js';
import * as form08 from './data/form08.js';

const FORMS = { form02, form08 };

export async function generarPDF(datos, formKey) {
  const form = FORMS[formKey];
  
  if (!form) {
    const error = new Error(`Formulario "${formKey}" no válido`);
    error.statusCode = 400;
    throw error;
  }

  try {
    const outputName = `${formKey}_${Date.now()}.pdf`;
    const outputPath = path.join(process.cwd(), 'output', outputName);
    const outputDir = path.dirname(outputPath);
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    console.log(`Generando PDF ${formKey}`);

    // Multipage PDF (2 hojas)
    if (form.hoja1 && form.hoja2) {
      const hoja1Path = path.join(process.cwd(), 'templates', form.hoja1.template);
      const hoja2Path = path.join(process.cwd(), 'templates', form.hoja2.template);

      if (!fs.existsSync(hoja1Path) || !fs.existsSync(hoja2Path)) {
        const missing = !fs.existsSync(hoja1Path) ? form.hoja1.template : form.hoja2.template;
        const error = new Error(`Template no encontrado: ${missing}`);
        error.statusCode = 500;
        throw error;
      }

      const doc1 = await PDFDocument.load(fs.readFileSync(hoja1Path));
      const doc2 = await PDFDocument.load(fs.readFileSync(hoja2Path));
      const outPdf = await PDFDocument.create();

      const [page1] = await outPdf.copyPages(doc1, [0]);
      const [page2] = await outPdf.copyPages(doc2, [0]);
      outPdf.addPage(page1);
      outPdf.addPage(page2);

      drawFieldsOnPage(page1, form.hoja1.coords, datos);
      drawFieldsOnPage(page2, form.hoja2.coords, datos);

      fs.writeFileSync(outputPath, await outPdf.save());
      console.log(`PDF generado (2 páginas): ${outputName}`);
      return outputName;
    }

    // Single page PDF
    if (form.template && form.coords) {
      const pdfPath = path.join(process.cwd(), 'templates', form.template);
      if (!fs.existsSync(pdfPath)) {
        const error = new Error(`Template no encontrado: ${form.template}`);
        error.statusCode = 500;
        throw error;
      }

      const pdfDoc = await PDFDocument.load(fs.readFileSync(pdfPath));
      const page = pdfDoc.getPages()[0];

      drawFieldsOnPage(page, form.coords, datos);

      fs.writeFileSync(outputPath, await pdfDoc.save());
      console.log(`PDF generado: ${outputName}`);
      return outputName;
    }

    throw new Error(`Definición de formulario inválida: ${formKey}`);
  } catch (error) {
    console.error(`Error en generarPDF:`, error);
    throw error;
  }
}

function drawFieldsOnPage(page, coords, datos) {
  if (!coords || Object.keys(coords).length === 0) return;

  for (const [fieldName, coord] of Object.entries(coords)) {
    if (!coord || typeof coord !== 'object') continue;

    // Coordenada simple {x, y}
    if (typeof coord.x === 'number' && typeof coord.y === 'number') {
      const value = datos[fieldName];
      if (value != null && value !== '' && value !== undefined) {
        try {
          page.drawText(String(value), { x: coord.x, y: coord.y, size: 9 });
        } catch (err) {
          console.error(`Error dibujando ${fieldName}:`, err.message);
        }
      }
    } 
    // Mapa de opciones {OPCION1: {x,y}, OPCION2: {x,y}}
    else if (typeof coord === 'object' && !('x' in coord)) {
      const value = String(datos[fieldName] || '').toUpperCase();
      const optionCoord = coord[value];

      if (optionCoord && typeof optionCoord.x === 'number') {
        try {
          page.drawText('X', { x: optionCoord.x, y: optionCoord.y, size: 12 });
        } catch (err) {
          console.error(`Error dibujando checkbox ${fieldName}:`, err.message);
        }
      }
    }
  }
}
