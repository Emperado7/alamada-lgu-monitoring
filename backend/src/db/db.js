/**
 * Singleton DB holder.
 * server.js calls db.setDb(instance) once after initializeSchema().
 * Routes do: const { getDb } = require('../db/db')
 *            then inside handlers: const db = getDb()
 */
let _instance = null;

function setDb(instance) {
  _instance = instance;
}

function getDb() {
  if (!_instance) throw new Error('Database not initialized yet.');
  return _instance;
}

module.exports = { setDb, getDb };
