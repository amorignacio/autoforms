import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { logger } from './logger.js';

import * as form04 from './data/form04.js';
import * as form08 from './data/form08.js';

const FORMS = {
  form04,
  form08
};

/**
 * Generate PDF from template and data
 * @param {Object} datos - Form data
 * @param {string} formKey - Form type identifier
 * @returns {Promise<string>} Generated PDF filename
 * @throws {Error} If form is invalid or PDF generation fails
 */
export async function generarPDF(datos, formKey) {
  const form = FORMS[formKey];
  
  if (!form) {
    const error = new Error(`Formulario "${formKey}" no válido`);
    error.statusCode = 400;
    throw error;
  }

  try {
    const pdfPath = path.join(process.cwd(), 'templates', form.template);
    
    // Verify template exists
    if (!fs.existsSync(pdfPath)) {
      const error = new Error(`Template de formulario no encontrado: ${form.template}`);
      error.statusCode = 500;
      throw error;
    }

    const pdfBytes = fs.readFileSync(pdfPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const page = pdfDoc.getPages()[0];

    const { coords } = form;

    // Draw vehicle data
    drawVehicleData(page, datos.vehiculo, coords);

    // Draw form-specific data
    if (coords.vendedor) {
      drawPersonData(page, coords, datos);
    }

    // Save PDF
    const outputName = `${formKey}_${Date.now()}.pdf`;
    const outputPath = path.join(process.cwd(), 'output', outputName);

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    fs.writeFileSync(outputPath, await pdfDoc.save());
    logger.info(`PDF generado: ${outputName}`);
    
    return outputName;
  } catch (error) {
    logger.error(`Error generando PDF: ${formKey}`, { message: error.message });
    throw error;
  }
}

// Draw vehicle information on PDF
function drawVehicleData(page, vehiculo, coords) {
  if (!vehiculo || !coords.vehiculo) return;

  const drawText = (text, coord) => {
    if (text && coord) {
      page.drawText(text, {
        ...coord,
        size: 8,  // 👈 FONT SIZE - Change here
        // font: helveticaFont
      });
    }
  };

  drawText(vehiculo.patente, coords.vehiculo.patente);
  drawText(vehiculo.chasis, coords.vehiculo.chasis);
  drawText(vehiculo.motor, coords.vehiculo.motor);
}

// Draw person data (seller, buyer, spouse) on PDF
function drawPersonData(page, coords, datos) {
  const roles = [
    { key: 'vendedor', data: datos.vendedor },
    { key: 'comprador', data: datos.comprador },
    { key: 'conyuge', data: datos.conyuge }
  ];

  roles.forEach(({ key, data }) => {
    if (data && coords[key]) {
      drawIndividualPerson(page, coords[key], data);
    }
  });
}

// Draw individual person information
function drawIndividualPerson(page, coordsPerson, data) {
  const drawText = (text, coord) => {
    if (text && coord) {
      page.drawText(text, {
        ...coord,
        size: 8,  // 👈 FONT SIZE - Change here
        // font: helveticaFont
      });
    }
  };

  drawText(data.nombre, coordsPerson.nombre);
  drawText(data.dni, coordsPerson.dni);
  drawText(data.cuil, coordsPerson.cuil);
  drawText(data.domicilio, coordsPerson.domicilio);

  if (data.estadoCivil && coordsPerson.estadoCivil) {
    const estadoCivilKey = data.estadoCivil.toUpperCase();
    const coordEstadoCivil = coordsPerson.estadoCivil[estadoCivilKey];
    if (coordEstadoCivil) {
      page.drawText('X', {
        ...coordEstadoCivil,
        size: 8  // 👈 FONT SIZE for checkbox mark
      });
    }
  }
}