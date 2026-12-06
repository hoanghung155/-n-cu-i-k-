/**
 * Database connection pool using mssql
 * Mold & Tooling Inventory Management System
 */

'use strict';

const sql = require('mssql');
require('dotenv').config();

const config = {
  server: process.env.DB_SERVER || 'localhost',
  port: parseInt(process.env.DB_PORT || '1433', 10),
  database: process.env.DB_DATABASE || 'MoldInventoryDB',
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD || '',
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERT !== 'false',
    enableArithAbort: true,
  },
  pool: {
    min: parseInt(process.env.DB_POOL_MIN || '2', 10),
    max: parseInt(process.env.DB_POOL_MAX || '10', 10),
    idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000', 10),
  },
  connectionTimeout: 15000,
  requestTimeout: 30000,
};

/** @type {sql.ConnectionPool | null} */
let pool = null;

/**
 * Get or create the shared connection pool
 * @returns {Promise<sql.ConnectionPool>}
 */
async function getPool() {
  if (pool && pool.connected) return pool;

  try {
    pool = await sql.connect(config);
    console.log('[DB] Connection pool established.');

    pool.on('error', (err) => {
      console.error('[DB] Pool error:', err.message);
      pool = null;
    });

    return pool;
  } catch (err) {
    console.error('[DB] Failed to connect:', err.message);
    pool = null;
    throw err;
  }
}

/**
 * Execute a stored procedure with named parameters.
 * @param {string} spName - Stored procedure name
 * @param {Array<{name: string, type: any, value: any}>} params
 * @returns {Promise<sql.IResult<any>>}
 */
async function execSP(spName, params = []) {
  const conn = await getPool();
  const request = conn.request();

  for (const p of params) {
    if (p.tvp) {
      // Table-valued parameter
      request.input(p.name, p.type, p.value);
    } else {
      request.input(p.name, p.type, p.value);
    }
  }

  return request.execute(spName);
}

module.exports = { getPool, execSP, sql };
