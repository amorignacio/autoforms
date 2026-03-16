# AutoForms v2.0 - Resumen del Proyecto

## Propósito
Sistema web para rellenar formularios PDF de forma visual. Pensado para uso interno (EPEC), permite definir plantillas con campos posicionados sobre PDFs y luego completarlos para generar documentos de salida en PDF o Word.

## Stack Tecnológico
- **Backend:** Node.js + Express
- **Base de datos:** SQLite (better-sqlite3) - archivo `autoforms.db`
- **Generación PDF:** pdf-lib (escritura de texto sobre PDFs)
- **Generación Word:** docx (posicionamiento absoluto con frames)
- **Renderizado PDF a imagen:** pdf-to-img (para fondos en Word)
- **Visor PDF frontend:** pdf.js (CDN)
- **Frontend:** Vanilla JS SPA, sin framework

## Arquitectura de Archivos

```
autoforms v2.0/
├── server.js                  # Express server, rutas API, multer para uploads
├── services/
│   ├── database.js            # SQLite: tablas templates + template_fields
│   ├── pdf-generator.js       # Generación de PDFs (template y particular)
│   └── word-generator.js      # Generación de Word/DOCX (template y particular)
├── package.json
├── autoforms.db               # Base de datos SQLite
├── uploads/                   # PDFs base subidos por el usuario
├── public/
│   ├── index.html             # SPA - toda la UI
│   ├── js/app.js              # Lógica frontend completa
│   └── css/styles.css         # Estilos
└── doc/
    ├── resumen.md             # Este archivo
    └── roadmap.md             # Camino recorrido y próximos pasos
```

## Modos de Uso

### 1. Plantillas (Templates)
Flujo completo para formularios recurrentes:
1. **Crear plantilla:** Subir PDF base, darle nombre y tamaño de página
2. **Editar campos:** Editor visual donde se hace click sobre el PDF para posicionar campos (nombre, tipo, fuente, tamaño, coordenadas X/Y)
3. **Rellenar:** Formulario con los campos definidos, se completan los valores
4. **PDF de fondo alternativo:** Opcionalmente cargar un PDF diferente al base (para documentos con ID único impreso)
5. **Descargar:** Genera PDF o Word con los datos posicionados sobre el formulario

### 2. Particulares
Para documentos únicos sin plantilla previa:
1. Subir cualquier PDF
2. Click sobre el documento para escribir texto en posiciones arbitrarias
3. Descargar el resultado en PDF o Word

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/templates` | Listar plantillas |
| GET | `/api/templates/:id` | Obtener plantilla con campos |
| POST | `/api/templates` | Crear plantilla (multipart: pdf + name) |
| PUT | `/api/templates/:id` | Actualizar nombre/tamaño |
| DELETE | `/api/templates/:id` | Eliminar plantilla y PDF |
| POST | `/api/templates/:id/fields` | Guardar campos del template |
| POST | `/api/templates/:id/generate` | Generar PDF/Word (JSON o multipart con PDF alternativo) |
| POST | `/api/particulares/generate` | Generar PDF/Word particular |
| GET | `/api/uploads/:filename` | Servir PDFs para el visor |

## Formatos de Salida

### PDF
- Usa pdf-lib para escribir texto directamente sobre el PDF base
- Opción "con fondo": escribe sobre el PDF original (o el alternativo si se cargó uno)
- Opción "sin fondo": crea PDF vacío con mismas dimensiones (para imprimir sobre formularios pre-impresos)

### Word (.docx)
- Usa la librería `docx` con posicionamiento absoluto (frames anclados a página)
- Opción "con fondo": renderiza cada página del PDF a imagen PNG (pdf-to-img, scale 2x) y la coloca como imagen flotante detrás del texto
- Opción "sin fondo": solo los textos posicionados, sin imagen de fondo
- Coordenadas convertidas de puntos PDF a twips (x20)

## Detalles Técnicos Importantes

### Coordenadas
- El editor visual usa origen **top-left** (como pantalla)
- pdf-lib usa origen **bottom-left**, se invierte Y: `pdfY = height - field.y - fontSize`
- docx frames usan origen **top-left** anclado a página, no requiere inversión

### Fuentes
- pdf-lib solo soporta 14 fuentes estándar PDF
- Arial/Calibri/Verdana se mapean a Helvetica en PDF
- En Word se usan las fuentes reales (Arial, Calibri, Times New Roman, Courier New)

### Tipos de Campo
- `text`, `number`, `date`, `checkbox` (genera "X"), `cuit`, `currency`
- Constraints: `maxLength`, `required`

### Base de Datos
- `templates`: id, name, pdf_filename, page_size, created_at
- `template_fields`: id, template_id, name, type, page, x, y, font_family, font_size, constraints (JSON)

### UI/UX
- Notificaciones tipo toast (success, error, warning, info) en lugar de window.alert()
- Diálogos de confirmación custom en lugar de window.confirm()
- Ambos integrados con la paleta de colores del sistema (#166D40 base)
