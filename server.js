const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('./services/database');
const { generatePdf, generateParticularPdf } = require('./services/pdf-generator');
const { generateWord, generateParticularWord } = require('./services/word-generator');

const app = express();
const PORT = process.env.PORT || 3000;

// Asegurar que existe la carpeta uploads
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR);
}

// Multer para subir PDFs e imágenes
const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, uniqueName);
  }
});

const uploadPdf = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF'));
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 }
});

// Multer that accepts PDFs and images (for generate endpoint)
const uploadAny = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF, PNG o JPEG'));
    }
  },
  limits: { fileSize: 20 * 1024 * 1024 }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API: Templates ---

app.get('/api/templates', (req, res) => {
  const templates = db.getTemplates();
  res.json(templates);
});

app.get('/api/templates/:id', (req, res) => {
  const template = db.getTemplate(req.params.id);
  if (!template) return res.status(404).json({ error: 'Template no encontrado' });

  const fields = db.getFields(template.id);
  res.json({ ...template, fields });
});

app.post('/api/templates', uploadPdf.single('pdf'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Falta el archivo PDF' });

  const name = req.body.name || req.file.originalname;
  const pageSize = req.body.pageSize || 'A4';
  const id = db.createTemplate(name, req.file.filename, pageSize);

  res.json({ id, name, pdf_filename: req.file.filename, page_size: pageSize });
});

app.put('/api/templates/:id', (req, res) => {
  const template = db.getTemplate(req.params.id);
  if (!template) return res.status(404).json({ error: 'Template no encontrado' });

  db.updateTemplate(req.params.id, req.body.name || template.name, req.body.pageSize || template.page_size);
  res.json({ ok: true });
});

app.delete('/api/templates/:id', (req, res) => {
  const template = db.getTemplate(req.params.id);
  if (!template) return res.status(404).json({ error: 'Template no encontrado' });

  const pdfPath = path.join(UPLOADS_DIR, template.pdf_filename);
  if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);

  db.deleteTemplate(req.params.id);
  res.json({ ok: true });
});

// --- API: Fields ---

app.post('/api/templates/:id/fields', (req, res) => {
  const template = db.getTemplate(req.params.id);
  if (!template) return res.status(404).json({ error: 'Template no encontrado' });

  const fields = req.body.fields;
  if (!Array.isArray(fields)) return res.status(400).json({ error: 'fields debe ser un array' });

  db.saveFields(template.id, fields);
  res.json({ ok: true, count: fields.length });
});

// --- API: Generar documentos ---

// Generar PDF/Word desde template (acepta JSON o multipart con PDF de fondo alternativo + imágenes)
app.post('/api/templates/:id/generate', uploadAny.any(), async (req, res) => {
  try {
    const template = db.getTemplate(req.params.id);
    if (!template) return res.status(404).json({ error: 'Template no encontrado' });

    const fields = db.getFields(template.id);
    const uploadedFiles = req.files || [];

    // Parsear parámetros — req.body.values puede ser string (FormData) u objeto (JSON)
    let values, includeBackground, format;
    values = req.body.values || {};
    if (typeof values === 'string') {
      values = JSON.parse(values);
    }
    // includeBackground puede ser boolean (JSON) o string (FormData)
    includeBackground = req.body.includeBackground;
    if (typeof includeBackground === 'string') {
      includeBackground = includeBackground !== 'false';
    } else {
      includeBackground = includeBackground !== false;
    }
    format = req.body.format || 'pdf';

    // Determinar PDF de fondo
    let pdfSource;
    let pdfSourceIsBuffer = false;
    const customPdfFile = uploadedFiles.find(f => f.fieldname === 'customPdf');

    if (customPdfFile) {
      pdfSource = fs.readFileSync(customPdfFile.path);
      pdfSourceIsBuffer = true;
      fs.unlinkSync(customPdfFile.path);
    } else {
      pdfSource = path.join(UPLOADS_DIR, template.pdf_filename);
      if (!fs.existsSync(pdfSource)) {
        return res.status(404).json({ error: 'Archivo PDF base no encontrado' });
      }
    }

    // Extraer imágenes de los archivos subidos (fieldname = image_<fieldId>)
    const images = {};
    for (const file of uploadedFiles) {
      if (file.fieldname.startsWith('image_')) {
        const fieldId = file.fieldname.replace('image_', '');
        images[fieldId] = fs.readFileSync(file.path);
        fs.unlinkSync(file.path);
      }
    }

    if (format === 'word') {
      const wordBuffer = await generateWord(pdfSource, fields, values, { includeBackground, images });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${template.name}.docx"`);
      res.send(wordBuffer);
    } else {
      const pdfBuffer = await generatePdf(pdfSource, fields, values, { includeBackground, images });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${template.name}.pdf"`);
      res.send(pdfBuffer);
    }
  } catch (err) {
    console.error('Error generando documento:', err);
    res.status(500).json({ error: 'Error generando documento' });
  }
});

// --- API: Particulares ---

app.post('/api/particulares/generate', uploadPdf.single('pdf'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Falta el archivo PDF' });

    const entries = JSON.parse(req.body.entries || '[]');
    const includeBackground = req.body.includeBackground !== 'false';
    const format = req.body.format || 'pdf';

    const pdfBuffer = fs.readFileSync(req.file.path);

    if (format === 'word') {
      const result = await generateParticularWord(pdfBuffer, entries, { includeBackground });
      fs.unlinkSync(req.file.path);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', 'attachment; filename="particular-output.docx"');
      res.send(result);
    } else {
      const result = await generateParticularPdf(pdfBuffer, entries, { includeBackground });
      fs.unlinkSync(req.file.path);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="particular-output.pdf"');
      res.send(result);
    }
  } catch (err) {
    console.error('Error generando documento particular:', err);
    res.status(500).json({ error: 'Error generando documento particular' });
  }
});

// Servir PDFs de templates para el visor
app.get('/api/uploads/:filename', (req, res) => {
  const filename = req.params.filename.replace(/[^a-zA-Z0-9._-]/g, '');
  const filePath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Archivo no encontrado' });
  res.setHeader('Content-Type', 'application/pdf');
  res.sendFile(filePath);
});

app.listen(PORT, () => {
  console.log(`AutoForms corriendo en http://localhost:${PORT}`);
});
