const express      = require('express');
const router       = express.Router();
const { getDb }    = require('../db/db');

// POST /api/auth/login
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
  res.json({ message: 'Login successful.', user });
});

// POST /api/auth/change-password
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

// GET /api/auth/users
router.get('/users', (req, res) => {
  const db    = getDb();
  const users = db.prepare(`SELECT id, username, full_name, role, created_at FROM users ORDER BY id`).all();
  res.json(users);
});

// POST /api/auth/users
router.post('/users', (req, res) => {
  const db = getDb();
  const { username, password, full_name, role = 'staff' } = req.body;
  if (!username || !password || !full_name)
    return res.status(400).json({ error: 'username, password, and full_name are required.' });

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

module.exports = router;
