/**
 * Tool Routes
 * RESTful API routes for Mold & Tooling Inventory
 */

'use strict';

const { Router } = require('express');
const {
  getMaster,
  getSizes,
  processInbound,
  processOutbound,
  getHistory,
  getInventory,
  getBorrows,
  processReturn,
} = require('../controllers/toolController');

const router = Router();

// Master data (dropdowns)
router.get('/master', getMaster);

// Sizes + stock levels for a specific tool
router.get('/sizes', getSizes);

// Current inventory snapshot
router.get('/inventory', getInventory);

// Transaction history log
router.get('/history', getHistory);

// Inbound batch
router.post('/inbound', processInbound);

// Outbound batch
router.post('/outbound', processOutbound);

// Active borrows
router.get('/borrows', getBorrows);

// Return borrowed items
router.post('/return', processReturn);

module.exports = router;
