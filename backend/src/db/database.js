const initSqlJs = require('sql.js');
const fs        = require('fs');
const path      = require('path');

// DATA_DIR can be overridden via environment variable so Railway's persistent
// volume path (e.g. /data) is used instead of the local relative path.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../../data');
const DB_FILE  = path.join(DATA_DIR, 'alamada_lgu.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// sql.js works synchronously after init; we wrap the async init and expose a
// synchronous-style interface that matches how the routes use it.

let _db          = null;
let _inTxn       = false;   // tracks whether a transaction is open

/**
 * Persist the in-memory database back to disk after every write.
 * Skipped when a transaction is in progress (transaction() calls persist on commit).
 */
function persist() {
  if (_inTxn) return;
  const data = _db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

/**
 * Thin wrapper that mimics the better-sqlite3 API used in the routes:
 *   db.prepare(sql).all(...params)
 *   db.prepare(sql).get(...params)
 *   db.prepare(sql).run(...params)
 *   db.exec(sql)
 *   db.transaction(fn)(args)
 */
class Stmt {
  constructor(db, sql) {
    this._db  = db;
    this._sql = sql;
  }

  _bind(params) {
    // sql.js accepts params as an array or object; flatten spread params
    return params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
  }

  all(...params) {
    const stmt    = this._db.prepare(this._sql);
    const rows    = [];
    stmt.bind(this._bind(params));
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  get(...params) {
    const stmt = this._db.prepare(this._sql);
    stmt.bind(this._bind(params));
    let row = null;
    if (stmt.step()) row = stmt.getAsObject();
    stmt.free();
    return row;
  }

  run(...params) {
    const stmt = this._db.prepare(this._sql);
    stmt.bind(this._bind(params));
    stmt.step();
    stmt.free();
    const changes = this._db.getRowsModified();
    const lastId  = this.all.call(
      { _db: this._db, _sql: `SELECT last_insert_rowid() AS id`, _bind: () => [] },
    )[0]?.id ?? null;
    // re-query last insert rowid
    const ridStmt = this._db.prepare(`SELECT last_insert_rowid() AS id`);
    ridStmt.step();
    const rid = ridStmt.getAsObject().id;
    ridStmt.free();
    persist();
    return { changes, lastInsertRowid: rid };
  }
}

class DB {
  constructor(sqlJsDb) {
    this._db = sqlJsDb;
  }

  prepare(sql) {
    return new Stmt(this._db, sql);
  }

  exec(sql) {
    this._db.run(sql);
    persist();
  }

  transaction(fn) {
    return (...args) => {
      _inTxn = true;
      this._db.run('BEGIN');
      try {
        const result = fn(...args);
        this._db.run('COMMIT');
        _inTxn = false;
        persist();   // safe: transaction is now closed
        return result;
      } catch (err) {
        try { this._db.run('ROLLBACK'); } catch (_) {}
        _inTxn = false;
        throw err;
      }
    };
  }
}

/**
 * Initialize sql.js and load/create the database file.
 * Returns a promise that resolves to a DB wrapper.
 */
async function openDatabase() {
  if (_db) return new DB(_db);

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }

  // Enable foreign keys
  _db.run('PRAGMA foreign_keys = ON');

  return new DB(_db);
}

module.exports = { openDatabase };
