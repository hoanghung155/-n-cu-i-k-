<template>
  <div class="fade-in">

    <!-- ══ TAB HEADER ══ -->
    <el-tabs v-model="activeTab" type="card" style="margin-bottom:0;"
      @tab-change="onTabChange">
      <el-tab-pane name="stock">
        <template #label>
          <span>📊 Tồn Kho <el-badge :value="totalItems" :max="999" type="primary" /></span>
        </template>
      </el-tab-pane>
      <el-tab-pane name="borrows">
        <template #label>
          <span>🔄 Đang Mượn
            <el-badge :value="borrowsData.length" :max="99"
              :type="overdueCount > 0 ? 'danger' : 'warning'" />
          </span>
        </template>
      </el-tab-pane>
    </el-tabs>

    <!-- ══════════ TAB: TỒN KHO ══════════ -->
    <template v-if="activeTab === 'stock'">

      <!-- Filter Bar -->
      <div style="background:#fff;border-radius:0 8px 8px 8px;padding:14px 16px;margin-bottom:12px;
                  border:1px solid #E8F0F8;box-shadow:0 1px 4px rgba(0,0,0,.06);">
        <el-row :gutter="12" align="middle">
          <el-col :span="4">
            <el-select v-model="filter.toolType" clearable placeholder="Tool Type" @change="fetchInventory">
              <el-option v-for="o in masterStore.toolTypeOptions" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </el-col>
          <el-col :span="4">
            <el-select v-model="filter.locationCode" clearable placeholder="Location" @change="fetchInventory">
              <el-option v-for="o in masterStore.locationOptions" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </el-col>
          <el-col :span="3">
            <el-button type="primary" @click="fetchInventory" :loading="loading">
              <el-icon><Search /></el-icon>&nbsp;Query
            </el-button>
          </el-col>
          <el-col :span="13" style="text-align:right;font-weight:600;color:#909399;">
            Total: <span style="color:#67C23A;">{{ totalItems }}</span> SKUs
          </el-col>
        </el-row>
      </div>

      <!-- Stats Cards -->
      <el-row :gutter="12" style="margin-bottom:12px;">
        <el-col :span="6" v-for="card in summaryCards" :key="card.label">
          <div style="background:#fff;border-radius:8px;padding:14px 18px;
                      border:1px solid #E8F0F8;box-shadow:0 1px 4px rgba(0,0,0,.06);">
            <div style="font-size:13px;color:#909399;margin-bottom:4px;">{{ card.label }}</div>
            <div :style="`font-size:26px;font-weight:700;color:${card.color};`">{{ card.value }}</div>
          </div>
        </el-col>
      </el-row>

      <!-- Inventory Table -->
      <div style="background:#fff;border-radius:8px;overflow:hidden;
                  border:1px solid #E8F0F8;box-shadow:0 1px 4px rgba(0,0,0,.06);">
        <vxe-table :data="inventoryData" border stripe highlight-hover-row resizable show-overflow
          :loading="loading" height="calc(100vh - 320px)" size="small"
          :row-config="{ height: 44 }"
          :header-cell-style="() => ({ background: '#F5F7FA', fontWeight: '700', fontSize: '13px' })">
          <vxe-column type="seq" title="#" width="52" />
          <vxe-column field="ToolCode" title="Tool Code" min-width="140">
            <template #default="{ row }">
              <span style="font-weight:600;color:#1a1a2e;">{{ row.ToolCode }}</span>
            </template>
          </vxe-column>
          <vxe-column field="ToolType" title="Type" min-width="120">
            <template #default="{ row }">
              <el-tag size="small" :type="typeTagColor(row.ToolType)">{{ row.ToolType }}</el-tag>
            </template>
          </vxe-column>
          <vxe-column field="PartName" title="Part Name" min-width="130" />
          <vxe-column field="Size" title="Size" width="72" align="center">
            <template #default="{ row }"><el-tag type="info" size="small">{{ row.Size }}</el-tag></template>
          </vxe-column>
          <vxe-column field="CurrentQty" title="Stock" width="80" align="right">
            <template #default="{ row }">
              <span :style="`font-weight:700;color:${row.CurrentQty===0?'#F56C6C':'#67C23A'};`">{{ row.CurrentQty }}</span>
            </template>
          </vxe-column>
          <vxe-column field="MaxQty" title="Max" width="72" align="right" />
          <vxe-column field="StockPct" title="Fill %" width="110" align="center">
            <template #default="{ row }">
              <el-progress :percentage="Math.min(Number(row.StockPct)||0,100)"
                :color="progressColor(row.StockPct)" :stroke-width="10" :show-text="false"
                style="width:70px;display:inline-block;" />
              <span style="font-size:11px;margin-left:4px;">{{ row.StockPct }}%</span>
            </template>
          </vxe-column>
          <vxe-column field="LocationCode" title="Location" width="100" />
          <vxe-column field="Zone" title="Zone" width="80" />
          <vxe-column field="UpdatedAt" title="Updated" min-width="150">
            <template #default="{ row }">
              <span style="font-size:12px;color:#909399;">{{ formatTime(row.UpdatedAt) }}</span>
            </template>
          </vxe-column>
        </vxe-table>
      </div>
    </template>

    <!-- ══════════ TAB: ĐANG MƯỢN ══════════ -->
    <template v-if="activeTab === 'borrows'">

      <!-- Borrow Filter Bar -->
      <div style="background:#fff;border-radius:0 8px 8px 8px;padding:14px 16px;margin-bottom:12px;
                  border:1px solid #FDE8C8;box-shadow:0 1px 4px rgba(0,0,0,.06);">
        <el-row :gutter="12" align="middle">
          <el-col :span="5">
            <el-input v-model="borrowFilter.toolCode" placeholder="Tìm mã khuôn..." clearable
              @change="fetchBorrows">
              <template #prefix><el-icon><Search /></el-icon></template>
            </el-input>
          </el-col>
          <el-col :span="4">
            <el-select v-model="borrowFilter.overdueOnly" @change="fetchBorrows">
              <el-option label="Tất cả trạng thái" :value="false" />
              <el-option label="⚠️ Chỉ quá hạn" :value="true" />
            </el-select>
          </el-col>
          <el-col :span="3">
            <el-button type="warning" @click="fetchBorrows" :loading="loadingBorrows">
              <el-icon><Refresh /></el-icon>&nbsp;Tải lại
            </el-button>
          </el-col>
          <el-col :span="12" style="text-align:right;font-weight:600;color:#909399;">
            Đang mượn: <span style="color:#E6A23C;">{{ borrowsData.length }}</span> &nbsp;|&nbsp;
            Quá hạn: <span style="color:#F56C6C;font-weight:700;">{{ overdueCount }}</span>
          </el-col>
        </el-row>
      </div>

      <!-- Overdue alert -->
      <el-alert v-if="overdueCount > 0"
        :title="`⚠️ Có ${overdueCount} khuôn đang mượn QUÁ HẠN! Cần liên hệ thu hồi ngay.`"
        type="error" show-icon :closable="false" style="margin-bottom:12px;" />

      <!-- Borrows Table -->
      <div style="background:#fff;border-radius:8px;overflow:hidden;
                  border:1px solid #FDE8C8;box-shadow:0 1px 4px rgba(0,0,0,.06);">
        <vxe-table :data="filteredBorrows" border stripe highlight-hover-row resizable show-overflow
          :loading="loadingBorrows" height="calc(100vh - 270px)" size="small"
          :row-config="{ height: 50 }"
          :row-style="rowBorrowStyle"
          :header-cell-style="() => ({ background: '#FFF5E6', fontWeight: '700', fontSize: '13px' })">
          <vxe-column type="seq" title="#" width="48" />
          <vxe-column field="ToolCode" title="Mã Khuôn" min-width="130">
            <template #default="{ row }">
              <div style="font-weight:700;color:#1a1a2e;">{{ row.ToolCode }}</div>
              <div style="font-size:11px;color:#909399;">{{ row.PartName }}</div>
            </template>
          </vxe-column>
          <vxe-column field="Size" title="Size" width="68" align="center">
            <template #default="{ row }"><el-tag type="warning" size="small">{{ row.Size }}</el-tag></template>
          </vxe-column>
          <vxe-column field="Qty" title="Số lượng" width="80" align="center">
            <template #default="{ row }">
              <el-tag type="danger" size="small" effect="dark">{{ row.Qty }}</el-tag>
            </template>
          </vxe-column>
          <vxe-column field="BorrowerUnit" title="Đơn vị mượn / 借出單位" min-width="120" />
          <vxe-column field="Borrower" title="Người mượn" min-width="100" />
          <vxe-column field="BorrowDate" title="Ngày mượn" width="130">
            <template #default="{ row }">
              <span style="font-size:12px;">{{ formatTime(row.BorrowDate) }}</span>
            </template>
          </vxe-column>
          <vxe-column field="ExpectedReturnDate" title="Hẹn trả" width="110" align="center">
            <template #default="{ row }">
              <el-tag :type="row.IsOverdue ? 'danger' : 'success'" size="small" effect="dark">
                {{ row.ExpectedReturnDate || '-' }}
              </el-tag>
              <div v-if="row.IsOverdue" style="font-size:10px;color:#F56C6C;font-weight:700;margin-top:2px;">
                QUÁ HẠN ⚠️
              </div>
            </template>
          </vxe-column>
          <vxe-column field="LocationCode" title="Vị trí" width="90" />
          <vxe-column title="Thao tác" width="120" fixed="right" align="center">
            <template #default="{ row }">
              <el-button type="success" size="small" round
                @click="openReturnDialog(row)"
                style="font-weight:700;">
                <el-icon><RefreshLeft /></el-icon>&nbsp;Trả khuôn
              </el-button>
            </template>
          </vxe-column>
        </vxe-table>
      </div>
    </template>

    <!-- ══ RETURN DIALOG ══ -->
    <el-dialog v-model="returnDialogVisible" title="🔄 Xác nhận Trả Khuôn"
      width="480px" :close-on-click-modal="false" append-to-body>
      <div v-if="returningRow" style="margin-bottom:16px;background:#F0FFF4;padding:14px;border-radius:8px;border:1px solid #67C23A;">
        <div style="font-weight:700;color:#67C23A;margin-bottom:10px;font-size:14px;">
          📦 Thông tin khuôn cần trả
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Mã khuôn</div>
            <div style="font-weight:700;color:#1a1a2e;">{{ returningRow.ToolCode }}</div>
          </div>
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Size</div>
            <el-tag type="warning" size="small">{{ returningRow.Size }}</el-tag>
          </div>
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Số lượng trả</div>
            <el-tag type="danger" effect="dark" size="small">{{ returningRow.Qty }} khuôn</el-tag>
          </div>
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Vị trí hoàn trả</div>
            <div style="font-weight:600;">{{ returningRow.LocationCode }}</div>
          </div>
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;grid-column:1/-1;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Đơn vị mượn / 借出單位</div>
            <div style="font-weight:600;">{{ returningRow.BorrowerUnit || '—' }}</div>
          </div>
          <div style="background:#fff;padding:8px 12px;border-radius:6px;border:1px solid #E1F3D8;grid-column:1/-1;">
            <div style="font-size:11px;color:#909399;margin-bottom:2px;">Người mượn / 借出人</div>
            <div style="font-weight:600;">{{ returningRow.Borrower || '—' }}</div>
          </div>
        </div>
      </div>

      <el-form label-position="top" size="default">
        <el-form-item label="Người xử lý trả / Handler">
          <el-input v-model="returnForm.handler" placeholder="Nhập tên người xử lý trả..." />
        </el-form-item>
        <el-form-item label="Ghi chú khi trả / Return Note">
          <el-input v-model="returnForm.note" type="textarea" :rows="3"
            placeholder="Tình trạng khuôn khi trả, ghi chú thêm..." />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="returnDialogVisible = false">Hủy</el-button>
        <el-button type="success" :loading="returning" @click="confirmReturn"
          :disabled="!returnForm.handler.trim()">
          <el-icon><RefreshLeft /></el-icon>&nbsp;Xác nhận Trả Khuôn
        </el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Search, Refresh, RefreshLeft } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useMasterStore, useSessionStore } from '../stores/master'
import { getInventory, getBorrows, postReturn } from '../api/toolApi'

const masterStore  = useMasterStore()
const sessionStore = useSessionStore()

const activeTab = ref<'stock' | 'borrows'>('stock')

// ── Stock Tab ──
const loading       = ref(false)
const inventoryData = ref<any[]>([])
const filter        = reactive({ toolType: '', locationCode: '' })

const totalItems   = computed(() => inventoryData.value.length)
const summaryCards = computed(() => {
  const d = inventoryData.value
  return [
    { label: 'Total Stock Units', value: d.reduce((s, r) => s + (r.CurrentQty || 0), 0), color: '#5B8DB8' },
    { label: 'SKU Count',         value: d.length,                                          color: '#D4A574' },
    { label: 'Zero Stock SKUs',   value: d.filter(r => r.CurrentQty === 0).length,          color: '#F56C6C' },
    { label: 'Low Stock (<20%)',   value: d.filter(r => r.CurrentQty > 0 && (r.CurrentQty / r.MaxQty) < 0.2).length, color: '#E6A23C' },
  ]
})

function typeTagColor(type: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  if (type?.includes('楦头')) return 'success'
  if (type?.includes('斩刀')) return 'warning'
  if (type?.includes('热压')) return 'danger'
  return 'info'
}
function progressColor(pct: number | string): string {
  const v = Number(pct) || 0
  return v >= 80 ? '#67C23A' : v >= 40 ? '#E6A23C' : '#F56C6C'
}
function formatTime(ts: string): string {
  if (!ts) return '-'
  return new Date(ts).toLocaleString('vi-VN', { hour12: false })
}
async function fetchInventory() {
  loading.value = true
  try {
    const res = await getInventory(filter.toolType || undefined, filter.locationCode || undefined)
    inventoryData.value = res.data.data
    if (!inventoryData.value.length) ElMessage.info('Không có dữ liệu tồn kho.')
  } catch { inventoryData.value = [] }
  finally { loading.value = false }
}

// ── Borrows Tab ──
const loadingBorrows = ref(false)
const borrowsData    = ref<any[]>([])
const borrowFilter   = reactive({ toolCode: '', overdueOnly: false })

const overdueCount    = computed(() => borrowsData.value.filter(b => b.IsOverdue).length)
const filteredBorrows = computed(() =>
  borrowFilter.overdueOnly ? borrowsData.value.filter(b => b.IsOverdue) : borrowsData.value
)

function rowBorrowStyle({ row }: { row: any }) {
  if (row.IsOverdue) return { background: '#FFF5F5', color: '#333' }
  return {}
}

async function fetchBorrows() {
  loadingBorrows.value = true
  try {
    const res = await getBorrows(borrowFilter.toolCode || undefined)
    borrowsData.value = res.data.data
  } catch { borrowsData.value = [] }
  finally { loadingBorrows.value = false }
}

// ── Return Dialog ──
const returnDialogVisible = ref(false)
const returningRow        = ref<any>(null)
const returning           = ref(false)
const returnForm          = reactive({ handler: sessionStore.operator, note: '' })

function openReturnDialog(row: any) {
  returningRow.value = row
  returnForm.handler = sessionStore.operator
  returnForm.note    = ''
  returnDialogVisible.value = true
}

async function confirmReturn() {
  if (!returningRow.value) return
  try {
    await ElMessageBox.confirm(
      `Xác nhận trả <strong>${returningRow.value.Qty} khuôn</strong> [${returningRow.value.ToolCode} · ${returningRow.value.Size}]<br>từ <strong>${returningRow.value.Borrower}</strong> (${returningRow.value.BorrowerUnit})?`,
      '🔄 Xác nhận Trả Khuôn',
      { type: 'success', dangerouslyUseHTMLString: true, confirmButtonText: 'Xác nhận Trả', cancelButtonText: 'Hủy' }
    )
  } catch { return }

  returning.value = true
  try {
    await postReturn(returnForm.handler, [{
      borrowId:     returningRow.value.BorrowID,
      toolCode:     returningRow.value.ToolCode,
      size:         returningRow.value.Size,
      locationCode: returningRow.value.LocationCode,
      qty:          returningRow.value.Qty,
      returnNote:   returnForm.note,
    }])
    ElMessage.success(`✅ Trả khuôn thành công: ${returningRow.value.ToolCode} · ${returningRow.value.Size}`)
    returnDialogVisible.value = false
    await Promise.all([fetchBorrows(), fetchInventory()])
  } catch {} finally { returning.value = false }
}

function onTabChange(tab: string) {
  if (tab === 'borrows') fetchBorrows()
}

// ── Init ──
onMounted(async () => {
  await masterStore.fetchMaster()
  await fetchInventory()
})
</script>
