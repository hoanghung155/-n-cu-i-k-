-- ============================================================
-- Mold & Tooling Inventory Management System
-- Script 02: Table-Valued Parameters & Stored Procedures
-- ============================================================

USE MoldInventoryDB;
GO

-- ============================================================
-- TVP Type: TransactionItem
-- Used for batch inbound / outbound operations
-- ============================================================
IF TYPE_ID('dbo.TransactionItemTVP') IS NOT NULL
    DROP TYPE dbo.TransactionItemTVP;
GO

CREATE TYPE dbo.TransactionItemTVP AS TABLE (
    ToolCode     NVARCHAR(50)  NOT NULL,
    Size         NVARCHAR(20)  NOT NULL,
    LocationCode NVARCHAR(50)  NOT NULL,
    Qty          INT           NOT NULL,
    LineCode     NVARCHAR(50)  NULL,
    Remark       NVARCHAR(500) NULL
);
GO

-- ============================================================
-- SP: sp_GetToolMaster
-- Returns dropdown data for Tool Types, Lines, Locations
-- ============================================================
IF OBJECT_ID('dbo.sp_GetToolMaster', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_GetToolMaster;
GO

CREATE PROCEDURE dbo.sp_GetToolMaster
AS
BEGIN
    SET NOCOUNT ON;

    -- Tool types (distinct)
    SELECT DISTINCT ToolType AS TypeName
    FROM dbo.Tool_Master
    WHERE IsActive = 1
    ORDER BY ToolType;

    -- All active tools
    SELECT ToolID, ToolCode, ToolType, PartName, BrandName, CustomerCode, ShoeModel, Spec
    FROM dbo.Tool_Master
    WHERE IsActive = 1
    ORDER BY ToolCode;

    -- All locations
    SELECT LocationID, LocationCode, Zone, Description
    FROM dbo.Inventory_Location
    WHERE IsActive = 1
    ORDER BY LocationCode;

    -- All production lines
    SELECT LineID, LineCode, LineName
    FROM dbo.Production_Line
    WHERE IsActive = 1
    ORDER BY LineCode;
END
GO

-- ============================================================
-- SP: sp_GetToolSizes
-- Returns sizes and stock levels for a specific tool + location
-- ============================================================
IF OBJECT_ID('dbo.sp_GetToolSizes', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_GetToolSizes;
GO

CREATE PROCEDURE dbo.sp_GetToolSizes
    @ToolCode    NVARCHAR(50),
    @LocationCode NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        s.StockID,
        s.Size,
        s.CurrentQty,
        s.MaxQty,
        l.LocationCode,
        l.Zone,
        t.ToolCode,
        t.PartName,
        t.ToolType
    FROM dbo.Inventory_Stock s
    JOIN dbo.Tool_Master t        ON s.ToolID     = t.ToolID
    JOIN dbo.Inventory_Location l ON s.LocationID = l.LocationID
    WHERE t.ToolCode = @ToolCode
      AND (@LocationCode IS NULL OR l.LocationCode = @LocationCode)
      AND t.IsActive = 1
    ORDER BY s.Size;
END
GO

-- ============================================================
-- SP: sp_ProcessToolTransaction
-- Main transaction processor (Inbound & Outbound)
-- Uses TVP for batch operations with full ACID guarantees
-- ============================================================
IF OBJECT_ID('dbo.sp_ProcessToolTransaction', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_ProcessToolTransaction;
GO

CREATE PROCEDURE dbo.sp_ProcessToolTransaction
    @TransType  CHAR(3),                     -- 'IN' or 'OUT'
    @Operator   NVARCHAR(100),
    @Items      dbo.TransactionItemTVP READONLY
AS
BEGIN
    SET NOCOUNT ON;

    -- Validate TransType
    IF @TransType NOT IN ('IN', 'OUT')
    BEGIN
        RAISERROR(N'Invalid TransType. Must be IN or OUT.', 16, 1);
        RETURN;
    END

    DECLARE @ErrorMsg NVARCHAR(MAX);

    BEGIN TRY
        BEGIN TRAN;

        -- --------------------------------------------------------
        -- Validate: all ToolCodes must exist
        -- --------------------------------------------------------
        IF EXISTS (
            SELECT 1 FROM @Items i
            WHERE NOT EXISTS (
                SELECT 1 FROM dbo.Tool_Master t WHERE t.ToolCode = i.ToolCode AND t.IsActive = 1
            )
        )
        BEGIN
            RAISERROR(N'One or more ToolCodes do not exist or are inactive.', 16, 1);
        END

        -- --------------------------------------------------------
        -- Validate: all LocationCodes must exist
        -- --------------------------------------------------------
        IF EXISTS (
            SELECT 1 FROM @Items i
            WHERE NOT EXISTS (
                SELECT 1 FROM dbo.Inventory_Location l WHERE l.LocationCode = i.LocationCode AND l.IsActive = 1
            )
        )
        BEGIN
            RAISERROR(N'One or more LocationCodes do not exist or are inactive.', 16, 1);
        END

        -- --------------------------------------------------------
        -- OUTBOUND: Check sufficient stock before any update
        -- --------------------------------------------------------
        IF @TransType = 'OUT'
        BEGIN
            DECLARE @ShortfallTool NVARCHAR(50);
            DECLARE @ShortfallSize NVARCHAR(20);
            DECLARE @ShortfallCurrent INT;
            DECLARE @ShortfallReq INT;

            SELECT TOP 1
                @ShortfallTool    = i.ToolCode,
                @ShortfallSize    = i.Size,
                @ShortfallCurrent = ISNULL(s.CurrentQty, 0),
                @ShortfallReq     = i.Qty
            FROM @Items i
            JOIN dbo.Tool_Master t        ON t.ToolCode     = i.ToolCode
            JOIN dbo.Inventory_Location l ON l.LocationCode = i.LocationCode
            LEFT JOIN dbo.Inventory_Stock s ON s.ToolID     = t.ToolID
                                           AND s.Size        = i.Size
                                           AND s.LocationID  = l.LocationID
            WHERE (ISNULL(s.CurrentQty, 0) - i.Qty) < 0;

            IF @ShortfallTool IS NOT NULL
            BEGIN
                SET @ErrorMsg = N'Insufficient stock for ToolCode: ' + @ShortfallTool 
                    + N', Size: ' + @ShortfallSize
                    + N'. Current: ' + CAST(ISNULL(@ShortfallCurrent, 0) AS NVARCHAR)
                    + N', Requested: ' + CAST(@ShortfallReq AS NVARCHAR);
                RAISERROR(@ErrorMsg, 16, 1);
            END
        END

        -- --------------------------------------------------------
        -- Process each item: upsert stock + insert log
        -- --------------------------------------------------------
        DECLARE @ToolID      INT;
        DECLARE @LocationID  INT;
        DECLARE @LineID      INT;
        DECLARE @ToolCode    NVARCHAR(50);
        DECLARE @Size        NVARCHAR(20);
        DECLARE @LocationCode NVARCHAR(50);
        DECLARE @LineCode    NVARCHAR(50);
        DECLARE @Qty         INT;
        DECLARE @PartName    NVARCHAR(100);
        DECLARE @Remark      NVARCHAR(500);

        DECLARE item_cursor CURSOR LOCAL FAST_FORWARD FOR
            SELECT ToolCode, Size, LocationCode, LineCode, Qty, Remark FROM @Items;

        OPEN item_cursor;
        FETCH NEXT FROM item_cursor INTO @ToolCode, @Size, @LocationCode, @LineCode, @Qty, @Remark;

        WHILE @@FETCH_STATUS = 0
        BEGIN
            -- Resolve IDs
            SELECT @ToolID = ToolID, @PartName = PartName
            FROM dbo.Tool_Master WHERE ToolCode = @ToolCode;

            SELECT @LocationID = LocationID
            FROM dbo.Inventory_Location WHERE LocationCode = @LocationCode;

            SET @LineID = NULL;
            IF @LineCode IS NOT NULL
                SELECT @LineID = LineID FROM dbo.Production_Line WHERE LineCode = @LineCode;

            -- Upsert Inventory_Stock
            IF EXISTS (
                SELECT 1 FROM dbo.Inventory_Stock
                WHERE ToolID = @ToolID AND Size = @Size AND LocationID = @LocationID
            )
            BEGIN
                IF @TransType = 'IN'
                BEGIN
                    UPDATE dbo.Inventory_Stock
                    SET CurrentQty = CurrentQty + @Qty,
                        UpdatedAt  = GETDATE()
                    WHERE ToolID = @ToolID AND Size = @Size AND LocationID = @LocationID;
                END
                ELSE
                BEGIN
                    -- CRITICAL: Prevent negative inventory
                    IF (SELECT CurrentQty FROM dbo.Inventory_Stock
                        WHERE ToolID = @ToolID AND Size = @Size AND LocationID = @LocationID) - @Qty < 0
                    BEGIN
                        SET @ErrorMsg = N'[OUTBOUND] Stock would go negative for ToolCode: ' + @ToolCode
                            + N', Size: ' + @Size + N'.';
                        RAISERROR(@ErrorMsg, 16, 1);
                    END

                    UPDATE dbo.Inventory_Stock
                    SET CurrentQty = CurrentQty - @Qty,
                        UpdatedAt  = GETDATE()
                    WHERE ToolID = @ToolID AND Size = @Size AND LocationID = @LocationID;
                END
            END
            ELSE
            BEGIN
                -- Auto-create stock record for INBOUND only
                IF @TransType = 'IN'
                BEGIN
                    INSERT INTO dbo.Inventory_Stock (ToolID, Size, LocationID, CurrentQty, MaxQty)
                    VALUES (@ToolID, @Size, @LocationID, @Qty, 100);
                END
                ELSE
                BEGIN
                    SET @ErrorMsg = N'No stock record found for ToolCode: ' + @ToolCode
                        + N', Size: ' + @Size + N', Location: ' + @LocationCode + N'.';
                    RAISERROR(@ErrorMsg, 16, 1);
                END
            END

            -- Insert Transaction_Log
            INSERT INTO dbo.Transaction_Log
                (TransType, ToolID, Size, LocationID, LineID, Qty, ToolCode, PartName, LocationCode, Operator, Remark)
            VALUES
                (@TransType, @ToolID, @Size, @LocationID, @LineID, @Qty, @ToolCode, @PartName, @LocationCode, @Operator, @Remark);

            FETCH NEXT FROM item_cursor INTO @ToolCode, @Size, @LocationCode, @LineCode, @Qty, @Remark;
        END

        CLOSE item_cursor;
        DEALLOCATE item_cursor;

        COMMIT TRAN;

        -- Return result
        SELECT 'SUCCESS' AS Result, @@ROWCOUNT AS AffectedRows;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRAN;

        DECLARE @ErrMsg   NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrSev   INT            = ERROR_SEVERITY();
        DECLARE @ErrState INT            = ERROR_STATE();

        RAISERROR(@ErrMsg, @ErrSev, @ErrState);
    END CATCH
END
GO

-- ============================================================
-- SP: sp_GetTransactionHistory
-- Fetch transaction logs with flexible filters
-- ============================================================
IF OBJECT_ID('dbo.sp_GetTransactionHistory', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_GetTransactionHistory;
GO

CREATE PROCEDURE dbo.sp_GetTransactionHistory
    @TransType   CHAR(3)       = NULL,   -- 'IN' / 'OUT' / NULL = all
    @ToolCode    NVARCHAR(50)  = NULL,
    @StartDate   DATE          = NULL,
    @EndDate     DATE          = NULL,
    @Operator    NVARCHAR(100) = NULL,
    @PageSize    INT           = 100,
    @PageNum     INT           = 1
AS
BEGIN
    SET NOCOUNT ON;

    -- Total count for pagination
    SELECT COUNT(*) AS TotalCount
    FROM dbo.Transaction_Log
    WHERE (@TransType  IS NULL OR TransType   = @TransType)
      AND (@ToolCode   IS NULL OR ToolCode    LIKE '%' + @ToolCode + '%')
      AND (@StartDate  IS NULL OR CAST(TransTime AS DATE) >= @StartDate)
      AND (@EndDate    IS NULL OR CAST(TransTime AS DATE) <= @EndDate)
      AND (@Operator   IS NULL OR Operator    LIKE '%' + @Operator + '%');

    -- Paginated result
    SELECT
        tl.TransID,
        tl.TransType,
        tl.ToolCode,
        tl.PartName,
        tl.Size,
        tl.LocationCode,
        pl.LineName AS TargetLine,
        tl.Qty,
        tl.Operator,
        tl.Remark,
        tl.TransTime
    FROM dbo.Transaction_Log tl
    LEFT JOIN dbo.Production_Line pl ON tl.LineID = pl.LineID
    WHERE (@TransType  IS NULL OR tl.TransType   = @TransType)
      AND (@ToolCode   IS NULL OR tl.ToolCode    LIKE '%' + @ToolCode + '%')
      AND (@StartDate  IS NULL OR CAST(tl.TransTime AS DATE) >= @StartDate)
      AND (@EndDate    IS NULL OR CAST(tl.TransTime AS DATE) <= @EndDate)
      AND (@Operator   IS NULL OR tl.Operator    LIKE '%' + @Operator + '%')
    ORDER BY tl.TransTime DESC
    OFFSET (@PageNum - 1) * @PageSize ROWS
    FETCH NEXT @PageSize ROWS ONLY;
END
GO

-- ============================================================
-- SP: sp_GetInventorySnapshot
-- Current inventory overview (all tools + sizes)
-- ============================================================
IF OBJECT_ID('dbo.sp_GetInventorySnapshot', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_GetInventorySnapshot;
GO

CREATE PROCEDURE dbo.sp_GetInventorySnapshot
    @ToolType    NVARCHAR(50)  = NULL,
    @LocationCode NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        t.ToolCode,
        t.ToolType,
        t.PartName,
        t.BrandName,
        t.CustomerCode,
        t.ShoeModel,
        s.Size,
        s.CurrentQty,
        s.MaxQty,
        CAST(s.CurrentQty * 100.0 / NULLIF(s.MaxQty, 0) AS DECIMAL(5,1)) AS StockPct,
        l.LocationCode,
        l.Zone,
        s.UpdatedAt
    FROM dbo.Inventory_Stock s
    JOIN dbo.Tool_Master t        ON s.ToolID     = t.ToolID
    JOIN dbo.Inventory_Location l ON s.LocationID = l.LocationID
    WHERE t.IsActive = 1
      AND (@ToolType     IS NULL OR t.ToolType     = @ToolType)
      AND (@LocationCode IS NULL OR l.LocationCode = @LocationCode)
    ORDER BY t.ToolCode, s.Size;
END
GO

PRINT 'TVP and Stored Procedures created successfully.';
GO
