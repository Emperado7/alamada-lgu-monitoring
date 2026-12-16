const { openDatabase } = require('./database');

async function initializeSchema() {
  const db = await openDatabase();

  // ── Users ─────────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      username    TEXT    NOT NULL UNIQUE,
      password    TEXT    NOT NULL,
      full_name   TEXT    NOT NULL,
      role        TEXT    NOT NULL DEFAULT 'staff',
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // ── Children ──────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS children (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      lrn               TEXT    UNIQUE,
      first_name        TEXT    NOT NULL,
      middle_name       TEXT,
      last_name         TEXT    NOT NULL,
      birth_date        TEXT    NOT NULL,
      age               INTEGER NOT NULL,
      gender            TEXT    NOT NULL,
      address           TEXT,
      guardian_name     TEXT    NOT NULL,
      guardian_contact  TEXT,
      guardian_relation TEXT,
      enrollment_year   INTEGER NOT NULL,
      enrollment_date   TEXT    NOT NULL DEFAULT (date('now')),
      status            TEXT    NOT NULL DEFAULT 'Active',
      photo_url         TEXT,
      notes             TEXT,
      parent_user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at        TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  // Add parent_user_id column if upgrading existing database
  try {
    db.exec(`ALTER TABLE children ADD COLUMN parent_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL`);
    console.log('[DB] Added parent_user_id column to children table.');
  } catch (_) { /* column already exists */ }

  // ── Attendance ─────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS attendance (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      child_id     INTEGER NOT NULL REFERENCES children(id) ON DELETE CASCADE,
      date         TEXT    NOT NULL,
      status       TEXT    NOT NULL DEFAULT 'Present',
      remarks      TEXT,
      recorded_by  INTEGER REFERENCES users(id),
      created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE(child_id, date)
    )
  `);

  // ── Default admin ─────────────────────────────────────────────────────────
  const admin = db.prepare(`SELECT id FROM users WHERE username = 'admin'`).get();
  if (!admin) {
    db.prepare(`INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)`)
      .run('admin', 'admin123', 'System Administrator', 'admin');
    console.log('[DB] Default admin created  →  username: admin  password: admin123');
  }

  // ── Default staff ─────────────────────────────────────────────────────────
  const staff = db.prepare(`SELECT id FROM users WHERE username = 'staff1'`).get();
  if (!staff) {
    db.prepare(`INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)`)
      .run('staff1', 'staff123', 'Default Staff', 'staff');
    console.log('[DB] Default staff created  →  username: staff1  password: staff123');
  }

  console.log('[DB] Schema ready.');
  return db;
}

module.exports = { initializeSchema };
