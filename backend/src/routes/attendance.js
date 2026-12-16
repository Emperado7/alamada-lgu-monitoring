const express   = require('express');
const router    = express.Router();
const { getDb } = require('../db/db');

const VALID_STATUS = ['Present', 'Absent', 'Late', 'Excused'];

// GET /api/attendance
router.get('/', (req, res) => {
  const db = getDb();
  const { child_id, date, month, year } = req.query;
  let query = `
    SELECT a.id, a.child_id, a.date, a.status, a.remarks, a.created_at,
           c.first_name, c.last_name, c.gender, c.enrollment_year
    FROM attendance a JOIN children c ON c.id = a.child_id WHERE 1=1
  `;
  const params = [];
  if (child_id) { query += ` AND a.child_id = ?`;                        params.push(child_id); }
  if (date)     { query += ` AND a.date = ?`;                            params.push(date); }
  if (month)    { query += ` AND strftime('%m', a.date) = ?`;            params.push(String(month).padStart(2, '0')); }
  if (year)     { query += ` AND strftime('%Y', a.date) = ?`;            params.push(String(year)); }
  query += ` ORDER BY a.date DESC, c.last_name, c.first_name`;
  res.json(db.prepare(query).all(...params));
});

// GET /api/attendance/today
router.get('/today', (_req, res) => {
  const db    = getDb();
  const today = new Date().toISOString().split('T')[0];
  const records = db.prepare(`
    SELECT c.id AS child_id, c.first_name, c.last_name, c.gender,
           COALESCE(a.status, 'Not Recorded') AS status,
           a.id AS attendance_id, a.remarks
    FROM children c
    LEFT JOIN attendance a ON a.child_id = c.id AND a.date = ?
    WHERE c.status = 'Active'
    ORDER BY c.last_name, c.first_name
  `).all(today);
  res.json({ date: today, records });
});

// GET /api/attendance/summary
router.get('/summary', (req, res) => {
  const db = getDb();
  const { child_id, year, month } = req.query;
  let where = `WHERE c.status = 'Active'`;
  const params = [];
  if (child_id) { where += ` AND c.id = ?`;                           params.push(Number(child_id)); }
  if (year)     { where += ` AND strftime('%Y', a.date) = ?`;         params.push(String(year)); }
  if (month)    { where += ` AND strftime('%m', a.date) = ?`;         params.push(String(month).padStart(2, '0')); }
  const perChild = db.prepare(`
    SELECT c.id, c.first_name, c.last_name, c.gender,
           COUNT(CASE WHEN a.status = 'Present' THEN 1 END) AS present,
           COUNT(CASE WHEN a.status = 'Absent'  THEN 1 END) AS absent,
           COUNT(CASE WHEN a.status = 'Late'    THEN 1 END) AS late,
           COUNT(CASE WHEN a.status = 'Excused' THEN 1 END) AS excused,
           COUNT(a.id) AS total_records
    FROM children c LEFT JOIN attendance a ON a.child_id = c.id
    ${where} GROUP BY c.id ORDER BY c.last_name, c.first_name
  `).all(...params);
  res.json({ perChild });
});

// GET /api/attendance/:id
router.get('/:id', (req, res) => {
  const db     = getDb();
  const record = db.prepare(`
    SELECT a.*, c.first_name, c.last_name FROM attendance a
    JOIN children c ON c.id = a.child_id WHERE a.id = ?
  `).get(req.params.id);
  if (!record) return res.status(404).json({ error: 'Attendance record not found.' });
  res.json(record);
});

// POST /api/attendance
router.post('/', (req, res) => {
  const db = getDb();
  const { child_id, date, status = 'Present', remarks, recorded_by } = req.body;
  if (!child_id || !date)
    return res.status(400).json({ error: 'child_id and date are required.' });
  if (!VALID_STATUS.includes(status))
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUS.join(', ')}.` });

  const child = db.prepare(`SELECT id FROM children WHERE id = ?`).get(child_id);
  if (!child) return res.status(404).json({ error: 'Child not found.' });

  try {
    const result = db.prepare(`
      INSERT INTO attendance (child_id, date, status, remarks, recorded_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(child_id, date, status, remarks || null, recorded_by || null);
    res.status(201).json({ message: 'Attendance recorded.', id: result.lastInsertRowid });
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'Attendance already exists for this date. Use PUT to update.' });
    throw err;
  }
});

// POST /api/attendance/bulk
router.post('/bulk', (req, res) => {
  const db = getDb();
  const { date, records, recorded_by } = req.body;
  if (!date || !Array.isArray(records) || records.length === 0)
    return res.status(400).json({ error: 'date and a non-empty records array are required.' });

  const tryInsert = db.prepare(`
    INSERT OR IGNORE INTO attendance (child_id, date, status, remarks, recorded_by)
    VALUES (?, ?, ?, ?, ?)
  `);
  const doUpdate = db.prepare(`
    UPDATE attendance SET status = ?, remarks = ?, recorded_by = ?
    WHERE child_id = ? AND date = ?
  `);

  const bulkInsert = db.transaction((items) => {
    const results = [];
    for (const rec of items) {
      if (!rec.child_id) continue;
      const st = rec.status || 'Present';
      if (!VALID_STATUS.includes(st)) continue;
      tryInsert.run(rec.child_id, date, st, rec.remarks || null, recorded_by || null);
      doUpdate.run(st, rec.remarks || null, recorded_by || null, rec.child_id, date);
      results.push({ child_id: rec.child_id });
    }
    return results;
  });

  const results = bulkInsert(records);
  res.json({ message: `Attendance saved for ${results.length} children.`, date, results });
});

// PUT /api/attendance/:id
router.put('/:id', (req, res) => {
  const db       = getDb();
  const { status, remarks } = req.body;
  if (status && !VALID_STATUS.includes(status))
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUS.join(', ')}.` });

  const existing = db.prepare(`SELECT * FROM attendance WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Attendance record not found.' });

  db.prepare(`UPDATE attendance SET status = ?, remarks = ? WHERE id = ?`)
    .run(status ?? existing.status, remarks ?? existing.remarks, req.params.id);
  res.json({ message: 'Attendance updated.' });
});

// DELETE /api/attendance/:id
router.delete('/:id', (req, res) => {
  const db     = getDb();
  const result = db.prepare(`DELETE FROM attendance WHERE id = ?`).run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Attendance record not found.' });
  res.json({ message: 'Attendance record deleted.' });
});

module.exports = router;
