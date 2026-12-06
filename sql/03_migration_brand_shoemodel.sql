-- ============================================================
-- MoldInventoryDB — Migration 03: Add Brand / ShoeModel
-- Run this if you already have the DB from 01_tables.sql
-- (Skip if recreating from 01_tables.sql which already has these columns)
-- ============================================================

USE MoldInventoryDB;
GO

-- 1. Add columns if they don't exist yet
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tool_Master') AND name = 'BrandName')
    ALTER TABLE dbo.Tool_Master ADD BrandName NVARCHAR(50) NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tool_Master') AND name = 'ShoeModel')
    ALTER TABLE dbo.Tool_Master ADD ShoeModel NVARCHAR(200) NULL;
GO

-- CustomerCode computed column (BrandName + '-' + ToolCode)
-- Only add if column does not exist
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.Tool_Master') AND name = 'CustomerCode')
BEGIN
    ALTER TABLE dbo.Tool_Master
    ADD CustomerCode AS (ISNULL(BrandName, '') + '-' + ToolCode) PERSISTED;
END
GO

-- 2. Update existing rows with brand + shoe model (matches mock data)
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'Cloudboom Strike 2'   WHERE ToolCode = '11-015-M-MID';
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'Cloudboom Strike 2'   WHERE ToolCode = '11-015-F-MID';
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'Cloudmonster 3 Hyper' WHERE ToolCode = '11-007-W-LOW';
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'Cloudmonster 3 Hyper' WHERE ToolCode = '11-007-M-LOW';
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'Cloudboom Max'         WHERE ToolCode = '33-010-HP-MOL';
UPDATE dbo.Tool_Master SET BrandName = 'ON',   ShoeModel = N'CLOUDBOOM VOLT'        WHERE ToolCode = '20764-C';
UPDATE dbo.Tool_Master SET BrandName = 'PUMA', ShoeModel = N'Speed Cat OG'          WHERE ToolCode = '22-030-SD-CUT';
UPDATE dbo.Tool_Master SET BrandName = 'PUMA', ShoeModel = N'Speed Beast'           WHERE ToolCode = '22-040-LP-CUT';
UPDATE dbo.Tool_Master SET BrandName = 'PUMA', ShoeModel = N'Speed Beast'           WHERE ToolCode = '33-020-HP-MOL';
GO

-- 3. Insert any missing tools
INSERT INTO dbo.Tool_Master (ToolCode, ToolType, PartName, BrandName, ShoeModel, Spec)
SELECT * FROM (VALUES
    ('11-007-M-LOW', N'楦头 Lasts',        N'Low sole last (M)',       'ON',   N'Cloudmonster 3 Hyper', N'M size'),
    ('33-020-HP-MOL',N'热压模 HeatPress',  N'Midsole heat press mold','PUMA', N'Speed Beast',          N'Wide')
) AS v(ToolCode, ToolType, PartName, BrandName, ShoeModel, Spec)
WHERE NOT EXISTS (SELECT 1 FROM dbo.Tool_Master t WHERE t.ToolCode = v.ToolCode);
GO

-- 4. Update sp_GetToolMaster to return BrandName, ShoeModel, CustomerCode
-- (Drop old version and recreate)
IF OBJECT_ID('dbo.sp_GetToolMaster', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_GetToolMaster;
GO

CREATE PROCEDURE dbo.sp_GetToolMaster
AS
BEGIN
    SET NOCOUNT ON;

    -- Recordset 0: Tool Types
    SELECT DISTINCT ToolType AS TypeName
    FROM dbo.Tool_Master
    WHERE IsActive = 1
    ORDER BY TypeName;

    -- Recordset 1: Tools (with BrandName, ShoeModel, CustomerCode)
    SELECT
        ToolID,
        ToolCode,
        ToolType,
        PartName,
        ISNULL(BrandName, '')    AS BrandName,
        ISNULL(ShoeModel, '')    AS ShoeModel,
        ISNULL(CustomerCode, '') AS CustomerCode,
        ISNULL(Spec, '')         AS Spec
    FROM dbo.Tool_Master
    WHERE IsActive = 1
    ORDER BY BrandName, ShoeModel, ToolType, ToolCode;

    -- Recordset 2: Locations
    SELECT LocationID, LocationCode, Zone, Description
    FROM dbo.Inventory_Location
    WHERE IsActive = 1
    ORDER BY LocationCode;
END
GO

-- 5. Create index for fast Brand/ShoeModel filtering
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Tool_Master_Brand_Model')
    CREATE INDEX IX_Tool_Master_Brand_Model ON dbo.Tool_Master (BrandName, ShoeModel, ToolType);
GO

PRINT 'Migration 03 completed: BrandName, ShoeModel, CustomerCode added to Tool_Master.';
GO
