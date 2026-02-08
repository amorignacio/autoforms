import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

import config from './config.js';
import { logger } from './logger.js';
import { MENSAJES_ERROR, ROLES } from './constants.js';
import { validarPatente, validarPersona } from './helpers/validators.js';
import { generarPDF } from './pdf.js';
import { extractFormData, formatPersonData } from './formDataExtractor.js';
import { 
  requestLogger, 
  notFound, 
  errorHandler, 
  asyncHandler 
} from './middleware.js';

// ESM compatibility
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// ============= MIDDLEWARE =============
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, config.paths.public)));
app.use(requestLogger);

// ============= ROUTES =============
// GET / - Serve main form page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, config.paths.public, 'index.html'));
});

// POST /generar - Generate PDF from form data
app.post('/generar', asyncHandler(async (req, res) => {
  try {
    // Validate tieneConyuge field
    if (req.body.tieneConyuge && !['SI', 'NO'].includes(req.body.tieneConyuge)) {
      const error = new Error(MENSAJES_ERROR.TIENECONYUGE_INVALIDO);
      error.statusCode = 400;
      throw error;
    }

    // Extract form data
    const { vehiculo, vendedor, comprador, conyuge } = extractFormData(req.body);

    // Validate vehicle license plate
    if (!validarPatente(vehiculo.patente)) {
      const error = new Error(MENSAJES_ERROR.PATENTE_INVALIDA);
      error.statusCode = 400;
      throw error;
    }

    // Validate seller
    validarPersona({
      rol: ROLES.VENDEDOR,
      nombre: vendedor.nombre,
      apellido: vendedor.apellido,
      dni: vendedor.dni,
      cuil: vendedor.cuil,
      domicilio: vendedor.domicilio,
      estadoCivil: vendedor.estadoCivil
    });

    // Validate buyer
    validarPersona({
      rol: ROLES.COMPRADOR,
      nombre: comprador.nombre,
      apellido: comprador.apellido,
      dni: comprador.dni,
      cuil: comprador.cuil,
      domicilio: comprador.domicilio,
      estadoCivil: comprador.estadoCivil
    });

    // Validate spouse if present
    if (conyuge) {
      validarPersona({
        rol: ROLES.CONYUGE,
        nombre: conyuge.nombre,
        apellido: conyuge.apellido,
        dni: conyuge.dni,
        cuil: conyuge.cuil,
        domicilio: conyuge.domicilio,
        estadoCivil: conyuge.estadoCivil
      });
    }

    // Prepare data for PDF generation
    const datos = {
      vehiculo,
      vendedor: formatPersonData(vendedor),
      comprador: formatPersonData(comprador),
      conyuge: conyuge ? formatPersonData(conyuge) : null
    };

    // Generate PDF
    const formKey = req.body.formulario;
    const archivo = await generarPDF(datos, formKey);

    logger.info(`PDF descargado: ${archivo}`);

    // Send PDF file
    const rutaArchivo = path.join(__dirname, config.paths.output, archivo);
    res.download(rutaArchivo, archivo, (err) => {
      if (err && err.code !== 'ERR_HTTP_HEADERS_SENT') {
        logger.error('Error descargando archivo', { error: err.message });
      }
    });
  } catch (error) {
    // Re-throw to let error handler catch it
    throw error;
  }
}));

// ============= ERROR HANDLING =============
app.use(notFound);
app.use(errorHandler);

// ============= SERVER START =============
const { port, host } = config.server;

app.listen(port, host, () => {
  logger.info(`Servidor iniciado`, {
    url: `http://${host}:${port}`,
    environment: process.env.NODE_ENV || 'development'
  });
});
