const express   = require('express');
const router    = express.Router();
const { getDb } = require('../db/db');

function computeAge(birthDate) {
  const today = new Date();
  const dob   = new Date(birthDate);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

// GET /api/enrollment
router.get('/', (req, res) => {
  const db = getDb();
  const { search, gender, status, year } = req.query;
  let query = `SELECT * FROM children WHERE 1=1`;
  const params = [];
  if (search) { query += ` AND (first_name LIKE ? OR last_name LIKE ? OR lrn LIKE ?)`; const l = `%${search}%`; params.push(l, l, l); }
  if (gender) { query += ` AND gender = ?`;          params.push(gender); }
  if (status) { query += ` AND status = ?`;          params.push(status); }
  if (year)   { query += ` AND enrollment_year = ?`; params.push(year);   }
  query += ` ORDER BY last_name, first_name`;
  res.json(db.prepare(query).all(...params));
});

// GET /api/enrollment/:id
router.get('/:id', (req, res) => {
  const db    = getDb();
  const child = db.prepare(`SELECT * FROM children WHERE id = ?`).get(req.params.id);
  if (!child) return res.status(404).json({ error: 'Child not found.' });
  res.json(child);
});

// POST /api/enrollment
router.post('/', (req, res) => {
  const db = getDb();
  const {
    lrn, first_name, middle_name, last_name, birth_date, gender,
    address, guardian_name, guardian_contact, guardian_relation,
    enrollment_year, enrollment_date, status = 'Active', photo_url, notes,
    // Optional: create a parent account at the same time
    parent_username, parent_password,
  } = req.body;

  if (!first_name || !last_name || !birth_date || !gender || !guardian_name || !enrollment_year)
    return res.status(400).json({ error: 'first_name, last_name, birth_date, gender, guardian_name, and enrollment_year are required.' });
  if (!['Male', 'Female'].includes(gender))
    return res.status(400).json({ error: 'gender must be Male or Female.' });

  const age = computeAge(birth_date);

  const doEnroll = db.transaction(() => {
    // Create parent user first if credentials provided
    let parent_user_id = null;
    if (parent_username && parent_password) {
      const pResult = db.prepare(`
        INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, 'parent')
      `).run(parent_username, parent_password, guardian_name);
      parent_user_id = pResult.lastInsertRowid;
    }

    const result = db.prepare(`
      INSERT INTO children
        (lrn, first_name, middle_name, last_name, birth_date, age, gender,
         address, guardian_name, guardian_contact, guardian_relation,
         enrollment_year, enrollment_date, status, photo_url, notes, parent_user_id)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      lrn || null, first_name, middle_name || null, last_name, birth_date, age, gender,
      address || null, guardian_name, guardian_contact || null, guardian_relation || null,
      enrollment_year, enrollment_date || new Date().toISOString().split('T')[0],
      status, photo_url || null, notes || null, parent_user_id,
    );

    return { childId: result.lastInsertRowid, parent_user_id };
  });

  try {
    const { childId, parent_user_id } = doEnroll();
    const child = db.prepare(`SELECT * FROM children WHERE id = ?`).get(childId);
    res.status(201).json({
      message: 'Child enrolled successfully.',
      child,
      parent_account_created: !!parent_user_id,
    });
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'A child with this LRN or a user with this username already exists.' });
    throw err;
  }
});

// PUT /api/enrollment/:id
router.put('/:id', (req, res) => {
  const db       = getDb();
  const existing = db.prepare(`SELECT * FROM children WHERE id = ?`).get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Child not found.' });

  const {
    lrn, first_name, middle_name, last_name, birth_date, gender,
    address, guardian_name, guardian_contact, guardian_relation,
    enrollment_year, enrollment_date, status, photo_url, notes,
  } = req.body;

  const bd  = birth_date || existing.birth_date;
  const age = computeAge(bd);

  try {
    db.prepare(`
      UPDATE children SET
        lrn = ?, first_name = ?, middle_name = ?, last_name = ?,
        birth_date = ?, age = ?, gender = ?, address = ?,
        guardian_name = ?, guardian_contact = ?, guardian_relation = ?,
        enrollment_year = ?, enrollment_date = ?, status = ?,
        photo_url = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      lrn               ?? existing.lrn,
      first_name        ?? existing.first_name,
      middle_name       ?? existing.middle_name,
      last_name         ?? existing.last_name,
      bd, age,
      gender            ?? existing.gender,
      address           ?? existing.address,
      guardian_name     ?? existing.guardian_name,
      guardian_contact  ?? existing.guardian_contact,
      guardian_relation ?? existing.guardian_relation,
      enrollment_year   ?? existing.enrollment_year,
      enrollment_date   ?? existing.enrollment_date,
      status            ?? existing.status,
      photo_url         ?? existing.photo_url,
      notes             ?? existing.notes,
      req.params.id,
    );
    const updated = db.prepare(`SELECT * FROM children WHERE id = ?`).get(req.params.id);
    res.json({ message: 'Child record updated.', child: updated });
  } catch (err) {
    if (err.message.includes('UNIQUE'))
      return res.status(409).json({ error: 'LRN already in use by another record.' });
    throw err;
  }
});

// PATCH /api/enrollment/:id/status
router.patch('/:id/status', (req, res) => {
  const db     = getDb();
  const { status } = req.body;
  const valid  = ['Active', 'Inactive', 'Graduated'];
  if (!valid.includes(status))
    return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}.` });

  const result = db.prepare(`
    UPDATE children SET status = ?, updated_at = datetime('now') WHERE id = ?
  `).run(status, req.params.id);

  if (result.changes === 0) return res.status(404).json({ error: 'Child not found.' });
  res.json({ message: `Status updated to ${status}.` });
});

// DELETE /api/enrollment/:id
router.delete('/:id', (req, res) => {
  const db     = getDb();
  const result = db.prepare(`DELETE FROM children WHERE id = ?`).run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Child not found.' });
  res.json({ message: 'Child record deleted.' });
});

module.exports = router;
