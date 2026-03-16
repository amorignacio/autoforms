const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'autoforms.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      pdf_filename TEXT NOT NULL,
      page_size TEXT DEFAULT 'A4',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS template_fields (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'text',
      page INTEGER NOT NULL DEFAULT 1,
      x REAL NOT NULL,
      y REAL NOT NULL,
      font_family TEXT DEFAULT 'Helvetica',
      font_size REAL DEFAULT 12,
      constraints TEXT DEFAULT '{}',
      positions TEXT DEFAULT '[]',
      width REAL DEFAULT 0,
      height REAL DEFAULT 0,
      FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE CASCADE
    );
  `);

  // Migration: add columns if missing (for existing DBs)
  const cols = db.prepare("PRAGMA table_info(template_fields)").all().map(c => c.name);
  if (!cols.includes('positions')) {
    db.exec("ALTER TABLE template_fields ADD COLUMN positions TEXT DEFAULT '[]'");
  }
  if (!cols.includes('width')) {
    db.exec("ALTER TABLE template_fields ADD COLUMN width REAL DEFAULT 0");
  }
  if (!cols.includes('height')) {
    db.exec("ALTER TABLE template_fields ADD COLUMN height REAL DEFAULT 0");
  }
}

// --- Templates ---

function createTemplate(name, pdfFilename, pageSize) {
  const stmt = getDb().prepare(
    'INSERT INTO templates (name, pdf_filename, page_size) VALUES (?, ?, ?)'
  );
  const result = stmt.run(name, pdfFilename, pageSize || 'A4');
  return result.lastInsertRowid;
}

function getTemplates() {
  return getDb().prepare('SELECT * FROM templates ORDER BY created_at DESC').all();
}

function getTemplate(id) {
  return getDb().prepare('SELECT * FROM templates WHERE id = ?').get(id);
}

function deleteTemplate(id) {
  getDb().prepare('DELETE FROM templates WHERE id = ?').run(id);
}

function updateTemplate(id, name, pageSize) {
  getDb().prepare('UPDATE templates SET name = ?, page_size = ? WHERE id = ?').run(name, pageSize, id);
}

// --- Fields ---

function saveFields(templateId, fields) {
  const db = getDb();
  const deleteStmt = db.prepare('DELETE FROM template_fields WHERE template_id = ?');
  const insertStmt = db.prepare(`
    INSERT INTO template_fields (template_id, name, type, page, x, y, font_family, font_size, constraints, positions, width, height)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction((templateId, fields) => {
    deleteStmt.run(templateId);
    for (const f of fields) {
      // positions array: use it if provided, otherwise build from page/x/y
      let positions = f.positions;
      if (!positions || !Array.isArray(positions) || positions.length === 0) {
        positions = [{ page: f.page || 1, x: f.x || 0, y: f.y || 0 }];
      }

      // Keep legacy page/x/y as the first position for backwards compat
      const first = positions[0];

      insertStmt.run(
        templateId,
        f.name,
        f.type || 'text',
        first.page || 1,
        first.x || 0,
        first.y || 0,
        f.fontFamily || 'Helvetica',
        f.fontSize || 12,
        JSON.stringify(f.constraints || {}),
        JSON.stringify(positions),
        f.width || 0,
        f.height || 0
      );
    }
  });

  transaction(templateId, fields);
}

function getFields(templateId) {
  const rows = getDb().prepare(
    'SELECT * FROM template_fields WHERE template_id = ? ORDER BY id'
  ).all(templateId);

  return rows.map(r => {
    let positions;
    try {
      positions = JSON.parse(r.positions || '[]');
    } catch (e) {
      positions = [];
    }
    // Fallback: if positions is empty, build from legacy columns
    if (!positions || positions.length === 0) {
      positions = [{ page: r.page, x: r.x, y: r.y }];
    }

    return {
      ...r,
      constraints: JSON.parse(r.constraints || '{}'),
      positions,
      width: r.width || 0,
      height: r.height || 0,
    };
  });
}

module.exports = {
  getDb,
  createTemplate,
  getTemplates,
  getTemplate,
  deleteTemplate,
  updateTemplate,
  saveFields,
  getFields
};
