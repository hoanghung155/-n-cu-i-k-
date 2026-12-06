<template>
  <div class="fade-in">
    <!-- ══════════════ TOP FORM ══════════════ -->
    <div class="card-outbound" style="padding:12px 16px; margin-bottom:12px;">
      <el-form :model="form" ref="formRef" size="large" :rules="formRules" label-position="top">
        <el-row :gutter="12" align="middle">
          <!-- Brand -->
          <el-col :xs="12" :sm="8" :md="3">
            <el-form-item label="Khách hàng / Brand">
              <el-select v-model="form.brand" filterable clearable :disabled="locked"
                placeholder="ON, PUMA..." @change="onBrandChange" style="width:100%">
                <el-option v-for="b in masterStore.brandOptions" :key="b.value"
                  :label="b.label" :value="b.value">
                  <span style="font-weight:700;">{{ b.label }}</span>
                </el-option>
                <template #prefix><el-icon style="color:#5B8DB8"><OfficeBuilding /></el-icon></template>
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
                <template #prefix><el-icon style="color:#5B8DB8"><Goods /></el-icon></template>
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
                <template #prefix><el-icon style="color:#5B8DB8"><Tools /></el-icon></template>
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
                <template #prefix><el-icon style="color:#5B8DB8"><Search /></el-icon></template>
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
          <el-col :xs="12" :sm="8" :md="3" style="display:flex; align-items:flex-end; padding-bottom:4px;">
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

      <!-- LEFT: Staging -->
      <el-col :xs="24" :sm="12" style="min-width:340px;">
        <div class="card-outbound" style="padding:0; height:calc(100vh - 200px); display:flex; flex-direction:column;">
          <div style="padding:12px 16px; border-bottom:1px solid #EEE; display:flex; justify-content:space-between; align-items:center;">
            <span class="section-title outbound">📤 Xuất kho / Cho mượn Khuôn (Outbound & Borrow)</span>
            <el-tag type="info" style="font-weight:700;">{{ stagingRows.length }} item(s)</el-tag>
          </div>

          <div style="padding:10px 12px; display:flex; gap:8px;">
            <el-button type="danger" plain round size="large" style="flex:1;font-weight:700;"
              :loading="submitting" @click="confirmOutbound" id="btn-confirm-outbound"
              :disabled="!isValid">
              <el-icon><DocumentChecked /></el-icon>&nbsp;Xác nhận Xuất/Mượn Khuôn
            </el-button>
            <el-button type="info" plain round size="large" style="flex:1;font-weight:700;"
              @click="drawerVisible = true">
              <el-icon><Timer /></el-icon>&nbsp;Lịch Sử
            </el-button>
          </div>

          <div style="padding:4px 16px 8px; font-size:14px; color:#F56C6C; font-weight:600;">
            📦 Tổng xuất/mượn: {{ totalQty }} | 👤 {{ borrowForm.borrower || '---' }} → {{ borrowForm.borrowUnit || '---' }}
          </div>

          <div style="flex:1; overflow:hidden; padding:0 8px 8px;">
            <vxe-table
              :data="stagingRows"
              border stripe highlight-hover-row resizable show-overflow
              size="small" height="100%"
              :row-config="{ keyField: 'id', height: 46 }"
              :header-cell-style="() => ({ background: '#EBF3FB', fontWeight: '700' })"
            >
              <vxe-column type="seq" title="#" width="44" />
              <vxe-column field="toolCode"     title="Code"     min-width="120" />
              <vxe-column field="partName"     title="Part"     min-width="80" />
              <vxe-column field="size"         title="Size"     width="68" align="center">
                <template #default="{ row }">
                  <el-tag type="warning" size="small">{{ row.size }}</el-tag>
                </template>
              </vxe-column>
              <vxe-column field="qty" title="Qty" width="60" align="right">
                <template #default="{ row }">
                  <span style="color:#F56C6C; font-weight:700;">{{ row.qty }}</span>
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

      <!-- RIGHT: Fast Input -->
      <el-col :xs="24" :sm="12" style="min-width:340px;">
        <div class="card-outbound" style="padding:14px; height:calc(100vh - 200px); overflow-y:auto;">
          <div class="section-title outbound" style="margin-bottom:12px;">🔧 Xuất/Mượn Nhanh (Outbound & Borrow)</div>

          <!-- Barcode -->
          <div style="margin-bottom:14px;">
            <div style="font-weight:600; margin-bottom:6px; color:#8C949E;">🔲 Barcode / 條碼</div>
            <el-input ref="barcodeInputRef" v-model="barcodeValue" :readonly="scannerMode"
              placeholder="Scan or type barcode..." size="large" clearable
              @keyup.enter="handleBarcodeScan">
              <template #append>
                <el-button v-if="scannerMode" type="primary" plain round @click="disableScanner">⌨️ Keyboard</el-button>
                <el-button v-else type="warning" plain round @click="enableScanner">📷 Scanner</el-button>
              </template>
            </el-input>
          </div>

          <el-row :gutter="12">
            <el-col :span="12">
              <div style="font-weight:600; margin-bottom:8px; color:#8C949E;">🔢 Input / 輸入</div>
              <el-form size="large" label-position="left">
                <el-form-item label="Size">
                  <el-input v-model="inputSize" :readonly="scannerMode"
                    :input-style="{textAlign:'center',fontWeight:'bold',fontSize:'18px'}" clearable />
                </el-form-item>
                <el-form-item label="Qty">
                  <el-input v-model="inputQty" :readonly="scannerMode"
                    :input-style="{textAlign:'center',fontWeight:'bold',fontSize:'18px'}" />
                </el-form-item>
                <el-button type="danger" plain round size="large" style="width:100%;font-weight:700;margin-top:4px;"
                  @click="addToStaging">
                  <el-icon><CirclePlus /></el-icon>&nbsp;Thêm (增加)
                </el-button>
              </el-form>
            </el-col>

            <el-col :span="12">
              <div style="font-weight:600; margin-bottom:8px; color:#8C949E;">🔢 Numpad</div>
              <el-row :gutter="6">
                <el-col :span="8" v-for="num in [7,8,9,4,5,6,1,2,3]" :key="num" style="margin-bottom:6px;">
                  <el-button type="primary" plain class="numpad-btn" @click="handleNumKey(String(num))">{{ num }}</el-button>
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
            <div style="font-weight:600; margin-bottom:10px; color:#8C949E;">📐 Size Grid / 尺碼 (Stock Available)</div>
            <div v-if="loadingSizes" style="text-align:center; padding:20px;">
              <el-icon class="is-loading" size="28"><Loading /></el-icon>
            </div>
            <el-row :gutter="8" v-else>
              <el-col v-for="item in sizeGrid" :key="item.Size" :span="6"
                style="text-align:center; margin-bottom:12px;">
                <div style="border:1px solid #e8f0f8; border-radius:8px; padding:6px 2px; background:#f8f8f8;"
                  :style="inputSize === item.Size ? 'border-color:#5B8DB8; background:#EBF3FB;' : ''"
                  @click="selectSize(item.Size)">
                  <el-button type="primary" plain circle class="size-btn"
                    :disabled="item.CurrentQty === 0"
                    :style="inputSize === item.Size ? 'background:#5B8DB8; color:#fff;' : ''">
                    {{ item.Size }}
                  </el-button>
                  <!-- Show current stock -->
                  <div style="font-size:12px; font-weight:700; margin-top:4px;"
                    :style="item.CurrentQty === 0 ? 'color:#F56C6C;' : 'color:#5B8DB8;'">
                    {{ item.CurrentQty }}&nbsp;/&nbsp;{{ item.MaxQty }}
                  </div>
                </div>
              </el-col>
              <el-col :span="24" v-if="sizeGrid.length === 0">
                <el-empty description="Select a Tool Code to load sizes" :image-size="60" />
              </el-col>
            </el-row>
          </div>

          <!-- ── BORROWING FIELDS ── -->
          <div style="margin-top:14px; border-top:2px solid #D4A574; padding-top:14px;">
            <div style="font-weight:700; margin-bottom:10px; color:#D4A574; font-size:15px;">📋 Thông tin Mượn Khuôn (借出資訊)</div>
            <el-form :model="borrowForm" label-position="top" size="default">
              <el-row :gutter="10">
                <el-col :span="12">
                  <el-form-item label="Đơn vị mượn / 借出單位">
                    <el-input v-model="borrowForm.borrowUnit" placeholder="Nhập đơn vị mượn..." clearable>
                      <template #prefix><el-icon><OfficeBuilding /></el-icon></template>
                    </el-input>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="Người mượn / 借出人">
                    <el-input v-model="borrowForm.borrower" placeholder="Tên người mượn..." clearable>
                      <template #prefix><el-icon><User /></el-icon></template>
                    </el-input>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="Người xử lý / 經手人">
                    <el-input v-model="borrowForm.handler" placeholder="Người xử lý...">
                      <template #prefix><el-icon><UserFilled /></el-icon></template>
                    </el-input>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="Thời gian mượn / 時間">
                    <el-date-picker v-model="borrowForm.borrowDate" type="datetime"
                      format="YYYY-MM-DD HH:mm" disabled style="width:100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="24">
                  <el-form-item label="Ngày dự kiến trả * / 預計歸還時間">
                    <el-date-picker v-model="borrowForm.expectedReturnDate" type="date"
                      format="YYYY-MM-DD" value-format="YYYY-MM-DD"
                      placeholder="Chọn ngày trả khuôn (bắt buộc)"
                      :disabled-date="disablePastDates"
                      style="width:100%" />
                  </el-form-item>
                </el-col>
                <el-col :span="24">
                  <el-form-item label="Lý do mượn / 借出原因">
                    <el-input v-model="borrowForm.borrowReason" type="textarea" :rows="3"
                      placeholder="Nhập lý do mượn khuôn..." />
                  </el-form-item>
                </el-col>
              </el-row>
            </el-form>

            <!-- Rules -->
            <div style="background:#FFF5EC; border-radius:8px; padding:12px; margin-top:8px; border-left:4px solid #D4A574;">
              <div style="font-weight:700; color:#D4A574; margin-bottom:6px;">⚠️ Quy định mượn khuôn:</div>
              <ul style="margin:0; padding-left:18px; font-size:13px; color:#666; line-height:1.9;">
                <li>Kiểm tra kỹ tình trạng khuôn <strong>trước khi giao</strong>.</li>
                <li>Ghi rõ <strong>đơn vị mượn</strong> và <strong>ngày hẹn trả</strong> (bắt buộc).</li>
                <li>Sau khi xác nhận, trạng thái khuôn chuyển sang <el-tag size="small" type="warning">Đang cho mượn</el-tag>.</li>
                <li>Quá hạn trả sẽ bị <strong style="color:#F56C6C;">tô đỏ</strong> trong danh sách tồn kho.</li>
              </ul>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- HISTORY DRAWER -->
    <el-drawer v-model="drawerVisible" direction="rtl" :size="drawerSize" title="📤 出庫歷史查詢">
      <el-form :model="historyQuery" label-position="top" size="default">
        <el-row :gutter="10">
          <el-col :span="8">
            <el-form-item label="Tool Code">
              <el-input v-model="historyQuery.toolCode" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="Start Date">
              <el-date-picker v-model="historyQuery.startDate" type="date" value-format="YYYY-MM-DD" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="7">
            <el-form-item label="End Date">
              <el-date-picker v-model="historyQuery.endDate" type="date" value-format="YYYY-MM-DD" style="width:100%" />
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
        <vxe-column field="TransType"    title="Type"     width="64" align="center">
          <template #default="{ row }">
            <el-tag :type="row.TransType === 'IN' ? 'success' : 'danger'" size="small">{{ row.TransType }}</el-tag>
          </template>
        </vxe-column>
        <vxe-column field="ToolCode"     title="Tool Code" min-width="120" />
        <vxe-column field="PartName"     title="Part"      min-width="90" />
        <vxe-column field="Size"         title="Size"      width="70" align="center" />
        <vxe-column field="Qty"          title="Qty"       width="60" align="right" />
        <vxe-column field="LocationCode" title="Location"  width="90" />
        <vxe-column field="Operator"     title="Operator"  width="90" />
        <vxe-column field="TransTime"    title="Time"      min-width="150" />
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
  OfficeBuilding, User, UserFilled,
} from '@element-plus/icons-vue'
import { useMasterStore, useSessionStore } from '../stores/master'
import { getSizes, postOutbound, getHistory } from '../api/toolApi'
import type { SizeItem } from '../api/toolApi'

const masterStore  = useMasterStore()
const sessionStore = useSessionStore()

const barcodeInputRef = ref<any>()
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

// ── Cascading reset handlers ──
function onBrandChange() {
  form.shoeModel = ''; form.toolType = ''; form.toolCode = ''; form.partName = ''; sizeGrid.value = []
}
function onShoeModelChange() {
  form.toolType = ''; form.toolCode = ''; form.partName = ''; sizeGrid.value = []
}

// ── Borrowing form ──
const borrowForm = reactive({
  borrowUnit:         '',
  borrower:           '',
  handler:            sessionStore.operator,
  borrowDate:         new Date(),
  expectedReturnDate: '',
  borrowReason:       '',
})

const isValid = computed(() =>
  stagingRows.length > 0 &&
  borrowForm.borrowUnit.trim() !== '' &&
  borrowForm.borrower.trim()   !== '' &&
  borrowForm.expectedReturnDate !== '' &&
  borrowForm.borrowReason.trim() !== ''
)

function disablePastDates(date: Date): boolean {
  return date < new Date(new Date().setHours(0, 0, 0, 0))
}

const scannerMode   = ref(false)
const barcodeValue  = ref('')
const barcodeBuffer = ref('')
const inputSize     = ref('')
const inputQty      = ref('')
const submitting    = ref(false)
const loadingSizes  = ref(false)
const sizeGrid      = ref<SizeItem[]>([])

interface StagingRow { id: number; toolCode: string; partName: string; size: string; qty: number; locationCode: string }
const stagingRows = reactive<StagingRow[]>([])
const totalQty = computed(() => stagingRows.reduce((s, r) => s + r.qty, 0))

const drawerVisible  = ref(false)
const loadingHistory = ref(false)
const historyData    = ref<any[]>([])
const historyQuery   = reactive({ toolCode: '', startDate: '', endDate: '' })
const screenWidth    = ref(window.innerWidth)
const drawerSize     = computed(() => screenWidth.value < 768 ? '100%' : '62%')

function lockForm() {
  if (!form.toolCode || !form.locationCode) { ElMessage.warning('Select Tool Code & Location first.'); return }
  locked.value = true
  ElMessage.success('Form locked.')
  nextTick(() => barcodeInputRef.value?.focus())
}
function unlockForm() { locked.value = false }
function onToolTypeChange() { form.toolCode = ''; form.partName = ''; sizeGrid.value = [] }
function onToolCodeChange(code: string) {
  const tool = masterStore.tools.find(t => t.ToolCode === code)
  form.partName = tool?.PartName || ''
}
async function loadSizes() {
  if (!form.toolCode) { sizeGrid.value = []; return }
  loadingSizes.value = true
  try { sizeGrid.value = (await getSizes(form.toolCode, form.locationCode || undefined)).data.data }
  catch { sizeGrid.value = [] }
  finally { loadingSizes.value = false }
}
// ── CORE FIX: watch theo dõi cả toolCode và locationCode ──
watch(
  [() => form.toolCode, () => form.locationCode],
  async ([newCode], [oldCode]) => {
    if (newCode !== oldCode) { sizeGrid.value = []; inputSize.value = '' }
    if (newCode) await loadSizes()
  }
)
function selectSize(size: string) { inputSize.value = size }
function handleNumKey(key: string) {
  if (key === 'C') inputQty.value = inputQty.value.slice(0, -1)
  else inputQty.value += key
}
function addToStaging() {
  if (!form.toolCode)       { ElMessage.warning('Select a Tool Code.'); return }
  if (!form.locationCode)   { ElMessage.warning('Select a Location.'); return }
  if (!inputSize.value.trim()) { ElMessage.warning('Select a Size.'); return }
  const qty = parseInt(inputQty.value, 10)
  if (isNaN(qty) || qty <= 0) { ElMessage.warning('Qty must be > 0.'); return }
  // Check available stock
  const stockItem = sizeGrid.value.find(s => s.Size === inputSize.value)
  if (stockItem && qty > stockItem.CurrentQty) {
    ElMessage.error(`Insufficient stock! Available: ${stockItem.CurrentQty}`)
    return
  }
  stagingRows.push({ id: Date.now(), toolCode: form.toolCode, partName: form.partName, size: inputSize.value.trim(), qty, locationCode: form.locationCode })
  ElNotification({ type: 'success', title: 'Added', message: `${form.toolCode} OUT × ${qty} (${inputSize.value})`, position: 'bottom-left', duration: 1800 })
  inputQty.value = ''
}
function removeRow(row: StagingRow) {
  const idx = stagingRows.findIndex(r => r.id === row.id)
  if (idx > -1) stagingRows.splice(idx, 1)
}
async function confirmOutbound() {
  if (stagingRows.length === 0) { ElMessage.warning('Chưa có khuôn nào trong danh sách.'); return }
  if (!isValid.value) { ElMessage.warning('Vui lòng điền đủ: Đơn vị mượn, Người mượn, Ngày trả và Lý do mượn.'); return }
  const confirmMsg = `Xác nhận cho mượn ${stagingRows.length} khuôn?\n` +
    `👤 Người mượn: ${borrowForm.borrower} (${borrowForm.borrowUnit})\n` +
    `📅 Ngày hẹn trả: ${borrowForm.expectedReturnDate}`
  try { await ElMessageBox.confirm(confirmMsg, 'Xác nhận Xuất/Mượn Khuôn', { type: 'warning', confirmButtonText: 'Xác nhận', cancelButtonText: 'Huỷ' }) }
  catch { return }
  submitting.value = true
  try {
    const items = stagingRows.map(r => ({
      toolCode:           r.toolCode,
      size:               r.size,
      locationCode:       r.locationCode,
      qty:                r.qty,
      remark: `[BORROW] Unit:${borrowForm.borrowUnit} | Borrower:${borrowForm.borrower} | Handler:${borrowForm.handler} | ReturnBy:${borrowForm.expectedReturnDate} | Reason:${borrowForm.borrowReason}`,
    }))
    await postOutbound(sessionStore.operator, items)
    ElMessage.success(`✅ Cho mượn thành công ${stagingRows.length} khuôn!`)
    stagingRows.splice(0)
    borrowForm.borrowUnit = ''; borrowForm.borrower = ''; borrowForm.expectedReturnDate = ''; borrowForm.borrowReason = ''
    borrowForm.borrowDate = new Date()
    await loadSizes()
  } catch {} finally { submitting.value = false }
}
function enableScanner() { scannerMode.value = true; barcodeBuffer.value = ''; document.addEventListener('keydown', onKeyDown); ElMessage.success('Scanner mode ON') }
function disableScanner() { scannerMode.value = false; document.removeEventListener('keydown', onKeyDown); ElMessage.info('Keyboard mode ON') }
function onKeyDown(e: KeyboardEvent) {
  if (!scannerMode.value) return
  if (e.key === 'Enter') { processBarcodeBuffer(barcodeBuffer.value); barcodeBuffer.value = '' }
  else if (/^[ -~]$/.test(e.key)) barcodeBuffer.value += e.key
}
function processBarcodeBuffer(raw: string) {
  const parts = raw.split('*')
  if (parts.length >= 3) {
    form.toolCode = parts[0] ?? ''; inputSize.value = parts[1] ?? ''; inputQty.value = parts[2] ?? ''
    form.partName = masterStore.tools.find(t => t.ToolCode === parts[0])?.PartName || ''
    addToStaging()
  } else { ElMessage.error(`Invalid barcode: ${raw}`) }
  barcodeValue.value = ''
}
function handleBarcodeScan() { if (barcodeValue.value.trim()) processBarcodeBuffer(barcodeValue.value.trim()) }
async function fetchHistory() {
  loadingHistory.value = true
  try {
    const res = await getHistory({ transType: 'OUT', toolCode: historyQuery.toolCode || undefined, startDate: historyQuery.startDate || undefined, endDate: historyQuery.endDate || undefined })
    historyData.value = res.data.data
    ElMessage.success(`Found ${res.data.totalCount} record(s)`)
  } catch { historyData.value = [] } finally { loadingHistory.value = false }
}
onMounted(async () => {
  window.addEventListener('resize', () => { screenWidth.value = window.innerWidth })
  await masterStore.fetchMaster()
  setTimeout(() => barcodeInputRef.value?.focus(), 400)
})
onUnmounted(() => { document.removeEventListener('keydown', onKeyDown) })
</script>
