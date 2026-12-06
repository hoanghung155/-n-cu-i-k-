<template>
  <div class="fade-in">
    <!-- ══════════════ TOP FORM SECTION ══════════════ -->
    <div class="card-inbound" style="padding: 12px 16px; margin-bottom: 12px;">
      <el-form :model="form" ref="formRef" size="large" :rules="formRules" label-position="top">
        <el-row :gutter="12" align="middle">

          <!-- Brand / Khách hàng -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Khách hàng / Brand">
              <el-select v-model="form.brand" filterable clearable :disabled="locked"
                placeholder="ON, PUMA..." @change="onBrandChange" style="width:100%">
                <el-option v-for="b in masterStore.brandOptions" :key="b.value"
                  :label="b.label" :value="b.value">
                  <span style="font-weight:700;">{{ b.label }}</span>
                </el-option>
                <template #prefix><el-icon style="color:#D4A574"><OfficeBuilding /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Shoe Model -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Tên giày / Shoe Model">
              <el-select v-model="form.shoeModel" filterable clearable :disabled="locked"
                placeholder="Cloudboom Max..." @change="onShoeModelChange" style="width:100%">
                <el-option v-for="m in shoeModelOptions" :key="m.value"
                  :label="m.label" :value="m.value" />
                <template #prefix><el-icon style="color:#D4A574"><Goods /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Tool Type -->
          <el-col :xs="12" :sm="8" :md="3">
            <el-form-item label="Loại khuôn / 類型">
              <el-select v-model="form.toolType" filterable clearable :disabled="locked"
                placeholder="Loại khuôn" @change="onToolTypeChange" style="width:100%">
                <el-option v-for="opt in toolTypeOptions" :key="opt.value"
                  :label="opt.label" :value="opt.value" />
                <template #prefix><el-icon style="color:#D4A574"><Tools /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Tool Code -->
          <el-col :xs="12" :sm="8" :md="5">
            <el-form-item label="Mã khuôn / 模具编号" prop="toolCode">
              <el-select v-model="form.toolCode" filterable :disabled="locked"
                placeholder="e.g. 11-015-M-MID" @change="onToolCodeChange" style="width:100%">
                <el-option v-for="t in filteredTools" :key="t.ToolCode"
                  :label="t.ToolCode" :value="t.ToolCode">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-weight:600;">{{ t.ToolCode }}</span>
                    <el-tag size="small" type="info" style="margin-left:8px;">{{ t.PartName }}</el-tag>
                  </div>
                </el-option>
                <template #prefix><el-icon style="color:#D4A574"><Search /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Location -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Vị trí / 库位" prop="locationCode">
              <el-select v-model="form.locationCode" :disabled="locked" style="width:100%">
                <el-option v-for="l in masterStore.locationOptions" :key="l.value"
                  :label="l.label" :value="l.value" />
                <template #prefix><el-icon><Location /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Lock / Unlock -->
          <el-col :xs="12" :sm="8" :md="4" style="display:flex; align-items:flex-end; padding-bottom:4px;">
            <el-button v-if="!locked" type="warning" plain round style="width:100%;font-weight:700;"
              @click="lockForm" size="large">
              <el-icon><Lock /></el-icon>&nbsp;鎖定
            </el-button>
            <el-button v-else type="success" plain round style="width:100%;font-weight:700;"
              @click="unlockForm" size="large">
              <el-icon><Unlock /></el-icon>&nbsp;解鎖
            </el-button>
          </el-col>

        </el-row>
      </el-form>
    </div>

    <!-- ══════════════ SPLIT SCREEN ══════════════ -->
    <el-row :gutter="12">

      <!-- ────────── LEFT PANE: Staging Table ────────── -->
      <el-col :xs="24" :sm="12" style="min-width:340px;">
        <div class="card-inbound" style="padding:0; height:calc(100vh - 200px); display:flex; flex-direction:column;">

          <!-- Header -->
          <div style="padding:12px 16px; border-bottom:1px solid #EEE; display:flex; justify-content:space-between; align-items:center;">
            <span class="section-title inbound">📋 Nhập Kho / 入库记录</span>
            <el-tag type="info" style="font-weight:700;">{{ stagingRows.length }} item(s)</el-tag>
          </div>

          <!-- Action Buttons -->
          <div style="padding:10px 12px; display:flex; gap:8px;">
            <el-button type="success" plain round size="large" style="flex:1;font-weight:700;"
              :loading="submitting" @click="confirmInbound" id="btn-confirm-inbound">
              <el-icon><DocumentChecked /></el-icon>&nbsp;Xác Nhận (確認入庫)
            </el-button>
            <el-button type="info" plain round size="large" style="flex:1;font-weight:700;"
              @click="drawerVisible = true" id="btn-history">
              <el-icon><Timer /></el-icon>&nbsp;Lịch Sử (歷史)
            </el-button>
          </div>

          <!-- Summary -->
          <div style="padding:4px 16px 8px; font-size:14px; color:#5B8DB8; font-weight:600;">
            📦 Total Qty: {{ totalQty }}
          </div>

          <!-- VXE Table -->
          <div style="flex:1; overflow:hidden; padding:0 8px 8px;">
            <vxe-table
              ref="tableRef"
              :data="stagingRows"
              border
              stripe
              highlight-hover-row
              resizable
              show-overflow
              size="small"
              height="100%"
              :row-config="{ keyField: 'id', height: 46 }"
              :header-cell-style="() => ({ background: '#F5F7FA', fontWeight: '700' })"
            >
              <vxe-column type="seq" title="#" width="44" />
              <vxe-column field="toolCode" title="Code" min-width="120" />
              <vxe-column field="partName" title="Part" min-width="80" />
              <vxe-column field="size" title="Size" width="68" align="center">
                <template #default="{ row }">
                  <el-tag type="success" size="small">{{ row.size }}</el-tag>
                </template>
              </vxe-column>
              <vxe-column field="qty" title="Qty" width="60" align="right">
                <template #default="{ row }">
                  <span style="color:#D4A574; font-weight:700;">{{ row.qty }}</span>
                </template>
              </vxe-column>
              <vxe-column field="locationCode" title="Location" min-width="90" />
              <vxe-column title="Del" width="52" fixed="right" align="center">
                <template #default="{ row }">
                  <el-button type="danger" size="small" circle plain @click="removeRow(row)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </template>
              </vxe-column>
            </vxe-table>
          </div>
        </div>
      </el-col>

      <!-- ────────── RIGHT PANE: Fast Input ────────── -->
      <el-col :xs="24" :sm="12" style="min-width:340px;">
        <div class="card-inbound" style="padding:14px; height:calc(100vh - 200px); overflow-y:auto;">

          <div class="section-title inbound" style="margin-bottom:12px;">🔧 Nhập Nhanh / 快速入庫</div>

          <!-- Barcode Row -->
          <div style="margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:6px; color:#8C949E;">🔲 Barcode / 條碼</div>
            <el-input
              ref="barcodeInputRef"
              v-model="barcodeValue"
              :readonly="scannerMode"
              placeholder="Scan or type barcode..."
              size="large"
              clearable
              @keyup.enter="handleBarcodeScan"
              id="barcode-input"
            >
              <template #append>
                <el-button v-if="scannerMode" type="primary" plain round @click="disableScanner">⌨️ Keyboard</el-button>
                <el-button v-else type="warning" plain round @click="enableScanner">📷 Scanner</el-button>
              </template>
            </el-input>
          </div>

          <el-row :gutter="12">
            <!-- Size + Qty Inputs -->
            <el-col :span="12">
              <div style="font-weight:600; margin-bottom:8px; color:#8C949E;">🔢 Input / 輸入</div>
              <el-form size="large" label-position="left">
                <el-form-item label="Size">
                  <el-input v-model="inputSize" :readonly="scannerMode"
                    :input-style="{textAlign:'center',fontWeight:'bold',fontSize:'18px'}"
                    clearable id="input-size" />
                </el-form-item>
                <el-form-item label="Qty">
                  <el-input v-model="inputQty" :readonly="scannerMode"
                    :input-style="{textAlign:'center',fontWeight:'bold',fontSize:'18px'}"
                    id="input-qty" />
                </el-form-item>
                <el-button type="success" plain round size="large"
                  style="width:100%;font-weight:700;margin-top:4px;"
                  @click="addToStaging" id="btn-add-item">
                  <el-icon><CirclePlus /></el-icon>&nbsp;Thêm (增加)
                </el-button>
              </el-form>
            </el-col>

            <!-- Numpad -->
            <el-col :span="12">
              <div style="font-weight:600; margin-bottom:8px; color:#8C949E;">🔢 Numpad</div>
              <el-row :gutter="6">
                <el-col :span="8" v-for="num in [7,8,9,4,5,6,1,2,3]" :key="num" style="margin-bottom:6px;">
                  <el-button type="primary" plain class="numpad-btn"
                    @click="handleNumKey(String(num))">{{ num }}</el-button>
                </el-col>
                <el-col :span="16" style="margin-bottom:6px;">
                  <el-button type="primary" plain class="numpad-btn" @click="handleNumKey('0')">0</el-button>
                </el-col>
                <el-col :span="8" style="margin-bottom:6px;">
                  <el-button type="danger" plain class="numpad-btn" @click="handleNumKey('C')">
                    <el-icon><Back /></el-icon>
                  </el-button>
                </el-col>
              </el-row>
            </el-col>
          </el-row>

          <!-- Size Grid -->
          <div style="margin-top:14px; border-top:1px solid #EEE; padding-top:12px;">
            <div style="font-weight:600; margin-bottom:10px; color:#8C949E;">📐 Size Grid / 尺碼</div>
            <div v-if="loadingSizes" style="text-align:center; padding:20px;">
              <el-icon class="is-loading" size="28"><Loading /></el-icon>
            </div>
            <el-row :gutter="8" v-else>
              <el-col
                v-for="item in sizeGrid" :key="item.Size"
                :span="6"
                style="text-align:center; margin-bottom:12px;"
              >
                <div style="border:1px solid #e8f0f8; border-radius:8px; padding:6px 2px;
                            background:#f8f8f8; cursor:pointer; transition:all .2s;"
                  :style="inputSize === item.Size ? 'border-color:#D4A574; background:#FFF5EC;' : ''"
                  @click="selectSize(item.Size)"
                >
                  <el-button
                    type="warning"
                    plain
                    circle
                    class="size-btn"
                    :style="inputSize === item.Size ? 'background:#D4A574; color:#fff;' : ''"
                  >{{ item.Size }}</el-button>
                  <div style="font-size:12px; font-weight:700; color:#D4A574; margin-top:4px; white-space:nowrap;">
                    {{ item.CurrentQty }}&nbsp;/&nbsp;{{ item.MaxQty }}
                  </div>
                </div>
              </el-col>
              <el-col :span="24" v-if="sizeGrid.length === 0">
                <el-empty description="Select a Tool Code to load sizes" :image-size="60" />
              </el-col>
            </el-row>
          </div>

        </div>
      </el-col>
    </el-row>

    <!-- ══════════════ HISTORY DRAWER ══════════════ -->
    <el-drawer v-model="drawerVisible" direction="rtl" :size="drawerSize" title="📋 庫存歷史查詢 / Lịch Sử">
      <el-form :model="historyQuery" label-position="top" size="default">
        <el-row :gutter="10">
          <el-col :span="8">
            <el-form-item label="Tool Code">
              <el-input v-model="historyQuery.toolCode" clearable placeholder="e.g. 11-015-M-MID" />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="Start Date">
              <el-date-picker v-model="historyQuery.startDate" type="date"
                value-format="YYYY-MM-DD" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="End Date">
              <el-date-picker v-model="historyQuery.endDate" type="date"
                value-format="YYYY-MM-DD" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="2" style="display:flex; align-items:flex-end; padding-bottom:18px;">
            <el-button type="primary" @click="fetchHistory" :loading="loadingHistory">
              <el-icon><Search /></el-icon>
            </el-button>
          </el-col>
        </el-row>
      </el-form>

      <vxe-table :data="historyData" border stripe highlight-hover-row
        height="calc(100vh - 220px)" :loading="loadingHistory" size="small">
        <vxe-column type="seq" title="#" width="50" />
        <vxe-column field="TransType" title="Type" width="64" align="center">
          <template #default="{ row }">
            <el-tag :type="row.TransType === 'IN' ? 'success' : 'danger'" size="small">{{ row.TransType }}</el-tag>
          </template>
        </vxe-column>
        <vxe-column field="ToolCode"     title="Tool Code"  min-width="120" />
        <vxe-column field="PartName"     title="Part"       min-width="90" />
        <vxe-column field="Size"         title="Size"       width="70" align="center" />
        <vxe-column field="Qty"          title="Qty"        width="60" align="right" />
        <vxe-column field="LocationCode" title="Location"   width="90" />
        <vxe-column field="TargetLine"   title="Line"       width="90" />
        <vxe-column field="Operator"     title="Operator"   width="90" />
        <vxe-column field="TransTime"    title="Time"       min-width="150" />
      </vxe-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import {
  Tools, Search, Grid, Lock, Unlock, Delete, CirclePlus,
  Back, Timer, DocumentChecked, Location, Goods, Loading,
  OfficeBuilding,
} from '@element-plus/icons-vue'
import type { VxeTableInstance } from 'vxe-table'
import { useMasterStore } from '../stores/master'
import { useSessionStore } from '../stores/master'
import { getSizes, postInbound, getHistory } from '../api/toolApi'
import type { SizeItem } from '../api/toolApi'

// ── Stores ──
const masterStore  = useMasterStore()
const sessionStore = useSessionStore()

// ── Refs ──
const formRef        = ref()
const tableRef       = ref<VxeTableInstance>()
const barcodeInputRef = ref<any>()

// ── Form state ──
const locked = ref(false)
const form = reactive({
  brand:        '',
  shoeModel:    '',
  toolType:     '',
  toolCode:     '',
  partName:     '',
  locationCode: '',
})

const formRules = {
  toolCode:     [{ required: true, message: 'Required', trigger: 'change' }],
  locationCode: [{ required: true, message: 'Required', trigger: 'change' }],
}

// ── Cascading computed options ──
const shoeModelOptions = computed(() => masterStore.shoeModelsByBrand(form.brand))
const toolTypeOptions  = computed(() => masterStore.toolTypesByFilter(form.brand, form.shoeModel))
const filteredTools    = computed(() => masterStore.toolsByFilter(form.brand, form.shoeModel, form.toolType))

// ── Scanner ──
const scannerMode  = ref(false)
const barcodeValue = ref('')
const barcodeBuffer = ref('')

// ── Input fields ──
const inputSize = ref('')
const inputQty  = ref('')

// ── Staging list ──
interface StagingRow {
  id: number
  toolCode: string
  partName: string
  size: string
  qty: number
  locationCode: string
}
const stagingRows = reactive<StagingRow[]>([])

const totalQty = computed(() => stagingRows.reduce((s, r) => s + r.qty, 0))

// ── Size grid ──
const sizeGrid    = ref<SizeItem[]>([])
const loadingSizes = ref(false)

// ── Submitting ──
const submitting = ref(false)

// ── History drawer ──
const drawerVisible  = ref(false)
const loadingHistory = ref(false)
const historyData    = ref<any[]>([])
const historyQuery   = reactive({ toolCode: '', startDate: '', endDate: '' })
const screenWidth    = ref(window.innerWidth)
const drawerSize     = computed(() => screenWidth.value < 768 ? '100%' : '62%')

// ── Cascading reset handlers ──
function onBrandChange() {
  form.shoeModel = ''
  form.toolType  = ''
  form.toolCode  = ''
  form.partName  = ''
  sizeGrid.value = []
}
function onShoeModelChange() {
  form.toolType  = ''
  form.toolCode  = ''
  form.partName  = ''
  sizeGrid.value = []
}
// ─────────────────────────────
// Event handlers
// ─────────────────────────────

function lockForm() {
  if (!form.toolCode || !form.locationCode) {
    ElMessage.warning('Please select Tool Code and Location first.')
    return
  }
  locked.value = true
  ElMessage.success('Form locked.')
  nextTick(() => barcodeInputRef.value?.focus())
}

function unlockForm() {
  locked.value = false
  ElMessage.info('Form unlocked.')
}

function onToolTypeChange() {
  form.toolCode = ''
  form.partName = ''
  sizeGrid.value = []
}

// Khi toolCode thay đổi (select, barcode, programmatic) → cập nhật partName
function onToolCodeChange(code: string) {
  const tool = masterStore.tools.find(t => t.ToolCode === code)
  form.partName = tool?.PartName || ''
}

async function loadSizes() {
  if (!form.toolCode) { sizeGrid.value = []; return }
  loadingSizes.value = true
  try {
    const res = await getSizes(form.toolCode, form.locationCode || undefined)
    sizeGrid.value = res.data.data
  } catch {
    sizeGrid.value = []
  } finally {
    loadingSizes.value = false
  }
}

// ── CORE FIX: watch thay vì chỉ dùng @change ──
// Kích hoạt loadSizes khi toolCode HOẶC locationCode thay đổi,
// bất kể nguồn: chọn tay, barcode scanner, hay gán programmatically.
watch(
  [() => form.toolCode, () => form.locationCode],
  async ([newCode], [oldCode]) => {
    // Reset size khi đổi tool code
    if (newCode !== oldCode) {
      sizeGrid.value = []
      inputSize.value = ''
    }
    if (newCode) await loadSizes()
  }
)

function selectSize(size: string) {
  inputSize.value = size
  nextTick(() => barcodeInputRef.value?.focus())
}

function handleNumKey(key: string) {
  if (key === 'C') inputQty.value = inputQty.value.slice(0, -1)
  else inputQty.value += key
}

function addToStaging() {
  if (!form.toolCode) { ElMessage.warning('Select a Tool Code first.'); return }
  if (!form.locationCode) { ElMessage.warning('Select a Location first.'); return }
  if (!inputSize.value.trim()) { ElMessage.warning('Select a Size.'); return }
  const qty = parseInt(inputQty.value, 10)
  if (isNaN(qty) || qty <= 0) { ElMessage.warning('Qty must be > 0.'); return }

  stagingRows.push({
    id: Date.now(),
    toolCode:     form.toolCode,
    partName:     form.partName,
    size:         inputSize.value.trim(),
    qty,
    locationCode: form.locationCode,
  })

  ElNotification({ type: 'success', title: 'Added', message: `${form.toolCode} × ${qty} (${inputSize.value})`, position: 'bottom-left', duration: 1800 })
  inputQty.value = ''
}

function removeRow(row: StagingRow) {
  const idx = stagingRows.findIndex(r => r.id === row.id)
  if (idx > -1) stagingRows.splice(idx, 1)
}

async function confirmInbound() {
  if (stagingRows.length === 0) { ElMessage.warning('No items to submit.'); return }
  try {
    await ElMessageBox.confirm(`Submit ${stagingRows.length} inbound item(s)?`, 'Confirm', { type: 'warning' })
  } catch { return }

  submitting.value = true
  try {
    const items = stagingRows.map(r => ({
      toolCode:     r.toolCode,
      size:         r.size,
      locationCode: r.locationCode,
      qty:          r.qty,
    }))
    await postInbound(sessionStore.operator, items)
    ElMessage.success(`Inbound successful: ${items.length} item(s)`)
    stagingRows.splice(0)
    await loadSizes() // refresh stock
  } catch {
    // error handled by axios interceptor
  } finally {
    submitting.value = false
  }
}

// ── Barcode scanner ──
function enableScanner() {
  scannerMode.value = true
  barcodeBuffer.value = ''
  document.addEventListener('keydown', onKeyDown)
  ElMessage.success('Scanner mode ON')
}

function disableScanner() {
  scannerMode.value = false
  document.removeEventListener('keydown', onKeyDown)
  ElMessage.info('Keyboard mode ON')
}

function onKeyDown(e: KeyboardEvent) {
  if (!scannerMode.value) return
  if (e.key === 'Enter') {
    processBarcodeBuffer(barcodeBuffer.value)
    barcodeBuffer.value = ''
  } else if (/^[ -~]$/.test(e.key)) {
    barcodeBuffer.value += e.key
  }
}

function processBarcodeBuffer(raw: string) {
  // Expected format: TOOLCODE*SIZE*QTY
  const parts = raw.split('*')
  if (parts.length >= 3) {
    form.toolCode    = parts[0] ?? ''
    inputSize.value  = parts[1] ?? ''
    inputQty.value   = parts[2] ?? ''
    const tool = masterStore.tools.find(t => t.ToolCode === parts[0])
    form.partName = tool?.PartName || ''
    addToStaging()
  } else {
    ElMessage.error(`Invalid barcode format: ${raw}`)
  }
  barcodeValue.value = ''
}

function handleBarcodeScan() {
  if (!barcodeValue.value.trim()) return
  processBarcodeBuffer(barcodeValue.value.trim())
}

// ── History ──
async function fetchHistory() {
  loadingHistory.value = true
  try {
    const res = await getHistory({
      transType: 'IN',
      toolCode:  historyQuery.toolCode || undefined,
      startDate: historyQuery.startDate || undefined,
      endDate:   historyQuery.endDate || undefined,
    })
    historyData.value = res.data.data
    ElMessage.success(`Found ${res.data.totalCount} record(s)`)
  } catch {
    historyData.value = []
  } finally {
    loadingHistory.value = false
  }
}

// ── Lifecycle ──
onMounted(async () => {
  window.addEventListener('resize', () => { screenWidth.value = window.innerWidth })
  await masterStore.fetchMaster()
  setTimeout(() => barcodeInputRef.value?.focus(), 400)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeyDown)
})
</script>
