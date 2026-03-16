# AutoForms v2.0 - Roadmap

## Completado

### v1.0 - Sistema base
- [x] Servidor Express con API REST
- [x] Base de datos SQLite (templates + fields)
- [x] Subida de PDFs con multer
- [x] Editor visual de campos sobre PDF (click para posicionar, drag para mover)
- [x] Formulario de llenado con validación de campos obligatorios
- [x] Generación de PDF con pdf-lib (con/sin fondo)
- [x] Modo particulares (click-and-type sobre cualquier PDF)
- [x] Visor PDF con pdf.js
- [x] Drag & drop para subir PDFs
- [x] Reordenamiento de campos por drag & drop

### v2.0 - Salida Word + Mejoras
- [x] Generación de Word (.docx) con posicionamiento absoluto (frames)
- [x] Soporte de imagen de fondo en Word (PDF renderizado a PNG con pdf-to-img)
- [x] Selector de formato de salida (PDF/Word) en ambos modos
- [x] PDF de fondo alternativo al rellenar (para documentos con ID único impreso)
- [x] Separación de lógica en carpeta `/services` (database, pdf-generator, word-generator)
- [x] Renombramiento de "Ad-hoc" a "Particulares" en todo el sistema
- [x] Sistema de notificaciones toast (reemplaza window.alert)
- [x] Diálogos de confirmación custom (reemplaza window.confirm)
- [x] Documentación del proyecto (`doc/resumen.md`, `doc/roadmap.md`)

## Próximos pasos (ideas)

### Mejoras de usabilidad
- [ ] Previsualización en vivo mientras se completa el formulario
- [ ] Undo/redo en el editor de campos
- [ ] Zoom en modo particulares
- [ ] Guardar borradores de formularios parcialmente completados

### Funcionalidad
- [ ] Llenado por lotes (CSV/Excel -> múltiples PDFs)
- [ ] Duplicar plantillas
- [ ] Exportar/importar configuración de plantillas
- [ ] Historial de documentos generados
- [ ] Campos calculados (fórmulas entre campos)

### Técnico
- [ ] Autenticación de usuarios
- [ ] Tests automatizados
- [ ] Manejo de errores más robusto en frontend
- [ ] Optimización de renderizado PDF a imagen (caching)
