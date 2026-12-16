const express   = require('express');
const router    = express.Router();
const { getDb } = require('../db/db');

// GET /api/reports/enrollment-summary
router.get('/enrollment-summary', (req, res) => {
  const db = getDb();
  const { year, gender, age, age_min, age_max, status = 'Active' } = req.query;

  let where = `WHERE 1=1`;
  const params = [];
  if (status)  { where += ` AND status = ?`;           params.push(status); }
  if (year)    { where += ` AND enrollment_year = ?`;  params.push(Number(year)); }
  if (gender)  { where += ` AND gender = ?`;           params.push(gender); }
  if (age)     { where += ` AND age = ?`;              params.push(Number(age)); }
  if (age_min) { where += ` AND age >= ?`;             params.push(Number(age_min)); }
  if (age_max) { where += ` AND age <= ?`;             params.push(Number(age_max)); }

  const total    = db.prepare(`SELECT COUNT(*) AS count FROM children ${where}`).get(...params).count;
  const byGender = db.prepare(`SELECT gender, COUNT(*) AS count FROM children ${where} GROUP BY gender`).all(...params);
  const byAge    = db.prepare(`SELECT age, COUNT(*) AS count FROM children ${where} GROUP BY age ORDER BY age`).all(...params);
  const byYear   = db.prepare(`SELECT enrollment_year AS year, COUNT(*) AS count FROM children ${where} GROUP BY enrollment_year ORDER BY enrollment_year DESC`).all(...params);

  // Status breakdown (no extra filters)
  const byStatus = db.prepare(`SELECT status, COUNT(*) AS count FROM children GROUP BY status`).all();

  res.json({ total, byGender, byAge, byYear, byStatus, filters: { year, gender, age, age_min, age_max, status } });
});

// GET /api/reports/enrollment-comparison
router.get('/enrollment-comparison', (req, res) => {
  const db = getDb();
  const currentYear  = req.query.current_year  ? Number(req.query.current_year)  : new Date().getFullYear();
  const previousYear = req.query.previous_year ? Number(req.query.previous_year) : currentYear - 1;

  const summary = (year) => {
    const total  = db.prepare(`SELECT COUNT(*) AS count FROM children WHERE enrollment_year = ?`).get(year).count;
    const male   = db.prepare(`SELECT COUNT(*) AS count FROM children WHERE enrollment_year = ? AND gender = 'Male'`).get(year).count;
    const female = db.prepare(`SELECT COUNT(*) AS count FROM children WHERE enrollment_year = ? AND gender = 'Female'`).get(year).count;
    const byAge  = db.prepare(`SELECT age, COUNT(*) AS count FROM children WHERE enrollment_year = ? GROUP BY age ORDER BY age`).all(year);
    return { year, total, male, female, byAge };
  };

  const current  = summary(currentYear);
  const previous = summary(previousYear);
  res.json({ current, previous, growth: current.total - previous.total });
});

// GET /api/reports/attendance-summary
router.get('/attendance-summary', (req, res) => {
  const db = getDb();
  const { year, month, child_id } = req.query;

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

  const totals = db.prepare(`
    SELECT COUNT(CASE WHEN a.status = 'Present' THEN 1 END) AS present,
           COUNT(CASE WHEN a.status = 'Absent'  THEN 1 END) AS absent,
           COUNT(CASE WHEN a.status = 'Late'    THEN 1 END) AS late,
           COUNT(CASE WHEN a.status = 'Excused' THEN 1 END) AS excused,
           COUNT(a.id) AS total_records
    FROM children c LEFT JOIN attendance a ON a.child_id = c.id ${where}
  `).get(...params);

  let dailyWhere  = `WHERE 1=1`;
  const dailyP    = [];
  if (year)  { dailyWhere += ` AND strftime('%Y', date) = ?`; dailyP.push(String(year)); }
  if (month) { dailyWhere += ` AND strftime('%m', date) = ?`; dailyP.push(String(month).padStart(2, '0')); }

  const daily = db.prepare(`
    SELECT date,
           COUNT(CASE WHEN status = 'Present' THEN 1 END) AS present,
           COUNT(CASE WHEN status = 'Absent'  THEN 1 END) AS absent,
           COUNT(CASE WHEN status = 'Late'    THEN 1 END) AS late,
           COUNT(CASE WHEN status = 'Excused' THEN 1 END) AS excused
    FROM attendance ${dailyWhere}
    GROUP BY date ORDER BY date DESC
  `).all(...dailyP);

  res.json({ totals, perChild, daily, filters: { year, month, child_id } });
});

// GET /api/reports/age-distribution
router.get('/age-distribution', (req, res) => {
  const db = getDb();
  const { year } = req.query;
  let where = `WHERE status = 'Active'`;
  const params = [];
  if (year) { where += ` AND enrollment_year = ?`; params.push(Number(year)); }
  const data = db.prepare(`
    SELECT age, gender, COUNT(*) AS count FROM children ${where}
    GROUP BY age, gender ORDER BY age
  `).all(...params);
  res.json(data);
});

// GET /api/reports/available-years
router.get('/available-years', (_req, res) => {
  const db    = getDb();
  const years = db.prepare(`SELECT DISTINCT enrollment_year AS year FROM children ORDER BY enrollment_year DESC`).all();
  res.json(years.map(r => r.year));
});

module.exports = router;
