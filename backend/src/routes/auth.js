const express      = require('express');
const router       = express.Router();
const { getDb }    = require('../db/db');

// ── POST /api/auth/login ──────────────────────────────────────────────────────
router.post('/login', (req, res) => {
  const db = getDb();
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username and password are required.' });

  const user = db.prepare(`
    SELECT id, username, full_name, role FROM users
    WHERE username = ? AND password = ?
  `).get(username, password);

  if (!user) return res.status(401).json({ error: 'Invalid username or password.' });

  // If parent, attach their linked child info
  if (user.role === 'parent') {
    const child = db.prepare(`
      SELECT id, first_name, last_name, status FROM children WHERE parent_user_id = ?
    `).get(user.id);
    user.child = child || null;
  }

  res.json({ message: 'Login successful.', user });
});

// ── POST /api/auth/change-password ───────────────────────────────────────────
router.post('/change-password', (req, res) => {
  const db = getDb();
  const { user_id, old_password, new_password } = req.body;
  if (!user_id || !old_password || !new_password)
    return res.status(400).json({ error: 'user_id, old_password, and new_password are required.' });

  const user = db.prepare(`SELECT id FROM users WHERE id = ? AND password = ?`).get(user_id, old_password);
  if (!user) return res.status(401).json({ error: 'Current password is incorrect.' });

  db.prepare(`UPDATE users SET password = ? WHERE id = ?`).run(new_password, user_id);
  res.json({ message: 'Password updated successfully.' });
});

// ── GET /api/auth/users ───────────────────────────────────────────────────────
router.get('/users', (req, res) => {
  const db = getDb();
  const { role } = req.query;
  let query = `SELECT id, username, full_name, role, created_at FROM users`;
  const params = [];
  if (role) { query += ` WHERE role = ?`; params.push(role); }
  query += ` ORDER BY role, full_name`;
  res.json(db.prepare(query).all(...params));
});

// ── POST /api/auth/users ──────────────────────────────────────────────────────
// Creates a staff or admin account.
// To create a parent account linked to a child, use POST /api/auth/parent-account
router.post('/users', (req, res) => {
  const db = getDb();
  const { username, password, full_name, role = 'staff' } = req.body;
  if (!username || !password || !full_name)
    return res.status(400).json({ error: 'username, password, and full_name are required.' });
  if (!['admin', 'staff'].includes(role))
    return res.status(400).json({ error: 'role must be admin or staff. Use /parent-account to create parent accounts.' });

  try {
    const result = db.prepare(`
      INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)
    `).run(username, password, full_name, role);
    res.status(201).json({ message: 'User created.', id: result.lastInsertRowid });
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'Username already exists.' });
    throw err;
  }
});

// ── POST /api/auth/parent-account ─────────────────────────────────────────────
// Creates a parent account and links it to an existing child record.
// Body: { child_id, username, password, full_name }
router.post('/parent-account', (req, res) => {
  const db = getDb();
  const { child_id, username, password, full_name } = req.body;
  if (!child_id || !username || !password || !full_name)
    return res.status(400).json({ error: 'child_id, username, password, and full_name are required.' });

  const child = db.prepare(`SELECT id, first_name, last_name, parent_user_id FROM children WHERE id = ?`).get(child_id);
  if (!child) return res.status(404).json({ error: 'Child not found.' });
  if (child.parent_user_id) return res.status(409).json({ error: 'This child already has a parent account linked.' });

  const createAccount = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, 'parent')
    `).run(username, password, full_name);

    db.prepare(`UPDATE children SET parent_user_id = ? WHERE id = ?`)
      .run(result.lastInsertRowid, child_id);

    return result.lastInsertRowid;
  });

  try {
    const userId = createAccount();
    res.status(201).json({
      message: `Parent account created for ${child.first_name} ${child.last_name}.`,
      user_id: userId,
      child_id,
    });
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'Username already exists.' });
    throw err;
  }
});

// ── DELETE /api/auth/users/:id ────────────────────────────────────────────────
router.delete('/users/:id', (req, res) => {
  const db = getDb();
  const user = db.prepare(`SELECT id, role FROM users WHERE id = ?`).get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.role === 'admin') return res.status(403).json({ error: 'Cannot delete admin accounts.' });

  // Unlink parent from children before deleting
  if (user.role === 'parent') {
    db.prepare(`UPDATE children SET parent_user_id = NULL WHERE parent_user_id = ?`).run(req.params.id);
  }

  db.prepare(`DELETE FROM users WHERE id = ?`).run(req.params.id);
  res.json({ message: 'User deleted.' });
});

module.exports = router;
