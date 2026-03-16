// =============================================
// AutoForms - Frontend
// =============================================

// --- Navigation ---

function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.app-header nav button').forEach(b => b.classList.remove('active'));

  document.getElementById('section-' + name).classList.add('active');
  const navBtn = document.getElementById('nav-' + name);
  if (navBtn) navBtn.classList.add('active');

  if (name === 'home') loadTemplates();
}

function showModal(id) {
  document.getElementById(id).classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

// --- API helpers ---

async function api(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
    throw new Error(err.error || res.statusText);
  }
  return res;
}

async function apiJson(url, options = {}) {
  const res = await api(url, options);
  return res.json();
}

// =============================================
// HOME - Templates list
// =============================================

async function loadTemplates() {
  const grid = document.getElementById('templates-grid');
  try {
    const templates = await apiJson('/api/templates');
    if (templates.length === 0) {
      grid.innerHTML = '<p class="text-muted">No hay plantillas. Crea una nueva para comenzar.</p>';
      return;
    }
    grid.innerHTML = templates.map(t => `
      <div class="template-card">
        <h3>${esc(t.name)}</h3>
        <p class="meta">${t.page_size} &middot; ${new Date(t.created_at).toLocaleDateString('es-AR')}</p>
        <div class="actions">
          <button class="btn btn-primary btn-sm" onclick="openFill(${t.id})">Rellenar</button>
          <button class="btn btn-secondary btn-sm" onclick="openEditor(${t.id})">Editar campos</button>
          <button class="btn btn-danger btn-sm" onclick="deleteTemplateConfirm(${t.id}, '${esc(t.name)}')">&#10008;</button>
        </div>
      </div>
    `).join('');
  } catch (e) {
    grid.innerHTML = '<p class="text-muted">Error cargando plantillas.</p>';
  }
}

function showNewTemplateModal() {
  document.getElementById('new-tpl-name').value = '';
  document.getElementById('new-tpl-file').value = '';
  showModal('modal-new-template');
}

async function createTemplate() {
  const name = document.getElementById('new-tpl-name').value.trim();
  const file = document.getElementById('new-tpl-file').files[0];
  const pageSize = document.getElementById('new-tpl-pagesize').value;

  if (!name) return toastWarning('Ingresa un nombre.');
  if (!file) return toastWarning('Selecciona un archivo PDF.');

  const fd = new FormData();
  fd.append('name', name);
  fd.append('pageSize', pageSize);
  fd.append('pdf', file);

  try {
    const result = await apiJson('/api/templates', { method: 'POST', body: fd });
    closeModal('modal-new-template');
    openEditor(result.id);
  } catch (e) {
    toastError('Error creando plantilla: ' + e.message);
  }
}

async function deleteTemplateConfirm(id, name) {
  const ok = await confirmDialog('Eliminar plantilla', `Estas seguro de eliminar la plantilla "${name}"? Esta accion no se puede deshacer.`);
  if (!ok) return;
  try {
    await api('/api/templates/' + id, { method: 'DELETE' });
    toastSuccess('Plantilla eliminada.');
    loadTemplates();
  } catch (e) {
    toastError('Error: ' + e.message);
  }
}

// =============================================
// EDITOR - Visual field placement
// =============================================

let editorState = {
  templateId: null,
  template: null,
  pdfDoc: null,
  currentPage: 1,
  totalPages: 1,
  fields: [],       // Each field has: { name, type, positions: [{page, x, y}, ...], fontFamily, fontSize, constraints, width, height }
  selectedFieldIndex: -1,
  scale: 1.5,
  dragging: null,
  addPositionMode: false,  // When true, next click adds a position to the selected field
};

async function openEditor(templateId) {
  const template = await apiJson('/api/templates/' + templateId);

  editorState.templateId = templateId;
  editorState.template = template;
  editorState.fields = (template.fields || []).map(f => {
    // Build positions array from server data
    let positions = f.positions;
    if (!positions || !Array.isArray(positions) || positions.length === 0) {
      positions = [{ page: f.page, x: f.x, y: f.y }];
    }
    return {
      name: f.name,
      type: f.type,
      positions: positions,
      fontFamily: f.font_family,
      fontSize: f.font_size,
      constraints: f.constraints || {},
      width: f.width || 0,
      height: f.height || 0,
    };
  });
  editorState.selectedFieldIndex = -1;
  editorState.currentPage = 1;
  editorState.addPositionMode = false;

  document.getElementById('editor-title').textContent = 'Editor: ' + template.name;
  showSection('editor');

  const pdfUrl = '/api/uploads/' + template.pdf_filename;
  editorState.pdfDoc = await pdfjsLib.getDocument(pdfUrl).promise;
  editorState.totalPages = editorState.pdfDoc.numPages;

  editorRender();
  renderFieldList();
  setupEditorOverlay();
}

async function editorRender() {
  const scale = parseFloat(document.getElementById('editor-zoom').value);
  editorState.scale = scale;

  const page = await editorState.pdfDoc.getPage(editorState.currentPage);
  const viewport = page.getViewport({ scale });

  const canvas = document.getElementById('editor-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({ canvasContext: ctx, viewport }).promise;

  const container = document.getElementById('editor-canvas-container');
  container.style.width = viewport.width + 'px';
  container.style.height = viewport.height + 'px';

  document.getElementById('editor-page-info').textContent =
    editorState.currentPage + ' / ' + editorState.totalPages;

  renderFieldMarkers();
}

function editorPrevPage() {
  if (editorState.currentPage > 1) {
    editorState.currentPage--;
    editorRender();
  }
}

function editorNextPage() {
  if (editorState.currentPage < editorState.totalPages) {
    editorState.currentPage++;
    editorRender();
  }
}

function renderFieldMarkers() {
  const overlay = document.getElementById('editor-overlay');
  overlay.querySelectorAll('.field-marker').forEach(el => el.remove());

  const scale = editorState.scale;
  const currentPage = editorState.currentPage;

  editorState.fields.forEach((field, fieldIdx) => {
    field.positions.forEach((pos, posIdx) => {
      if (pos.page !== currentPage) return;

      const marker = document.createElement('div');
      const isSelected = fieldIdx === editorState.selectedFieldIndex;
      marker.className = 'field-marker' + (isSelected ? ' selected' : '');
      marker.style.left = (pos.x * scale) + 'px';
      marker.style.top = (pos.y * scale) + 'px';

      // For fields with width/height (textarea, image), show as rectangle
      if (field.width > 0 && field.height > 0) {
        marker.style.width = (field.width * scale) + 'px';
        marker.style.height = (field.height * scale) + 'px';
        marker.classList.add('field-marker-rect');
      }

      marker.style.fontSize = (field.fontSize * scale * 0.8) + 'px';

      const posLabel = field.positions.length > 1 ? ` [${posIdx + 1}]` : '';
      marker.textContent = (field.name || ('Campo ' + (fieldIdx + 1))) + posLabel;

      marker.dataset.fieldIdx = fieldIdx;
      marker.dataset.posIdx = posIdx;

      marker.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        selectField(fieldIdx);
        startDrag(e, fieldIdx, posIdx);
      });

      overlay.appendChild(marker);
    });
  });
}

function setupEditorOverlay() {
  const overlay = document.getElementById('editor-overlay');
  overlay.replaceWith(overlay.cloneNode(false));
  const newOverlay = document.getElementById('editor-overlay');

  newOverlay.addEventListener('click', (e) => {
    if (editorState.dragging) return;

    const rect = newOverlay.getBoundingClientRect();
    const scale = editorState.scale;
    const x = Math.round(((e.clientX - rect.left) / scale) * 10) / 10;
    const y = Math.round(((e.clientY - rect.top) / scale) * 10) / 10;

    if (editorState.addPositionMode && editorState.selectedFieldIndex >= 0) {
      // Add new position to selected field
      const field = editorState.fields[editorState.selectedFieldIndex];
      field.positions.push({ page: editorState.currentPage, x, y });
      editorState.addPositionMode = false;
      document.getElementById('fp-add-position-btn').classList.remove('active');
      selectField(editorState.selectedFieldIndex);
      renderFieldMarkers();
    } else {
      addField(x, y);
    }
  });
}

function addField(x, y) {
  const idx = editorState.fields.length;
  editorState.fields.push({
    name: 'campo_' + (idx + 1),
    type: 'text',
    positions: [{ page: editorState.currentPage, x, y }],
    fontFamily: 'Helvetica',
    fontSize: 12,
    constraints: {},
    width: 0,
    height: 0,
  });
  editorState.addPositionMode = false;
  selectField(idx);
  renderFieldMarkers();
  renderFieldList();
}

function selectField(idx) {
  editorState.selectedFieldIndex = idx;

  if (idx >= 0 && idx < editorState.fields.length) {
    const f = editorState.fields[idx];
    document.getElementById('field-props').style.display = 'block';
    document.getElementById('fp-name').value = f.name;
    document.getElementById('fp-type').value = f.type;
    document.getElementById('fp-font').value = f.fontFamily;
    document.getElementById('fp-fontsize').value = f.fontSize;
    document.getElementById('fp-minlen').value = (f.constraints && f.constraints.minLength) || '';
    document.getElementById('fp-maxlen').value = (f.constraints && f.constraints.maxLength) || '';
    document.getElementById('fp-required').checked = !!(f.constraints && f.constraints.required);
    document.getElementById('fp-width').value = f.width || '';
    document.getElementById('fp-height').value = f.height || '';

    updateFieldTypeUI(f.type);
    renderPositionsList(f);
  } else {
    document.getElementById('field-props').style.display = 'none';
  }

  renderFieldMarkers();
  renderFieldList();
}

function renderPositionsList(field) {
  const container = document.getElementById('fp-positions-list');
  const countEl = document.getElementById('fp-positions-count');
  countEl.textContent = '(' + field.positions.length + ')';

  container.innerHTML = field.positions.map((pos, posIdx) => `
    <div class="position-item">
      <span class="position-label">P${pos.page} (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})</span>
      ${field.positions.length > 1 ? `<span class="field-delete" onclick="event.stopPropagation(); deletePosition(${posIdx});">&times;</span>` : ''}
    </div>
  `).join('');
}

function deletePosition(posIdx) {
  const idx = editorState.selectedFieldIndex;
  if (idx < 0) return;
  const field = editorState.fields[idx];
  if (field.positions.length <= 1) return;
  field.positions.splice(posIdx, 1);
  selectField(idx);
  renderFieldMarkers();
}

function toggleAddPositionMode() {
  editorState.addPositionMode = !editorState.addPositionMode;
  const btn = document.getElementById('fp-add-position-btn');
  if (editorState.addPositionMode) {
    btn.classList.add('active');
    btn.textContent = 'Click en el PDF...';
  } else {
    btn.classList.remove('active');
    btn.textContent = '+ Agregar posicion';
  }
}

function onFieldTypeChange() {
  const type = document.getElementById('fp-type').value;
  updateFieldTypeUI(type);
  updateSelectedField();
}

function updateFieldTypeUI(type) {
  const fontGroup = document.getElementById('fp-font-group');
  const dimGroup = document.getElementById('fp-dimensions-group');
  const maxlenGroup = document.getElementById('fp-maxlen-group');

  if (type === 'image') {
    fontGroup.style.display = 'none';
    dimGroup.style.display = 'flex';
    maxlenGroup.style.display = 'none';
  } else if (type === 'textarea') {
    fontGroup.style.display = 'flex';
    dimGroup.style.display = 'flex';
    maxlenGroup.style.display = 'none';
  } else if (type === 'checkbox' || type === 'date') {
    fontGroup.style.display = 'flex';
    dimGroup.style.display = 'none';
    maxlenGroup.style.display = 'none';
  } else {
    fontGroup.style.display = 'flex';
    dimGroup.style.display = 'none';
    maxlenGroup.style.display = 'block';
  }
}

function updateSelectedField() {
  const idx = editorState.selectedFieldIndex;
  if (idx < 0) return;

  const f = editorState.fields[idx];
  f.name = document.getElementById('fp-name').value.trim() || f.name;
  f.type = document.getElementById('fp-type').value;
  f.fontFamily = document.getElementById('fp-font').value;
  f.fontSize = parseFloat(document.getElementById('fp-fontsize').value) || 12;
  f.width = parseFloat(document.getElementById('fp-width').value) || 0;
  f.height = parseFloat(document.getElementById('fp-height').value) || 0;

  const minLen = parseInt(document.getElementById('fp-minlen').value);
  const maxLen = parseInt(document.getElementById('fp-maxlen').value);
  const required = document.getElementById('fp-required').checked;
  f.constraints = {};
  if (f.type === 'date') {
    // Fecha siempre tiene restricciones fijas: 10 chars (DD/MM/AAAA)
    f.constraints.maxLength = 10;
  } else {
    if (minLen > 0) f.constraints.minLength = minLen;
    if (maxLen > 0) f.constraints.maxLength = maxLen;
  }
  if (required) f.constraints.required = true;

  renderFieldMarkers();
  renderFieldList();
}

function deleteSelectedField() {
  const idx = editorState.selectedFieldIndex;
  if (idx < 0) return;
  editorState.fields.splice(idx, 1);
  editorState.selectedFieldIndex = -1;
  editorState.addPositionMode = false;
  document.getElementById('field-props').style.display = 'none';
  renderFieldMarkers();
  renderFieldList();
}

function renderFieldList() {
  const list = document.getElementById('field-list');
  list.innerHTML = editorState.fields.map((f, idx) => {
    const posCount = f.positions.length;
    const posLabel = posCount > 1 ? ` <small class="text-muted">(${posCount} pos)</small>` : '';
    const firstPos = f.positions[0] || {};
    return `
      <li class="${idx === editorState.selectedFieldIndex ? 'selected' : ''}"
          draggable="true" data-field-idx="${idx}"
          onclick="selectField(${idx}); editorState.currentPage = ${firstPos.page || 1}; editorRender();">
        <span class="field-list-drag-handle" title="Arrastra para reordenar">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><circle cx="5" cy="3" r="1.5"/><circle cx="11" cy="3" r="1.5"/><circle cx="5" cy="8" r="1.5"/><circle cx="11" cy="8" r="1.5"/><circle cx="5" cy="13" r="1.5"/><circle cx="11" cy="13" r="1.5"/></svg>
        </span>
        <span class="field-list-name">${esc(f.name)}${posLabel} <small class="text-muted">(p${firstPos.page || '?'})</small></span>
        <span class="field-delete" onclick="event.stopPropagation(); editorState.selectedFieldIndex=${idx}; deleteSelectedField();">&times;</span>
      </li>
    `;
  }).join('');

  setupFieldListDrag();
}

function setupFieldListDrag() {
  const list = document.getElementById('field-list');
  const items = list.querySelectorAll('li[draggable]');
  let dragItem = null;

  items.forEach(item => {
    item.addEventListener('dragstart', (e) => {
      dragItem = item;
      item.classList.add('field-list-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('field-list-dragging');
      list.querySelectorAll('li').forEach(el => el.classList.remove('field-list-dragover'));

      const reordered = [];
      list.querySelectorAll('li[draggable]').forEach(el => {
        const idx = parseInt(el.dataset.fieldIdx);
        reordered.push(editorState.fields[idx]);
      });
      editorState.fields = reordered;
      editorState.selectedFieldIndex = -1;
      renderFieldList();
      renderFieldMarkers();
      dragItem = null;
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (item === dragItem) return;

      const rect = item.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        list.insertBefore(dragItem, item);
      } else {
        list.insertBefore(dragItem, item.nextSibling);
      }
    });

    item.addEventListener('dragenter', (e) => {
      e.preventDefault();
      if (item !== dragItem) item.classList.add('field-list-dragover');
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('field-list-dragover');
    });
  });
}

// --- Drag fields (individual positions) ---

function startDrag(e, fieldIdx, posIdx) {
  const scale = editorState.scale;
  const field = editorState.fields[fieldIdx];
  const pos = field.positions[posIdx];
  const startX = e.clientX;
  const startY = e.clientY;
  const origX = pos.x;
  const origY = pos.y;
  let moved = false;

  editorState.dragging = true;

  function onMove(e2) {
    moved = true;
    const dx = (e2.clientX - startX) / scale;
    const dy = (e2.clientY - startY) / scale;
    pos.x = Math.round((origX + dx) * 10) / 10;
    pos.y = Math.round((origY + dy) * 10) / 10;

    if (editorState.selectedFieldIndex === fieldIdx) {
      renderPositionsList(field);
    }

    renderFieldMarkers();
  }

  function onUp() {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    setTimeout(() => { editorState.dragging = false; }, 50);
  }

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

// --- Save fields ---

async function saveFields() {
  try {
    await apiJson('/api/templates/' + editorState.templateId + '/fields', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: editorState.fields }),
    });
    toastSuccess('Campos guardados correctamente.');
  } catch (e) {
    toastError('Error guardando campos: ' + e.message);
  }
}

// =============================================
// FILL - Fill template with data
// =============================================

let fillState = {
  templateId: null,
  template: null,
  fields: [],
};

async function openFill(templateId) {
  const template = await apiJson('/api/templates/' + templateId);

  fillState.templateId = templateId;
  fillState.template = template;
  fillState.fields = template.fields || [];

  document.getElementById('fill-title').textContent = 'Rellenar: ' + template.name;
  showSection('fill');

  renderFillForm();
  clearFillCustomBg();
  setupFillCustomBg();

  document.getElementById('fill-preview-iframe').src = '';
}

function setupFillCustomBg() {
  const input = document.getElementById('fill-custom-bg');
  input.onchange = function () {
    const clearBtn = document.getElementById('fill-custom-bg-clear');
    const info = document.getElementById('fill-custom-bg-info');
    if (input.files[0]) {
      clearBtn.style.display = '';
      info.style.display = '';
      info.textContent = 'Se usara "' + input.files[0].name + '" como fondo en lugar del PDF base.';
    } else {
      clearBtn.style.display = 'none';
      info.style.display = 'none';
    }
  };
}

function clearFillCustomBg() {
  const input = document.getElementById('fill-custom-bg');
  input.value = '';
  document.getElementById('fill-custom-bg-clear').style.display = 'none';
  document.getElementById('fill-custom-bg-info').style.display = 'none';
}

function renderFillForm() {
  const container = document.getElementById('fill-fields-form');

  if (fillState.fields.length === 0) {
    container.innerHTML = '<p class="text-muted">Esta plantilla no tiene campos definidos. Edita los campos primero.</p>';
    return;
  }

  container.innerHTML = fillState.fields.map(f => {
    const inputId = 'fill-field-' + f.id;
    const isRequired = f.constraints && f.constraints.required;
    const reqAttr = isRequired ? 'required' : '';
    const reqLabel = isRequired ? ' <span style="color:#ef4444;">*</span>' : '';
    const posCount = f.positions ? f.positions.length : 1;
    const posInfo = posCount > 1 ? ` (${posCount} posiciones)` : '';
    let inputHtml;

    switch (f.type) {
      case 'checkbox':
        inputHtml = `<label><input type="checkbox" id="${inputId}" ${reqAttr}> Marcar (X)</label>`;
        break;
      case 'number':
        inputHtml = `<input type="text" id="${inputId}" inputmode="numeric" ${maxLenAttr(f)} ${reqAttr} oninput="enforceNumeric(this)">`;
        break;
      case 'currency':
        inputHtml = `<div style="display:flex;align-items:center;gap:4px;"><span style="font-weight:bold;">$</span><input type="text" id="${inputId}" inputmode="decimal" ${maxLenAttr(f)} ${reqAttr} oninput="enforceCurrency(this)"></div>`;
        break;
      case 'date':
        inputHtml = `<input type="text" id="${inputId}" placeholder="DD/MM/AAAA" maxlength="10" ${reqAttr} oninput="formatDateInput(this)">`;
        break;
      case 'textarea':
        inputHtml = `<textarea id="${inputId}" rows="4" ${reqAttr}></textarea>`;
        break;
      case 'image':
        inputHtml = `<input type="file" id="${inputId}" accept="image/png,image/jpeg" ${reqAttr}>`;
        break;
      default:
        inputHtml = `<input type="text" id="${inputId}" ${maxLenAttr(f)} ${reqAttr}>`;
    }

    return `
      <div class="form-group">
        <label>${esc(f.name)}${reqLabel} <small class="text-muted">(${typeLabel(f.type)}${posInfo})</small></label>
        ${inputHtml}
      </div>
    `;
  }).join('');
}

function typeLabel(type) {
  const labels = { text: 'Texto', number: 'Número', date: 'Fecha', checkbox: 'Checkbox', currency: 'Monto ($)', textarea: 'Texto largo', image: 'Imagen' };
  return labels[type] || type;
}

function maxLenAttr(field) {
  const c = field.constraints || {};
  return c.maxLength ? `maxlength="${c.maxLength}"` : '';
}

function enforceNumeric(el) {
  el.value = el.value.replace(/[^0-9]/g, '');
}

function enforceCurrency(el) {
  // Allow digits, one comma, and up to 2 decimals
  let v = el.value.replace(/[^0-9,]/g, '');
  const parts = v.split(',');
  if (parts.length > 2) v = parts[0] + ',' + parts.slice(1).join('');
  if (parts.length === 2 && parts[1].length > 2) v = parts[0] + ',' + parts[1].substring(0, 2);
  el.value = v;
}

function formatDateInput(el) {
  // Strip non-digits
  let digits = el.value.replace(/[^0-9]/g, '');
  if (digits.length > 8) digits = digits.substring(0, 8);
  // Auto-insert slashes: DD/MM/AAAA
  let formatted = '';
  if (digits.length > 4) {
    formatted = digits.substring(0, 2) + '/' + digits.substring(2, 4) + '/' + digits.substring(4);
  } else if (digits.length > 2) {
    formatted = digits.substring(0, 2) + '/' + digits.substring(2);
  } else {
    formatted = digits;
  }
  el.value = formatted;

  // Validate real date when complete (8 digits = DD/MM/AAAA)
  if (digits.length === 8) {
    const dd = parseInt(digits.substring(0, 2));
    const mm = parseInt(digits.substring(2, 4));
    const aaaa = parseInt(digits.substring(4, 8));
    if (!isValidDate(dd, mm, aaaa)) {
      el.setCustomValidity('Fecha inválida');
      el.style.borderColor = '#ef4444';
    } else {
      el.setCustomValidity('');
      el.style.borderColor = '';
    }
  } else {
    el.setCustomValidity('');
    el.style.borderColor = '';
  }
}

function isValidDate(dd, mm, aaaa) {
  if (mm < 1 || mm > 12) return false;
  if (dd < 1) return false;
  if (aaaa < 1900 || aaaa > 2100) return false;
  const daysInMonth = new Date(aaaa, mm, 0).getDate();
  return dd <= daysInMonth;
}

function collectFillValues() {
  const values = {};
  for (const f of fillState.fields) {
    if (f.type === 'image') continue; // images handled separately
    const el = document.getElementById('fill-field-' + f.id);
    if (!el) continue;
    if (f.type === 'checkbox') {
      values[f.id] = el.checked ? 'X' : '';
    } else if (f.type === 'currency') {
      values[f.id] = el.value ? '$ ' + el.value : '';
    } else {
      values[f.id] = el.value;
    }
  }
  return values;
}

function validateFillValues() {
  const missing = [];
  const tooShort = [];
  const invalidDates = [];
  for (const f of fillState.fields) {
    const el = document.getElementById('fill-field-' + f.id);
    if (!el) continue;
    const c = f.constraints || {};

    if (c.required) {
      let empty;
      if (f.type === 'checkbox') {
        empty = !el.checked;
      } else if (f.type === 'image') {
        empty = !el.files || !el.files[0];
      } else {
        empty = !el.value.trim();
      }
      if (empty) { missing.push(f.name); continue; }
    }

    // Check minLength (only for non-empty text-like fields)
    if (c.minLength && f.type !== 'checkbox' && f.type !== 'image') {
      const val = el.value ? el.value.trim() : '';
      if (val.length > 0 && val.length < c.minLength) {
        tooShort.push(f.name + ' (mín. ' + c.minLength + ')');
      }
    }

    // Validate date is complete and real
    if (f.type === 'date') {
      const val = el.value ? el.value.trim() : '';
      if (val.length > 0 && val.length < 10) {
        invalidDates.push(f.name + ' (fecha incompleta)');
      } else if (val.length === 10) {
        const parts = val.split('/');
        if (parts.length !== 3 || !isValidDate(parseInt(parts[0]), parseInt(parts[1]), parseInt(parts[2]))) {
          invalidDates.push(f.name);
        }
      }
    }
  }
  if (missing.length > 0) {
    toastWarning('Campos obligatorios sin completar: ' + missing.join(', '));
    return false;
  }
  if (tooShort.length > 0) {
    toastWarning('Campos con largo insuficiente: ' + tooShort.join(', '));
    return false;
  }
  if (invalidDates.length > 0) {
    toastWarning('Fechas inválidas: ' + invalidDates.join(', '));
    return false;
  }
  return true;
}

function hasImageFields() {
  return fillState.fields.some(f => f.type === 'image');
}

function buildFillRequest(format) {
  const values = collectFillValues();
  const includeBackground = document.getElementById('fill-include-bg').checked;
  const customBgFile = document.getElementById('fill-custom-bg').files[0];
  const url = '/api/templates/' + fillState.templateId + '/generate';

  // Check if we have image fields or a custom bg — if so, must use FormData
  const needsFormData = customBgFile || hasImageFields();

  if (needsFormData) {
    const fd = new FormData();
    if (customBgFile) {
      fd.append('customPdf', customBgFile);
    }
    fd.append('values', JSON.stringify(values));
    fd.append('includeBackground', includeBackground);
    fd.append('format', format || 'pdf');

    // Append image files
    for (const f of fillState.fields) {
      if (f.type !== 'image') continue;
      const el = document.getElementById('fill-field-' + f.id);
      if (el && el.files && el.files[0]) {
        fd.append('image_' + f.id, el.files[0]);
      }
    }

    return { url, options: { method: 'POST', body: fd } };
  } else {
    return {
      url,
      options: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values, includeBackground, format: format || 'pdf' }),
      },
    };
  }
}

async function fillPreview() {
  if (!validateFillValues()) return;

  try {
    const req = buildFillRequest('pdf');
    const res = await api(req.url, req.options);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    document.getElementById('fill-preview-iframe').src = url;
  } catch (e) {
    toastError('Error generando previsualizacion: ' + e.message);
  }
}

async function fillDownload() {
  if (!validateFillValues()) return;
  const format = document.getElementById('fill-output-format').value;

  try {
    const req = buildFillRequest(format);
    const res = await api(req.url, req.options);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = format === 'word' ? '.docx' : '.pdf';
    a.download = (fillState.template.name || 'formulario') + ext;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    toastError('Error descargando documento: ' + e.message);
  }
}

// =============================================
// PARTICULARES - Click and type on PDF
// =============================================

let particularState = {
  pdfDoc: null,
  file: null,
  currentPage: 1,
  totalPages: 1,
  entries: [],
  scale: 1.5,
};

async function particularLoadPdf() {
  const fileInput = document.getElementById('particular-file');
  const file = fileInput.files[0];
  if (!file) return;

  particularState.file = file;
  particularState.entries = [];
  particularState.currentPage = 1;

  const content = document.getElementById('particular-dropzone-content');
  content.innerHTML = `
    <div class="upload-dropzone-filename">
      <div>
        <div class="file-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="9" y1="13" x2="15" y2="13"></line>
            <line x1="9" y1="17" x2="15" y2="17"></line>
          </svg>
        </div>
        <p class="file-name">${esc(file.name)}</p>
        <p class="file-change">Click para cambiar archivo</p>
      </div>
    </div>
  `;

  const arrayBuffer = await file.arrayBuffer();
  particularState.pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  particularState.totalPages = particularState.pdfDoc.numPages;

  document.getElementById('particular-editor-area').style.display = 'block';
  particularRender();
  setupParticularOverlay();
  renderParticularEntries();
}

function setupParticularDropzone() {
  const dropzone = document.getElementById('particular-dropzone');
  if (!dropzone) return;

  ['dragenter', 'dragover'].forEach(evt => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    dropzone.addEventListener(evt, () => {
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      const input = document.getElementById('particular-file');
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      particularLoadPdf();
    }
  });
}

async function particularRender() {
  const scale = particularState.scale;
  const page = await particularState.pdfDoc.getPage(particularState.currentPage);
  const viewport = page.getViewport({ scale });

  const canvas = document.getElementById('particular-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  await page.render({ canvasContext: ctx, viewport }).promise;

  const container = document.getElementById('particular-canvas-container');
  container.style.width = viewport.width + 'px';
  container.style.height = viewport.height + 'px';

  document.getElementById('particular-page-info').textContent =
    particularState.currentPage + ' / ' + particularState.totalPages;

  renderParticularMarkers();
}

function particularPrevPage() {
  if (particularState.currentPage > 1) { particularState.currentPage--; particularRender(); }
}

function particularNextPage() {
  if (particularState.currentPage < particularState.totalPages) { particularState.currentPage++; particularRender(); }
}

function setupParticularOverlay() {
  const overlay = document.getElementById('particular-overlay');
  overlay.replaceWith(overlay.cloneNode(false));
  const newOverlay = document.getElementById('particular-overlay');

  newOverlay.addEventListener('click', (e) => {
    const rect = newOverlay.getBoundingClientRect();
    const scale = particularState.scale;
    const x = (e.clientX - rect.left) / scale;
    const y = (e.clientY - rect.top) / scale;
    showParticularInput(e.clientX - rect.left, e.clientY - rect.top, x, y);
  });
}

function showParticularInput(displayX, displayY, realX, realY) {
  const overlay = document.getElementById('particular-overlay');
  overlay.querySelectorAll('.particular-text-input').forEach(el => el.remove());

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'particular-text-input';
  input.style.left = displayX + 'px';
  input.style.top = displayY + 'px';
  input.style.fontSize = (parseInt(document.getElementById('particular-fontsize').value) * particularState.scale * 0.8) + 'px';

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const text = input.value.trim();
      if (text) {
        particularState.entries.push({
          text,
          page: particularState.currentPage,
          x: Math.round(realX * 10) / 10,
          y: Math.round(realY * 10) / 10,
          fontFamily: document.getElementById('particular-font').value,
          fontSize: parseInt(document.getElementById('particular-fontsize').value) || 12,
        });
        renderParticularEntries();
        renderParticularMarkers();
      }
      input.remove();
    } else if (e.key === 'Escape') {
      input.remove();
    }
  });

  input.addEventListener('blur', () => {
    const text = input.value.trim();
    if (text) {
      particularState.entries.push({
        text,
        page: particularState.currentPage,
        x: Math.round(realX * 10) / 10,
        y: Math.round(realY * 10) / 10,
        fontFamily: document.getElementById('particular-font').value,
        fontSize: parseInt(document.getElementById('particular-fontsize').value) || 12,
      });
      renderParticularEntries();
      renderParticularMarkers();
    }
    input.remove();
  });

  overlay.appendChild(input);
  input.focus();
}

function renderParticularMarkers() {
  const overlay = document.getElementById('particular-overlay');
  overlay.querySelectorAll('.field-marker').forEach(el => el.remove());

  const scale = particularState.scale;

  particularState.entries.forEach((entry, idx) => {
    if (entry.page !== particularState.currentPage) return;

    const marker = document.createElement('div');
    marker.className = 'field-marker';
    marker.style.left = (entry.x * scale) + 'px';
    marker.style.top = (entry.y * scale) + 'px';
    marker.style.fontSize = (entry.fontSize * scale * 0.8) + 'px';
    marker.textContent = entry.text;

    marker.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      startParticularDrag(e, idx);
    });

    overlay.appendChild(marker);
  });
}

function startParticularDrag(e, idx) {
  const scale = particularState.scale;
  const entry = particularState.entries[idx];
  const startX = e.clientX;
  const startY = e.clientY;
  const origX = entry.x;
  const origY = entry.y;

  function onMove(e2) {
    entry.x = Math.round((origX + (e2.clientX - startX) / scale) * 10) / 10;
    entry.y = Math.round((origY + (e2.clientY - startY) / scale) * 10) / 10;
    renderParticularMarkers();
  }

  function onUp() {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  }

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

function renderParticularEntries() {
  const list = document.getElementById('particular-entries-list');
  list.innerHTML = particularState.entries.map((e, idx) => `
    <li>
      <span>${esc(e.text)} <small class="text-muted">(p${e.page})</small></span>
      <span class="field-delete" onclick="particularState.entries.splice(${idx},1); renderParticularEntries(); renderParticularMarkers();">&times;</span>
    </li>
  `).join('');
}

async function particularGenerate(format) {
  const includeBackground = document.getElementById('particular-include-bg').checked;

  const fd = new FormData();
  fd.append('pdf', particularState.file);
  fd.append('entries', JSON.stringify(particularState.entries));
  fd.append('includeBackground', includeBackground);
  fd.append('format', format || 'pdf');

  const res = await api('/api/particulares/generate', { method: 'POST', body: fd });
  return res.blob();
}

async function particularPreview() {
  try {
    const blob = await particularGenerate('pdf');
    const url = URL.createObjectURL(blob);
    document.getElementById('particular-preview-iframe').src = url;
    showModal('modal-particular-preview');
  } catch (e) {
    toastError(e.message);
  }
}

async function particularDownload() {
  const format = document.getElementById('particular-output-format').value;
  try {
    const blob = await particularGenerate(format);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const ext = format === 'word' ? '.docx' : '.pdf';
    a.download = 'particular-output' + ext;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    toastError(e.message);
  }
}

// =============================================
// Toast Notifications
// =============================================

const TOAST_ICONS = {
  success: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>',
  error: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/></svg>',
  warning: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>',
  info: '<svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/></svg>',
};

function toast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;

  const titles = { success: 'Listo', error: 'Error', warning: 'Atencion', info: 'Info' };

  el.innerHTML = `
    <div class="toast-icon">${TOAST_ICONS[type] || TOAST_ICONS.info}</div>
    <div class="toast-body">
      <div class="toast-title">${titles[type] || 'Info'}</div>
      <div class="toast-message">${esc(message)}</div>
    </div>
    <button class="toast-close" onclick="this.closest('.toast').remove()">&times;</button>
  `;

  container.appendChild(el);

  if (duration > 0) {
    setTimeout(() => {
      el.classList.add('toast-removing');
      setTimeout(() => el.remove(), 200);
    }, duration);
  }
}

function toastSuccess(msg) { toast(msg, 'success'); }
function toastError(msg) { toast(msg, 'error', 6000); }
function toastWarning(msg) { toast(msg, 'warning', 5000); }

// =============================================
// Confirm Dialog
// =============================================

function confirmDialog(title, message, { acceptText = 'Eliminar', acceptClass = 'btn-danger' } = {}) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('confirm-overlay');
    const titleEl = document.getElementById('confirm-title');
    const messageEl = document.getElementById('confirm-message');
    const cancelBtn = document.getElementById('confirm-cancel');
    const acceptBtn = document.getElementById('confirm-accept');

    titleEl.textContent = title;
    messageEl.textContent = message;
    acceptBtn.textContent = acceptText;
    acceptBtn.className = 'btn ' + acceptClass;
    overlay.classList.add('active');

    function cleanup(result) {
      overlay.classList.remove('active');
      cancelBtn.removeEventListener('click', onCancel);
      acceptBtn.removeEventListener('click', onAccept);
      resolve(result);
    }

    function onCancel() { cleanup(false); }
    function onAccept() { cleanup(true); }

    cancelBtn.addEventListener('click', onCancel);
    acceptBtn.addEventListener('click', onAccept);
  });
}

// =============================================
// Utils
// =============================================

function esc(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Init ---
loadTemplates();
setupParticularDropzone();
