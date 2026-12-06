/**
 * Express Application Entry Point
 * Mold & Tooling Inventory Management System
 */

'use strict';

require('dotenv').config();

const express  = require('express');
const cors     = require('cors');
const morgan   = require('morgan');
const { getPool } = require('./db/pool');
const toolRoutes  = require('./routes/toolRoutes');

const app  = express();
const PORT = process.env.PORT || 3001;

// ============================================================
// Middleware
// ============================================================
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// ============================================================
// Routes
// ============================================================
app.use('/api/tools', toolRoutes);

// Health check
app.get('/health', async (req, res) => {
  try {
    const pool = await getPool();
    const result = await pool.request().query('SELECT 1 AS ok');
    res.json({ status: 'ok', db: result.recordset[0].ok === 1 ? 'connected' : 'error' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', message: err.message });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error('[GlobalError]', err);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

// ============================================================
// Start Server
// ============================================================
(async () => {
  // Try to connect to DB but don't block startup on failure
  try {
    await getPool();
    console.log('[DB] Connected successfully.');
  } catch (err) {
    console.warn(`[DB] Connection failed: ${err.message}`);
    console.warn('[DB] Running in MOCK DATA mode — UI fully functional, data not persisted.');
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 Mold Inventory API running on http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/health`);
    console.log(`🔧 API Base:     http://localhost:${PORT}/api/tools\n`);
  });
})();
