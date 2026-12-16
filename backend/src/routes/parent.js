/**
 * Parent-specific API routes.
 * All routes require a parent_user_id query param (sent by the app after login).
 * Parents can only view their own child's data — no writes.
 */
const express   = require('express');
const router    = express.Router();
const { getDb } = require('../db/db');

// Middleware: verify user is a parent and owns the requested data
function requireParent(req, res, next) {
  const db = getDb();
  const parent_user_id = req.query.parent_user_id || req.body.parent_user_id;
  if (!parent_user_id)
    return res.status(400).json({ error: 'parent_user_id is required.' });

  const user = db.prepare(`SELECT id, role FROM users WHERE id = ?`).get(parent_user_id);
  if (!user || user.role !== 'parent')
    return res.status(403).json({ error: 'Access denied.' });

  req.parentUserId = Number(parent_user_id);
  next();
}

// GET /api/parent/child  — get own child's full profile
router.get('/child', requireParent, (req, res) => {
  const db = getDb();
  const child = db.prepare(`SELECT * FROM children WHERE parent_user_id = ?`).get(req.parentUserId);
  if (!child) return res.status(404).json({ error: 'No child linked to this parent account.' });
  res.json(child);
});

// GET /api/parent/attendance  — get own child's attendance records
// Query params: month (MM), year (YYYY)
router.get('/attendance', requireParent, (req, res) => {
  const db = getDb();
  const child = db.prepare(`SELECT id FROM children WHERE parent_user_id = ?`).get(req.parentUserId);
  if (!child) return res.status(404).json({ error: 'No child linked to this parent account.' });

  const { month, year } = req.query;
  let query = `
    SELECT a.id, a.date, a.status, a.remarks, a.created_at
    FROM attendance a WHERE a.child_id = ?
  `;
  const params = [child.id];
  if (month) { query += ` AND strftime('%m', a.date) = ?`; params.push(String(month).padStart(2, '0')); }
  if (year)  { query += ` AND strftime('%Y', a.date) = ?`; params.push(String(year)); }
  query += ` ORDER BY a.date DESC`;

  res.json(db.prepare(query).all(...params));
});

// GET /api/parent/attendance/summary  — attendance counts for own child
router.get('/attendance/summary', requireParent, (req, res) => {
  const db = getDb();
  const child = db.prepare(`SELECT id, first_name, last_name FROM children WHERE parent_user_id = ?`).get(req.parentUserId);
  if (!child) return res.status(404).json({ error: 'No child linked to this parent account.' });

  const { year, month } = req.query;
  let where = `WHERE a.child_id = ?`;
  const params = [child.id];
  if (year)  { where += ` AND strftime('%Y', a.date) = ?`; params.push(String(year)); }
  if (month) { where += ` AND strftime('%m', a.date) = ?`; params.push(String(month).padStart(2, '0')); }

  const summary = db.prepare(`
    SELECT COUNT(CASE WHEN a.status = 'Present' THEN 1 END) AS present,
           COUNT(CASE WHEN a.status = 'Absent'  THEN 1 END) AS absent,
           COUNT(CASE WHEN a.status = 'Late'    THEN 1 END) AS late,
           COUNT(CASE WHEN a.status = 'Excused' THEN 1 END) AS excused,
           COUNT(a.id) AS total_records
    FROM attendance a ${where}
  `).get(...params);

  res.json({ child: { id: child.id, first_name: child.first_name, last_name: child.last_name }, summary });
});

module.exports = router;
