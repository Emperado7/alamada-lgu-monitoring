const express = require('express');
const cors    = require('cors');

const { initializeSchema } = require('./db/schema');
const { setDb }            = require('./db/db');

const authRoutes       = require('./routes/auth');
const enrollmentRoutes = require('./routes/enrollment');
const attendanceRoutes = require('./routes/attendance');
const reportsRoutes    = require('./routes/reports');
const parentRoutes     = require('./routes/parent');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    system: 'Alamada LGU Learning Center Monitoring System',
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/enrollment', enrollmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/reports',    reportsRoutes);
app.use('/api/parent',     parentRoutes);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

// ── Bootstrap: init DB first, then start listening ───────────────────────────
(async () => {
  try {
    const db = await initializeSchema();
    setDb(db);
    app.listen(PORT, () => {
      console.log(`[SERVER] Alamada LGU Monitoring System running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[FATAL] Could not initialize database:', err.message);
    process.exit(1);
  }
})();
