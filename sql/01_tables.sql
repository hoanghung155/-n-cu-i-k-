-- ============================================================
-- Mold & Tooling Inventory Management System
-- Database: MoldInventoryDB
-- Script 01: Table Creation
-- ============================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'MoldInventoryDB')
BEGIN
    CREATE DATABASE MoldInventoryDB;
END
GO

USE MoldInventoryDB;
GO

-- ============================================================
-- Table: Tool_Master
-- Stores master data for all tool types
-- ============================================================
IF OBJECT_ID('dbo.Tool_Master', 'U') IS NOT NULL DROP TABLE dbo.Tool_Master;
GO

CREATE TABLE dbo.Tool_Master (
    ToolID         INT IDENTITY(1,1) PRIMARY KEY,
    ToolCode       NVARCHAR(50)  NOT NULL UNIQUE,  -- e.g. 11-015-M-MID
    ToolType       NVARCHAR(50)  NOT NULL,          -- Lasts(楦头) / CuttingDie(斩刀) / HeatPressMold(热压模)
    PartName       NVARCHAR(100) NOT NULL,          -- Part name / description
    BrandName      NVARCHAR(50)  NULL,              -- e.g. ON, PUMA, NIKE
    CustomerCode   AS (BrandName + '-' + ToolCode) PERSISTED, -- Auto-generated: BrandName-ToolCode
    ShoeModel      NVARCHAR(200) NULL,              -- Shoe model name e.g. Cloudboom Strike 2
    Spec           NVARCHAR(200) NULL,
    IsActive       BIT           NOT NULL DEFAULT 1,
    CreatedAt      DATETIME2     NOT NULL DEFAULT GETDATE(),
    UpdatedAt      DATETIME2     NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- Table: Inventory_Location
-- Warehouse zone / shelf locations
-- ============================================================
IF OBJECT_ID('dbo.Inventory_Location', 'U') IS NOT NULL DROP TABLE dbo.Inventory_Location;
GO

CREATE TABLE dbo.Inventory_Location (
    LocationID   INT IDENTITY(1,1) PRIMARY KEY,
    LocationCode NVARCHAR(50)  NOT NULL UNIQUE,  -- e.g. A-01-03
    Zone         NVARCHAR(50)  NOT NULL,          -- e.g. Zone-A
    Description  NVARCHAR(200) NULL,
    IsActive     BIT           NOT NULL DEFAULT 1
);
GO

-- ============================================================
-- Table: Production_Line
-- Target delivery lines (交货单位)
-- ============================================================
IF OBJECT_ID('dbo.Production_Line', 'U') IS NOT NULL DROP TABLE dbo.Production_Line;
GO

CREATE TABLE dbo.Production_Line (
    LineID       INT IDENTITY(1,1) PRIMARY KEY,
    LineCode     NVARCHAR(50)  NOT NULL UNIQUE,
    LineName     NVARCHAR(100) NOT NULL,
    IsActive     BIT           NOT NULL DEFAULT 1
);
GO

-- ============================================================
-- Table: Inventory_Stock
-- Current stock levels per tool + size + location
-- ============================================================
IF OBJECT_ID('dbo.Inventory_Stock', 'U') IS NOT NULL DROP TABLE dbo.Inventory_Stock;
GO

CREATE TABLE dbo.Inventory_Stock (
    StockID      INT IDENTITY(1,1) PRIMARY KEY,
    ToolID       INT            NOT NULL REFERENCES dbo.Tool_Master(ToolID),
    Size         NVARCHAR(20)   NOT NULL,          -- e.g. 7#, 7.5#, 8#
    LocationID   INT            NOT NULL REFERENCES dbo.Inventory_Location(LocationID),
    CurrentQty   INT            NOT NULL DEFAULT 0,
    MaxQty       INT            NOT NULL DEFAULT 100,
    UpdatedAt    DATETIME2      NOT NULL DEFAULT GETDATE(),
    CONSTRAINT UQ_Stock UNIQUE (ToolID, Size, LocationID)
);
GO

-- ============================================================
-- Table: Transaction_Log
-- Full audit trail of all inbound/outbound transactions
-- ============================================================
IF OBJECT_ID('dbo.Transaction_Log', 'U') IS NOT NULL DROP TABLE dbo.Transaction_Log;
GO

CREATE TABLE dbo.Transaction_Log (
    TransID      BIGINT IDENTITY(1,1) PRIMARY KEY,
    TransType    CHAR(3)        NOT NULL CHECK (TransType IN ('IN', 'OUT')),
    ToolID       INT            NOT NULL REFERENCES dbo.Tool_Master(ToolID),
    Size         NVARCHAR(20)   NOT NULL,
    LocationID   INT            NOT NULL REFERENCES dbo.Inventory_Location(LocationID),
    LineID       INT            NULL REFERENCES dbo.Production_Line(LineID),
    Qty          INT            NOT NULL CHECK (Qty > 0),
    ToolCode     NVARCHAR(50)   NOT NULL,  -- denormalized for fast query
    PartName     NVARCHAR(100)  NOT NULL,  -- denormalized for fast query
    LocationCode NVARCHAR(50)   NOT NULL,  -- denormalized for fast query
    Operator     NVARCHAR(100)  NOT NULL,
    Remark       NVARCHAR(500)  NULL,
    TransTime    DATETIME2      NOT NULL DEFAULT GETDATE()
);
GO

-- ============================================================
-- Indexes for performance
-- ============================================================
CREATE INDEX IX_Transaction_Log_ToolID    ON dbo.Transaction_Log(ToolID);
CREATE INDEX IX_Transaction_Log_TransTime ON dbo.Transaction_Log(TransTime);
CREATE INDEX IX_Transaction_Log_TransType ON dbo.Transaction_Log(TransType);
CREATE INDEX IX_Inventory_Stock_ToolID    ON dbo.Inventory_Stock(ToolID);
GO

-- ============================================================
-- Seed Data: Tool Types reference data
-- ============================================================
INSERT INTO dbo.Inventory_Location (LocationCode, Zone, Description) VALUES
('A-01-01', 'Zone-A', N'棚A 第1列 第1格'),
('A-01-02', 'Zone-A', N'棚A 第1列 第2格'),
('A-02-01', 'Zone-A', N'棚A 第2列 第1格'),
('B-01-01', 'Zone-B', N'棚B 第1列 第1格'),
('B-02-01', 'Zone-B', N'棚B 第2列 第1格');
GO

INSERT INTO dbo.Production_Line (LineCode, LineName) VALUES
('LINE-01', N'生产线 01'),
('LINE-02', N'生产线 02'),
('LINE-03', N'生产线 03'),
('LINE-04', N'生产线 04');
GO

INSERT INTO dbo.Tool_Master (ToolCode, ToolType, PartName, BrandName, ShoeModel, Spec) VALUES
('11-015-M-MID',  N'楦头 Lasts',        N'Middle sole last',         'ON',   N'Cloudboom Strike 2',      N'M size'),
('11-007-W-LOW',  N'楦头 Lasts',        N'Low sole last',            'ON',   N'Cloudmonster 3 Hyper',    N'W size'),
('22-030-SD-CUT', N'斩刀 CuttingDie',   N'Side cutting die',         'PUMA', N'Speed Cat OG',            N'30mm'),
('22-040-LP-CUT', N'斩刀 CuttingDie',   N'Lace panel cutting die',   'PUMA', N'Speed Beast',             N'40mm'),
('33-010-HP-MOL', N'热压模 HeatPress',  N'Outsole heat press mold',  'ON',   N'Cloudboom Max',           N'Standard'),
('20764-C',       N'楦头 Lasts',        N'Volt series last',         'ON',   N'CLOUDBOOM VOLT',          N'Universal');
GO

-- Initialize stock for demo
INSERT INTO dbo.Inventory_Stock (ToolID, Size, LocationID, CurrentQty, MaxQty)
SELECT t.ToolID, s.Size, l.LocationID, 10, 100
FROM dbo.Tool_Master t
CROSS JOIN (VALUES ('7#'),('8#'),('9#'),('10#')) AS s(Size)
CROSS JOIN dbo.Inventory_Location l
WHERE l.LocationCode = 'A-01-01';
GO

PRINT 'Tables created and seed data inserted successfully.';
GO
