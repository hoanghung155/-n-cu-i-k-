/**
 * Tool API service
 */
import http from './axios'

export interface SizeItem {
  StockID: number
  Size: string
  CurrentQty: number
  MaxQty: number
  LocationCode: string
  Zone: string
  ToolCode: string
  PartName: string
  ToolType: string
}

export interface TransactionItem {
  toolCode: string
  size: string
  locationCode: string
  qty: number
  lineCode?: string
  remark?: string
}

export interface HistoryQuery {
  transType?: string
  toolCode?: string
  startDate?: string
  endDate?: string
  operator?: string
  pageSize?: number
  pageNum?: number
}

// Fetch master data (tools, types, locations, lines)
export const getMaster = () => http.get('/tools/master')

// Fetch sizes + stock for a tool
export const getSizes = (toolCode: string, locationCode?: string) =>
  http.get('/tools/sizes', { params: { toolCode, locationCode } })

// Inbound batch
export const postInbound = (operator: string, items: TransactionItem[]) =>
  http.post('/tools/inbound', { operator, items })

// Outbound batch
export const postOutbound = (operator: string, items: TransactionItem[]) =>
  http.post('/tools/outbound', { operator, items })

// Transaction history
export const getHistory = (query: HistoryQuery) =>
  http.get('/tools/history', { params: query })

// Current inventory
export const getInventory = (toolType?: string, locationCode?: string) =>
  http.get('/tools/inventory', { params: { toolType, locationCode } })

// Active borrows list
export const getBorrows = (toolCode?: string) =>
  http.get('/tools/borrows', { params: { toolCode } })

// Return borrowed items
export interface ReturnItem {
  borrowId: number | string
  toolCode: string
  size: string
  locationCode: string
  qty: number
  returnNote?: string
}
export const postReturn = (operator: string, items: ReturnItem[]) =>
  http.post('/tools/return', { operator, items })
