'use strict';

const toolTypes = [
  { TypeName: '楦头 Lasts' },
  { TypeName: '斩刀 CuttingDie' },
  { TypeName: '热压模 HeatPress' },
];

const tools = [
  // ON Brand — Lasts (楦头)
  { ToolID: 1, ToolCode: '11-015-M-MID', ToolType: '楦头 Lasts',       PartName: 'Middle sole last (M)',    BrandName: 'ON',   ShoeModel: 'Cloudboom Strike 2',    Spec: 'M size' },
  { ToolID: 2, ToolCode: '11-015-F-MID', ToolType: '楦头 Lasts',       PartName: 'Middle sole last (F)',    BrandName: 'ON',   ShoeModel: 'Cloudboom Strike 2',    Spec: 'F size' },
  { ToolID: 3, ToolCode: '11-007-W-LOW', ToolType: '楦头 Lasts',       PartName: 'Low sole last (W)',       BrandName: 'ON',   ShoeModel: 'Cloudmonster 3 Hyper',  Spec: 'W size' },
  { ToolID: 4, ToolCode: '11-007-M-LOW', ToolType: '楦头 Lasts',       PartName: 'Low sole last (M)',       BrandName: 'ON',   ShoeModel: 'Cloudmonster 3 Hyper',  Spec: 'M size' },
  { ToolID: 5, ToolCode: '33-010-HP-MOL',ToolType: '热压模 HeatPress', PartName: 'Outsole heat press mold', BrandName: 'ON',   ShoeModel: 'Cloudboom Max',         Spec: 'Standard' },
  { ToolID: 6, ToolCode: '20764-C',      ToolType: '楦头 Lasts',       PartName: 'Volt series last',        BrandName: 'ON',   ShoeModel: 'CLOUDBOOM VOLT',        Spec: 'Universal' },
  // PUMA Brand — Cutting Dies (斩刀)
  { ToolID: 7, ToolCode: '22-030-SD-CUT',ToolType: '斩刀 CuttingDie',  PartName: 'Side cutting die',        BrandName: 'PUMA', ShoeModel: 'Speed Cat OG',          Spec: '30mm' },
  { ToolID: 8, ToolCode: '22-040-LP-CUT',ToolType: '斩刀 CuttingDie',  PartName: 'Lace panel cutting die',  BrandName: 'PUMA', ShoeModel: 'Speed Beast',           Spec: '40mm' },
  // PUMA Brand — HeatPress (热压模)
  { ToolID: 9, ToolCode: '33-020-HP-MOL',ToolType: '热压模 HeatPress', PartName: 'Midsole heat press mold', BrandName: 'PUMA', ShoeModel: 'Speed Beast',           Spec: 'Wide' },
];

const locations = [
  { LocationID: 1, LocationCode: 'A-01-01', Zone: 'Zone-A', Description: '棚A 第1列 第1格' },
  { LocationID: 2, LocationCode: 'A-01-02', Zone: 'Zone-A', Description: '棚A 第1列 第2格' },
  { LocationID: 3, LocationCode: 'A-02-01', Zone: 'Zone-A', Description: '棚A 第2列 第1格' },
  { LocationID: 4, LocationCode: 'B-01-01', Zone: 'Zone-B', Description: '棚B 第1列 第1格' },
  { LocationID: 5, LocationCode: 'B-02-01', Zone: 'Zone-B', Description: '棚B 第2列 第1格' },
];

// In-memory stock store (keyed by "ToolCode|Size|LocationCode")
const stockStore = {};

// Initialise default stock
const SIZES = ['7#','7.5#','8#','8.5#','9#','9.5#','10#'];
for (const t of tools) {
  for (const s of SIZES) {
    const key = `${t.ToolCode}|${s}|A-01-01`;
    stockStore[key] = {
      ToolCode: t.ToolCode, PartName: t.PartName, ToolType: t.ToolType,
      BrandName: t.BrandName, ShoeModel: t.ShoeModel,
      Size: s, LocationCode: 'A-01-01', Zone: 'Zone-A',
      CurrentQty: Math.floor(Math.random() * 30), MaxQty: 50
    };
  }
}

// In-memory transaction log
const transLog = [];

// Active borrow store
const borrowStore = [];

module.exports = { toolTypes, tools, locations, transLog, borrowStore, stockStore, SIZES };
