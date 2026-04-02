const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'vocab.db');
let db;

async function initDB() {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS vocabulary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL,
      description TEXT,
      language TEXT NOT NULL,
      status TEXT DEFAULT 'new',
      progress INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS progress_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vocab_id INTEGER NOT NULL,
      score INTEGER NOT NULL,
      note TEXT,
      logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (vocab_id) REFERENCES vocabulary(id) ON DELETE CASCADE
    )
  `);

  saveDB();
  return db;
}

function saveDB() {
  if (db) {
    const data = db.export();
    fs.writeFileSync(dbPath, data);
  }
}

// Wrapper functions
const dbWrapper = {
  prepare: (sql) => ({
    run: (...params) => {
      db.run(sql, params);
      saveDB();
      return { lastInsertRowid: db.exec('SELECT last_insert_rowid() as id')[0].values[0][0], changes: db.getRowsModified() };
    },
    get: (...params) => {
      const result = db.exec(sql, params);
      if (!result.length || !result[0].values.length) return null;
      const cols = result[0].columns;
      const vals = result[0].values[0];
      return Object.fromEntries(cols.map((c, i) => [c, vals[i]]));
    },
    all: (...params) => {
      const result = db.exec(sql, params);
      if (!result.length) return [];
      const cols = result[0].columns;
      return result[0].values.map(row => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
    }
  })
};

module.exports = { initDB, db: dbWrapper, saveDB };
