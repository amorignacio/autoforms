import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { generarPDF } from './pdf.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/generar', async (req, res) => {
  try {
    const formKey = req.body.formulario;
    
    if (!formKey || !['form02', 'form08'].includes(formKey)) {
      return res.status(400).json({ error: 'Formulario no especificado o inválido' });
    }

    const archivo = await generarPDF(req.body, formKey);
    const rutaArchivo = path.join(__dirname, 'output', archivo);
    
    res.download(rutaArchivo, archivo, (err) => {
      if (err && err.code !== 'ERR_HTTP_HEADERS_SENT') {
        console.error('Error descargando archivo:', err.message);
      }
    });
  } catch (error) {
    console.error('Error:', error.message);
    res.status(error.statusCode || 500).json({ error: error.message });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.listen(PORT, HOST, () => {
  console.log(`Servidor en http://${HOST}:${PORT}`);
});
