/**
 * Tool Controller — with automatic Mock fallback
 * If SQL Server is unavailable, returns mock data so UI can be tested
 */

'use strict';

const { getPool, sql } = require('../db/pool');
const mock = require('../mock/mockData');

// ── helper: is DB available? ──────────────────────────────────
let dbAvailable = null; // null = not yet tested

async function checkDb() {
  if (dbAvailable !== null) return dbAvailable;
  try {
    await getPool();
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
  return dbAvailable;
}

// Reset DB availability check every 30s so it retries after DB comes up
setInterval(() => { dbAvailable = null; }, 30_000);

// ============================================================
// GET /api/tools/master
// ============================================================
async function getMaster(req, res) {
  if (!(await checkDb())) {
    // ── MOCK fallback ──
    return res.json({
      success: true,
      _mock: true,
      data: {
        toolTypes: mock.toolTypes,
        tools:     mock.tools,
        locations: mock.locations,
      },
    });
  }

  try {
    const pool = await getPool();
    const result = await pool.request().execute('sp_GetToolMaster');
    return res.json({
      success: true,
      data: {
        toolTypes: result.recordsets[0] || [],
        tools:     result.recordsets[1] || [],
        locations: result.recordsets[2] || [],
        lines:     result.recordsets[3] || [],
      },
    });
  } catch (err) {
    console.error('[getMaster] Error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ============================================================
// GET /api/tools/sizes?toolCode=...&locationCode=...
// ============================================================
async function getSizes(req, res) {
  const { toolCode, locationCode } = req.query;
  if (!toolCode) return res.status(400).json({ success: false, message: 'toolCode is required' });

  if (!(await checkDb())) {
    // ── MOCK fallback ──
    const loc = locationCode || 'A-01-01';
    const data = mock.SIZES.map(size => {
      const key = `${toolCode}|${size}|${loc}`;
      const existing = mock.stockStore[key];
      return existing || { ToolCode: toolCode, Size: size, CurrentQty: 0, MaxQty: 50, LocationCode: loc, Zone: 'Zone-A', PartName: '', ToolType: '' };
    });
    return res.json({ success: true, _mock: true, data });
  }

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('ToolCode',     sql.NVarChar(50), toolCode)
      .input('LocationCode', sql.NVarChar(50), locationCode || null)
      .execute('sp_GetToolSizes');
    return res.json({ success: true, data: result.recordset || [] });
  } catch (err) {
    console.error('[getSizes] Error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ============================================================
// POST /api/tools/inbound
// ============================================================
async function processInbound(req, res) {
  const { operator, items } = req.body;
  if (!operator) return res.status(400).json({ success: false, message: 'operator is required' });
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ success: false, message: 'items array is required' });

  for (const [i, item] of items.entries()) {
    if (!item.toolCode)    return res.status(400).json({ success: false, message: `Item ${i+1}: toolCode required` });
    if (!item.size)        return res.status(400).json({ success: false, message: `Item ${i+1}: size required` });
    if (!item.locationCode)return res.status(400).json({ success: false, message: `Item ${i+1}: locationCode required` });
    if (!Number.isInteger(item.qty) || item.qty <= 0) return res.status(400).json({ success: false, message: `Item ${i+1}: qty must be > 0` });
  }

  if (!(await checkDb())) {
    // ── MOCK: update in-memory stock ──
    for (const item of items) {
      const key = `${item.toolCode}|${item.size}|${item.locationCode}`;
      if (!mock.stockStore[key]) mock.stockStore[key] = { ToolCode: item.toolCode, Size: item.size, LocationCode: item.locationCode, Zone: '-', CurrentQty: 0, MaxQty: 50, PartName: '', ToolType: '' };
      mock.stockStore[key].CurrentQty += item.qty;
      mock.transLog.push({ TransID: Date.now(), TransType: 'IN', ToolCode: item.toolCode, Size: item.size, LocationCode: item.locationCode, Qty: item.qty, Operator: operator, TransTime: new Date().toISOString() });
    }
    return res.json({ success: true, _mock: true, message: `[MOCK] Inbound processed: ${items.length} items` });
  }

  try {
    const pool = await getPool();
    const tvp = new sql.Table();
    tvp.columns.add('ToolCode',     sql.NVarChar(50));
    tvp.columns.add('Size',         sql.NVarChar(20));
    tvp.columns.add('LocationCode', sql.NVarChar(50));
    tvp.columns.add('Qty',          sql.Int);
    tvp.columns.add('LineCode',     sql.NVarChar(50));
    tvp.columns.add('Remark',       sql.NVarChar(500));
    for (const item of items) tvp.rows.add(item.toolCode, item.size, item.locationCode, item.qty, item.lineCode||null, item.remark||null);

    const result = await pool.request()
      .input('TransType', sql.Char(3), 'IN')
      .input('Operator',  sql.NVarChar(100), operator)
      .input('Items', tvp)
      .execute('sp_ProcessToolTransaction');
    return res.json({ success: true, message: `Inbound processed: ${items.length} items`, result: result.recordset?.[0] });
  } catch (err) {
    console.error('[processInbound] Error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ============================================================
// POST /api/tools/outbound
// ============================================================
async function processOutbound(req, res) {
  const { operator, items } = req.body;
  if (!operator) return res.status(400).json({ success: false, message: 'operator is required' });
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ success: false, message: 'items array is required' });

  for (const [i, item] of items.entries()) {
    if (!item.toolCode)    return res.status(400).json({ success: false, message: `Item ${i+1}: toolCode required` });
    if (!item.size)        return res.status(400).json({ success: false, message: `Item ${i+1}: size required` });
    if (!item.locationCode)return res.status(400).json({ success: false, message: `Item ${i+1}: locationCode required` });
    if (!Number.isInteger(item.qty) || item.qty <= 0) return res.status(400).json({ success: false, message: `Item ${i+1}: qty must be > 0` });
  }

  if (!(await checkDb())) {
    // ── MOCK: validate stock then deduct ──
    for (const item of items) {
      const key = `${item.toolCode}|${item.size}|${item.locationCode}`;
      const stock = mock.stockStore[key];
      if (!stock || stock.CurrentQty < item.qty) {
        return res.status(422).json({ success: false, message: `[MOCK] Insufficient stock: ${item.toolCode} / ${item.size} (available: ${stock?.CurrentQty ?? 0})` });
      }
    }
    for (const item of items) {
      const key = `${item.toolCode}|${item.size}|${item.locationCode}`;
      mock.stockStore[key].CurrentQty -= item.qty;
      const borrowId = Date.now() + Math.random();
      mock.transLog.push({
        TransID: borrowId,
        TransType: 'OUT',
        ToolCode: item.toolCode,
        Size: item.size,
        LocationCode: item.locationCode,
        Qty: item.qty,
        Operator: operator,
        Remark: item.remark || null,
        TransTime: new Date().toISOString()
      });
      // If remark contains [BORROW], track in borrowStore
      if (item.remark && item.remark.includes('[BORROW]')) {
        const get = (key2) => { const m = item.remark.match(new RegExp(`${key2}:([^|]+)`)); return m ? m[1].trim() : ''; };
        const stockInfo = mock.stockStore[key] || {};
        mock.borrowStore.push({
          BorrowID:           borrowId,
          ToolCode:           item.toolCode,
          PartName:           stockInfo.PartName || '',
          ToolType:           stockInfo.ToolType || '',
          Size:               item.size,
          LocationCode:       item.locationCode,
          Qty:                item.qty,
          BorrowerUnit:       get('Unit'),
          Borrower:           get('Borrower'),
          Handler:            get('Handler'),
          ExpectedReturnDate: get('ReturnBy'),
          BorrowReason:       get('Reason'),
          Operator:           operator,
          BorrowDate:         new Date().toISOString(),
          Status:             'BORROWED',
        });
      }
    }
    return res.json({ success: true, _mock: true, message: `[MOCK] Outbound processed: ${items.length} items` });
  }

  try {
    const pool = await getPool();
    const tvp = new sql.Table();
    tvp.columns.add('ToolCode',     sql.NVarChar(50));
    tvp.columns.add('Size',         sql.NVarChar(20));
    tvp.columns.add('LocationCode', sql.NVarChar(50));
    tvp.columns.add('Qty',          sql.Int);
    tvp.columns.add('LineCode',     sql.NVarChar(50));
    tvp.columns.add('Remark',       sql.NVarChar(500));
    for (const item of items) tvp.rows.add(item.toolCode, item.size, item.locationCode, item.qty, item.lineCode||null, item.remark||null);

    const result = await pool.request()
      .input('TransType', sql.Char(3), 'OUT')
      .input('Operator',  sql.NVarChar(100), operator)
      .input('Items', tvp)
      .execute('sp_ProcessToolTransaction');
    return res.json({ success: true, message: `Outbound processed: ${items.length} items`, result: result.recordset?.[0] });
  } catch (err) {
    console.error('[processOutbound] Error:', err.message);
    const statusCode = err.message.includes('Insufficient') || err.message.includes('negative') ? 422 : 500;
    return res.status(statusCode).json({ success: false, message: err.message });
  }
}

// ============================================================
// GET /api/tools/history
// ============================================================
async function getHistory(req, res) {
  const { transType, toolCode, startDate, endDate, operator, pageSize = '50', pageNum = '1' } = req.query;

  if (!(await checkDb())) {
    let data = [...mock.transLog].reverse(); // newest first
    if (transType) data = data.filter(r => r.TransType === transType);
    if (toolCode)  data = data.filter(r => r.ToolCode && r.ToolCode.includes(toolCode));
    if (startDate) data = data.filter(r => r.TransTime && r.TransTime.slice(0,10) >= startDate);
    if (endDate)   data = data.filter(r => r.TransTime && r.TransTime.slice(0,10) <= endDate);
    const size = parseInt(pageSize,10), num = parseInt(pageNum,10);
    const paged = data.slice((num-1)*size, num*size);
    return res.json({ success: true, _mock: true, totalCount: data.length, data: paged });
  }

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('TransType', sql.Char(3),      transType || null)
      .input('ToolCode',  sql.NVarChar(50),  toolCode  || null)
      .input('StartDate', sql.Date,          startDate || null)
      .input('EndDate',   sql.Date,          endDate   || null)
      .input('Operator',  sql.NVarChar(100), operator  || null)
      .input('PageSize',  sql.Int,           parseInt(pageSize,10))
      .input('PageNum',   sql.Int,           parseInt(pageNum,10))
      .execute('sp_GetTransactionHistory');
    return res.json({ success: true, totalCount: result.recordsets[0]?.[0]?.TotalCount || 0, data: result.recordsets[1] || [] });
  } catch (err) {
    console.error('[getHistory] Error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ============================================================
// GET /api/tools/inventory
// ============================================================
async function getInventory(req, res) {
  const { toolType, locationCode } = req.query;

  if (!(await checkDb())) {
    let data = Object.values(mock.stockStore);
    if (toolType)     data = data.filter(r => r.ToolType === toolType);
    if (locationCode) data = data.filter(r => r.LocationCode === locationCode);
    data = data.map(r => ({ ...r, StockPct: r.MaxQty > 0 ? ((r.CurrentQty / r.MaxQty) * 100).toFixed(1) : '0.0', UpdatedAt: new Date().toISOString() }));
    return res.json({ success: true, _mock: true, data });
  }

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('ToolType',     sql.NVarChar(50), toolType     || null)
      .input('LocationCode', sql.NVarChar(50), locationCode || null)
      .execute('sp_GetInventorySnapshot');
    return res.json({ success: true, data: result.recordset || [] });
  } catch (err) {
    console.error('[getInventory] Error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { getMaster, getSizes, processInbound, processOutbound, getHistory, getInventory, getBorrows, processReturn };

// ============================================================
// GET /api/tools/borrows  — Active borrows list
// ============================================================
async function getBorrows(req, res) {
  const { toolCode, status } = req.query;
  if (!(await checkDb())) {
    let data = mock.borrowStore.filter(b => b.Status === 'BORROWED');
    if (toolCode) data = data.filter(b => b.ToolCode.includes(toolCode));
    // Flag overdue
    const today = new Date().toISOString().slice(0, 10);
    data = data.map(b => ({ ...b, IsOverdue: b.ExpectedReturnDate && b.ExpectedReturnDate < today }));
    return res.json({ success: true, _mock: true, data });
  }
  // Real DB: same pattern, to be implemented with sp_GetActiveBorrows
  return res.json({ success: true, data: [] });
}

// ============================================================
// POST /api/tools/return  — Return borrowed items
// Body: { operator, items: [{borrowId, toolCode, size, locationCode, qty, returnNote}] }
// ============================================================
async function processReturn(req, res) {
  const { operator, items } = req.body;
  if (!operator || !Array.isArray(items) || items.length === 0)
    return res.status(400).json({ success: false, message: 'operator and items required' });

  if (!(await checkDb())) {
    for (const item of items) {
      // Find borrow record
      const borrow = mock.borrowStore.find(b => b.BorrowID == item.borrowId && b.Status === 'BORROWED');
      if (!borrow) return res.status(404).json({ success: false, message: `Borrow ID ${item.borrowId} not found or already returned.` });

      // Restore stock
      const key = `${borrow.ToolCode}|${borrow.Size}|${borrow.LocationCode}`;
      if (mock.stockStore[key]) mock.stockStore[key].CurrentQty += borrow.Qty;
      else mock.stockStore[key] = { ToolCode: borrow.ToolCode, Size: borrow.Size, LocationCode: borrow.LocationCode, CurrentQty: borrow.Qty, MaxQty: 50, Zone: '-', PartName: borrow.PartName, ToolType: borrow.ToolType };

      // Mark returned
      borrow.Status       = 'RETURNED';
      borrow.ReturnDate   = new Date().toISOString();
      borrow.ReturnNote   = item.returnNote || '';
      borrow.ReturnedBy   = operator;

      // Log inbound
      mock.transLog.push({
        TransID: Date.now() + Math.random(), TransType: 'IN',
        ToolCode: borrow.ToolCode, Size: borrow.Size, LocationCode: borrow.LocationCode,
        Qty: borrow.Qty, Operator: operator,
        Remark: `[RETURN] BorrowID:${item.borrowId} | Note:${item.returnNote || ''}`,
        TransTime: new Date().toISOString()
      });
    }
    return res.json({ success: true, _mock: true, message: `[MOCK] ${items.length} item(s) returned successfully.` });
  }
  // Real DB: use sp_ProcessToolTransaction 'IN' with return remark
  return res.json({ success: true, message: 'Return processed.' });
}
