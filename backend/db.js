const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'srai.db');

let db = null;
let SQL = null;

async function initDB() {
  try {
    SQL = await initSqlJs();
    
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
      console.log('Loaded existing database');
    } else {
      db = new SQL.Database();
      console.log('Created new database');
    }
    
    db.run(`
      CREATE TABLE IF NOT EXISTS registrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        idea TEXT NOT NULL,
        department TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL,
        judge_id TEXT NOT NULL,
        absurdity INTEGER DEFAULT 0,
        delivery INTEGER DEFAULT 0,
        persuasion INTEGER DEFAULT 0,
        audience INTEGER DEFAULT 0,
        total INTEGER DEFAULT 0,
        time_taken TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(email, judge_id),
        FOREIGN KEY (email) REFERENCES registrations(email)
      );
      CREATE TABLE IF NOT EXISTS winners (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rank INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        idea TEXT,
        score INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
    
    // Migration: add time_taken column if not exists
    try {
      const info = db.exec("PRAGMA table_info(scores)");
      if (info.length > 0) {
        const columns = info[0].values.map(r => r[1]);
        if (!columns.includes('time_taken')) {
          // Clean up any leftover scores_new from a failed previous migration
          db.run("DROP TABLE IF EXISTS scores_new");
          // Get existing scores data
          const oldScores = db.exec("SELECT * FROM scores");
          const rows = oldScores.length > 0 ? oldScores[0].values : [];
          // Recreate table with time_taken
          db.run(`CREATE TABLE scores_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            judge_id TEXT NOT NULL,
            absurdity INTEGER DEFAULT 0,
            delivery INTEGER DEFAULT 0,
            persuasion INTEGER DEFAULT 0,
            audience INTEGER DEFAULT 0,
            total INTEGER DEFAULT 0,
            time_taken TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            UNIQUE(email, judge_id)
          )`);
          // Insert data row by row (old table has 9 cols, new has 10 with time_taken)
          rows.forEach(row => {
            db.run(`INSERT INTO scores_new (id, email, judge_id, absurdity, delivery, persuasion, audience, total, time_taken, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
              [row[0], row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[9]]);
          });
          db.run("DROP TABLE scores");
          db.run("ALTER TABLE scores_new RENAME TO scores");
          console.log('Migrated scores table: added time_taken column');
        }
      }
    } catch(e) {
      console.log('Migration check:', e.message);
    }
    
    saveDB();
    return true;
  } catch (err) {
    console.error('Database init error:', err);
    return false;
  }
}

function saveDB() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function run(sql, params = []) {
  if (!db) return { changes: 0 };
  try {
    db.run(sql, params);
    saveDB();
    return { changes: db.getRowsModified() };
  } catch (err) {
    console.error('SQL error:', err.message);
    return { changes: 0, error: err.message };
  }
}

function getAll(sql, params = []) {
  if (!db) return [];
  try {
    // For parameterized queries, use prepare
    if (params.length > 0) {
      const stmt = db.prepare(sql);
      stmt.bind(params);
      const cols = stmt.getColumnNames();
      const rows = [];
      try {
        while (stmt.step()) {
          const row = stmt.get();
          const obj = {};
          cols.forEach((col, i) => { obj[col] = row[i]; });
          rows.push(obj);
        }
      } catch(e) {}
      stmt.free();
      return rows;
    }
    // For non-parameterized queries, use exec
    const results = db.exec(sql);
    if (results.length === 0) return [];
    const cols = results[0].columns;
    const rows = results[0].values;
    return rows.map(row => {
      const obj = {};
      cols.forEach((col, i) => { obj[col] = row[i]; });
      return obj;
    });
  } catch (err) {
    console.error('SQL error:', err.message);
    return [];
  }
}

module.exports = {
  initDB,
  // Registration
  addRegistration: (data) => run('INSERT OR IGNORE INTO registrations (name, email, phone, idea, department) VALUES (?, ?, ?, ?, ?)', [data.name, data.email, data.phone || null, data.idea, data.department || null]),
  getAllRegistrations: () => getAll('SELECT * FROM registrations ORDER BY created_at'),
  getRegistrationByEmail: (email) => getAll('SELECT * FROM registrations WHERE email = ?', [email])[0],
  removeRegistration: (email) => { run('DELETE FROM scores WHERE email = ?', [email]); return run('DELETE FROM registrations WHERE email = ?', [email]); },

  // Scores
  addScore: (data) => {
    const total = (data.absurdity || 0) + (data.delivery || 0) + (data.persuasion || 0) + (data.audience || 0);
    return run('INSERT OR REPLACE INTO scores (email, judge_id, absurdity, delivery, persuasion, audience, total) VALUES (?, ?, ?, ?, ?, ?, ?)', [data.email, data.judge_id, data.absurdity||0, data.delivery||0, data.persuasion||0, data.audience||0, total]);
  },
  getAllScores: () => getAll('SELECT * FROM scores'),
  getScoresByEmail: (email) => getAll('SELECT * FROM scores WHERE email = ?', [email]),
  getScoresByJudge: (judgeId) => getAll('SELECT * FROM scores WHERE judge_id = ?', [judgeId]),
  getScoreByEmailAndJudge: (email, judgeId) => getAll('SELECT * FROM scores WHERE email = ? AND judge_id = ?', [email, judgeId])[0],
  updateScoreTime: (email, judgeId, timeTaken) => run('UPDATE scores SET time_taken = ? WHERE email = ? AND judge_id = ?', [timeTaken, email, judgeId]),
  removeScoresByEmail: (email) => run('DELETE FROM scores WHERE email = ?', [email]),

  // Winners
  setWinners: (winners) => { run('DELETE FROM winners'); winners.forEach((w, i) => run('INSERT INTO winners (rank, name, idea, score) VALUES (?, ?, ?, ?)', [i+1, w.name, w.idea || null, w.score || null])); },
  getWinners: () => getAll('SELECT * FROM winners ORDER BY rank'),

  // Leaderboard
  getLeaderboard: () => {
    const regs = getAll('SELECT * FROM registrations');
    const allScores = getAll('SELECT * FROM scores');
    
    const results = regs.map(reg => {
      const regScores = allScores.filter(s => s.email === reg.email);
      const judges = [];
      let avgTotal = 0;
      
      regScores.forEach(s => {
        judges.push({
          judge_id: s.judge_id,
          absurdity: s.absurdity,
          delivery: s.delivery,
          persuasion: s.persuasion,
          audience: s.audience,
          total: s.total
        });
      });
      
      if (regScores.length > 0) {
        avgTotal = Math.round(regScores.reduce((sum, s) => sum + s.total, 0) / regScores.length);
      }
      
      return {
        name: reg.name,
        email: reg.email,
        idea: reg.idea,
        department: reg.department || '',
        judges: judges,
        num_judges: regScores.length,
        avg_score: avgTotal
      };
    });
    
    // Sort by average score descending
    results.sort((a, b) => b.avg_score - a.avg_score);
    
    // Assign ranks
    results.forEach((r, i) => {
      r.rank = i + 1;
    });
    
    return results;
  },

  // Stats
  getStats: () => {
    const regs = getAll('SELECT COUNT(*) as count FROM registrations');
    const sc = getAll('SELECT COUNT(DISTINCT email) as count FROM scores');
    const jd = getAll('SELECT COUNT(DISTINCT judge_id) as count FROM scores');
    return { registrations: regs[0]?.count || 0, scored: sc[0]?.count || 0, judges: jd[0]?.count || 0 };
  },

  // Clear all winners
  clearWinners: () => run('DELETE FROM winners'),

  close: () => { if (db) { db.close(); db = null; } }
};
