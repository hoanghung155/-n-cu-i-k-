<template>
  <div class="fade-in">

    <!-- ══ TOP FORM BAR ══ -->
    <div class="card-scrap" style="padding:12px 16px; margin-bottom:12px;">
      <el-form :model="form" ref="formRef" size="large" label-position="top">
        <el-row :gutter="12" align="middle">

          <!-- Tool Type -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Loại khuôn / 類型" prop="toolType">
              <el-select v-model="form.toolType" filterable placeholder="Chọn loại" @change="onTypeChange" style="width:100%">
                <el-option v-for="o in masterStore.toolTypeOptions" :key="o.value" :label="o.label" :value="o.value" />
                <template #prefix><el-icon style="color:#F56C6C"><Tools /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Tool Code -->
          <el-col :xs="12" :sm="8" :md="5">
            <el-form-item label="Mã khuôn / 模具編號" prop="toolCode">
              <el-select v-model="form.toolCode" filterable placeholder="Tìm mã khuôn..." @change="onToolChange" style="width:100%">
                <el-option v-for="t in filteredTools" :key="t.ToolCode" :label="t.ToolCode" :value="t.ToolCode">
                  <span style="font-weight:600;">{{ t.ToolCode }}</span>
                  <el-tag size="small" type="danger" style="margin-left:8px;">{{ t.PartName }}</el-tag>
                </el-option>
                <template #prefix><el-icon style="color:#F56C6C"><Search /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Part Name -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Tên chi tiết / 零件名">
              <el-input v-model="form.partName" readonly :input-style="{fontWeight:'bold',color:'#5a5a5a'}">
                <template #prefix><el-icon><Goods /></el-icon></template>
              </el-input>
            </el-form-item>
          </el-col>

          <!-- Location -->
          <el-col :xs="12" :sm="8" :md="4">
            <el-form-item label="Vị trí / 庫位" prop="locationCode">
              <el-select v-model="form.locationCode" @change="onLocationChange" style="width:100%">
                <el-option v-for="l in masterStore.locationOptions" :key="l.value" :label="l.label" :value="l.value" />
                <template #prefix><el-icon><Location /></el-icon></template>
              </el-select>
            </el-form-item>
          </el-col>

          <!-- Current Stock badge -->
          <el-col :xs="12" :sm="8" :md="4" style="display:flex;align-items:flex-end;padding-bottom:4px;">
            <div style="text-align:center;width:100%;background:#FFF0F0;border-radius:8px;padding:8px;border:1px solid #FFCDD2;">
              <div style="font-size:12px;color:#F56C6C;font-weight:600;">Tồn hiện tại</div>
              <div style="font-size:26px;font-weight:700;color:#F56C6C;line-height:1.2;">{{ currentStock }}</div>
            </div>
          </el-col>

        </el-row>
      </el-form>
    </div>

    <!-- ══ SPLIT SCREEN ══ -->
    <el-row :gutter="12">

      <!-- ── LEFT: Scrap Form ── -->
      <el-col :xs="24" :sm="14" style="min-width:380px;">
        <div class="card-scrap" style="padding:0;height:calc(100vh - 200px);display:flex;flex-direction:column;">

          <!-- Header -->
          <div style="padding:12px 16px;border-bottom:2px solid #F56C6C;display:flex;justify-content:space-between;align-items:center;background:#FFF5F5;">
            <span style="font-weight:700;font-size:18px;color:#F56C6C;">
              <el-icon style="vertical-align:middle;margin-right:4px;"><Delete /></el-icon>
              Báo Phế / Hủy Khuôn (Scrap / 報廢)
            </span>
            <el-tag type="danger" effect="dark" size="large">⚠️ VĨNH VIỄN</el-tag>
          </div>

          <!-- Form Body -->
          <div style="flex:1;overflow-y:auto;padding:18px;">
            <el-form :model="form" ref="scrapFormRef" label-position="top" size="large">

              <!-- Size select + qty row -->
              <el-row :gutter="12">
                <el-col :span="12">
                  <el-form-item label="Size báo phế / 尺碼" required>
                    <el-select v-model="form.size" filterable placeholder="Chọn size..." @change="onSizeChange" style="width:100%">
                      <el-option v-for="s in sizeGrid" :key="s.Size" :value="s.Size"
                        :disabled="s.CurrentQty === 0">
                        <span style="font-weight:700;">{{ s.Size }}</span>
                        <el-tag size="small" :type="s.CurrentQty===0?'danger':'success'" style="margin-left:8px;">
                          Tồn: {{ s.CurrentQty }}
                        </el-tag>
                      </el-option>
                    </el-select>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item required>
                    <template #label>
                      <span>Số lượng báo phế / 報廢數量
                        <el-tag v-if="form.size" size="small" type="warning" style="margin-left:4px;">
                          Max: {{ maxQuantity }}
                        </el-tag>
                      </span>
                    </template>
                    <el-input-number
                      v-model="form.quantity"
                      :min="1"
                      :max="maxQuantity"
                      :step="1"
                      style="width:100%;"
                      controls-position="right"
                      :disabled="!form.size"
                      @change="clampQty"
                    />
                  </el-form-item>
                </el-col>
              </el-row>

              <!-- Reason Category -->
              <el-form-item label="Phân loại lý do / 報廢原因分類" required>
                <el-select v-model="form.reasonCategory" placeholder="Bắt buộc chọn lý do..." style="width:100%" @change="form.description=''">
                  <el-option v-for="r in REASON_OPTIONS" :key="r.value" :label="r.label" :value="r.value">
                    <el-tag size="small" :type="r.tagType" style="margin-right:8px;">{{ r.value }}</el-tag>
                    {{ r.label }}
                  </el-option>
                </el-select>
              </el-form-item>

              <!-- Description -->
              <el-form-item :required="needsDescription">
                <template #label>
                  <span>Mô tả chi tiết / 詳細說明
                    <el-tag v-if="needsDescription" size="small" type="danger" style="margin-left:4px;">Bắt buộc</el-tag>
                  </span>
                </template>
                <el-input
                  v-model="form.description"
                  type="textarea"
                  :rows="3"
                  placeholder="Nhập mô tả chi tiết tình trạng khuôn..."
                  :style="needsDescription&&!form.description.trim() ? 'border-color:#F56C6C' : ''"
                />
              </el-form-item>

              <!-- Reporter + Date -->
              <el-row :gutter="12">
                <el-col :span="12">
                  <el-form-item label="Người báo phế / 報廢人" required>
                    <el-input v-model="form.reporter" placeholder="Họ tên người báo phế..." clearable>
                      <template #prefix><el-icon><User /></el-icon></template>
                    </el-input>
                  </el-form-item>
                </el-col>
                <el-col :span="12">
                  <el-form-item label="Ngày báo phế / 報廢日期">
                    <el-date-picker v-model="form.scrapDate" type="datetime"
                      format="YYYY-MM-DD HH:mm" disabled style="width:100%" />
                  </el-form-item>
                </el-col>
              </el-row>

              <!-- Evidence Upload -->
              <el-form-item>
                <template #label>
                  <span>Đính kèm hình ảnh / 附件圖片
                    <el-tag v-if="needsEvidence" size="small" type="danger" style="margin-left:4px;">Bắt buộc cho lý do này</el-tag>
                    <el-tag size="small" type="info" style="margin-left:4px;">Tối đa 3 ảnh</el-tag>
                  </span>
                </template>
                <el-upload
                  v-model:file-list="form.evidenceImages"
                  list-type="picture-card"
                  :limit="3"
                  :auto-upload="false"
                  accept="image/*"
                  :on-exceed="() => ElMessage.warning('Tối đa 3 ảnh minh chứng!')"
                >
                  <el-icon><Plus /></el-icon>
                  <template #tip>
                    <div style="font-size:12px;color:#909399;margin-top:4px;">
                      JPG/PNG/WEBP · Tối đa 3 ảnh · Chỉ upload UI
                    </div>
                  </template>
                </el-upload>
              </el-form-item>

              <!-- Validation hints -->
              <div v-if="!isValid && form.toolCode" style="margin-top:10px;padding:10px;background:#FFF5F5;border-radius:6px;font-size:13px;color:#F56C6C;">
                <div style="font-weight:600;margin-bottom:4px;">⚠️ Chưa đủ điều kiện:</div>
                <ul style="margin:0;padding-left:16px;line-height:1.5;">
                  <li v-if="!form.size">Chưa chọn Size</li>
                  <li v-if="!form.quantity || form.quantity <= 0">Số lượng phải > 0</li>
                  <li v-if="!form.reasonCategory">Chưa chọn phân loại lý do</li>
                  <li v-if="needsDescription && !form.description.trim()">Mô tả chi tiết bắt buộc với lý do này</li>
                  <li v-if="needsEvidence && form.evidenceImages.length === 0">Bắt buộc đính kèm hình ảnh</li>
                </ul>
              </div>

              <!-- Batch Scraping Section -->
              <div style="background:#f5f7fa;padding:12px;border-radius:8px;border:1px dashed #dcdfe6;margin-top:16px;">
                <div style="font-weight:600;margin-bottom:8px;display:flex;align-items:center;gap:6px;color:#606266;">
                  <el-icon><Aim /></el-icon> Báo phế hàng loạt
                </div>
                <el-input v-model="barcodeValue" placeholder="Quét mã vạch (ToolCode*Size)..." clearable @keyup.enter="handleBarcodeScan">
                  <template #prefix><el-icon><Search /></el-icon></template>
                </el-input>
                <el-button type="warning" plain style="width:100%;margin-top:10px;font-weight:700;" :disabled="!isValid" @click="addToStaging">
                  <el-icon><Bottom /></el-icon>&nbsp;Thêm vào danh sách chờ
                </el-button>
              </div>

              <!-- Staging Table -->
              <div style="margin-top:16px;" v-if="stagingList.length > 0">
                <vxe-table :data="stagingList" border stripe size="small" height="200"
                  :header-cell-style="() => ({ background: '#FFF5F5', color: '#F56C6C', fontWeight: '700' })">
                  <vxe-column type="seq" width="40" />
                  <vxe-column field="toolCode" title="Mã khuôn" min-width="110" />
                  <vxe-column field="size" title="Size" width="60" align="center" />
                  <vxe-column field="quantity" title="SL" width="50" align="right" />
                  <vxe-column field="reasonCategory" title="Lý do" width="90" />
                  <vxe-column title="Xóa" width="50" align="center">
                    <template #default="{ rowIndex }">
                      <el-button type="danger" link @click="removeFromStaging(rowIndex)"><el-icon><Delete /></el-icon></el-button>
                    </template>
                  </vxe-column>
                </vxe-table>
              </div>

              <!-- Submit All Button -->
              <el-button
                type="danger"
                size="large"
                style="width:100%;font-weight:700;font-size:16px;height:52px;margin-top:16px;"
                :disabled="stagingList.length === 0"
                :loading="submitting"
                @click="confirmScrapAll"
              >
                <el-icon style="margin-right:6px;"><WarnTriangleFilled /></el-icon>
                XÁC NHẬN BÁO PHẾ TẤT CẢ ({{ stagingList.length }} mục)
              </el-button>

            </el-form>
          </div>
        </div>
      </el-col>

      <!-- ── RIGHT: Scrap History ── -->
      <el-col :xs="24" :sm="10" style="min-width:280px;">
        <div class="card-scrap" style="padding:16px;height:calc(100vh - 200px);display:flex;flex-direction:column;">
          <div style="font-weight:700;color:#303133;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">
            <span>📊 Lịch sử báo phế ({{ scrapHistory.length }})</span>
            <div style="display:flex;gap:8px;">
              <el-input v-model="historySearch" placeholder="Mã khuôn..." size="small" clearable @change="fetchScrapHistory" style="width:130px;">
                <template #prefix><el-icon><Search /></el-icon></template>
              </el-input>
              <el-button size="small" type="danger" plain @click="fetchScrapHistory" :loading="loadingHistory">
                <el-icon><Refresh /></el-icon>
              </el-button>
            </div>
          </div>

          <div style="flex:1;overflow:hidden;border:1px solid #FFCDD2;border-radius:6px;">
            <vxe-table :data="scrapHistory" border stripe highlight-hover-row size="small" height="100%"
              :loading="loadingHistory"
              :header-cell-style="() => ({ background: '#FFF5F5', color: '#F56C6C', fontWeight: '700', fontSize: '12px' })">
              <vxe-column type="seq" width="40" />
              <vxe-column field="ToolCode" title="Mã khuôn" min-width="110">
                <template #default="{ row }">
                  <div style="font-weight:600;color:#F56C6C;">{{ row.ToolCode }}</div>
                </template>
              </vxe-column>
              <vxe-column field="Size" title="Size" width="55" align="center" />
              <vxe-column field="Qty" title="SL" width="50" align="right">
                <template #default="{ row }">
                  <el-tag size="small" type="danger" effect="dark">-{{ row.Qty }}</el-tag>
                </template>
              </vxe-column>
              <vxe-column title="Lý do" min-width="100">
                <template #default="{ row }">
                  <div style="font-size:11px;color:#606266;white-space:normal;line-height:1.2;" v-if="row.Remark">
                    <span style="font-weight:600;color:#F56C6C;">{{ parseRemark(row.Remark).category }}</span><br>
                    {{ parseRemark(row.Remark).desc }}
                  </div>
                </template>
              </vxe-column>
              <vxe-column field="TransTime" title="Ngày" width="90" align="center">
                <template #default="{ row }">
                  <span style="font-size:11px;color:#909399;">{{ formatDateOnly(row.TransTime) }}</span>
                </template>
              </vxe-column>
            </vxe-table>
          </div>
        </div>
      </el-col>
    </el-row>

  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Tools, Search, Location, Goods, Delete, User, Plus, Refresh, Loading,
  WarnTriangleFilled, Bottom, Aim
} from '@element-plus/icons-vue'
import type { UploadUserFile } from 'element-plus'
import { useMasterStore, useSessionStore } from '../stores/master'
import { getSizes, getHistory, postOutbound } from '../api/toolApi'
import type { SizeItem } from '../api/toolApi'

// ── Stores ──
const masterStore  = useMasterStore()
const sessionStore = useSessionStore()

// ── Reason Options ──
const REASON_OPTIONS = [
  { value: 'PHYSICAL',     label: 'Hư hỏng vật lý / Gãy vỡ (Physical Damage)',           tagType: 'danger'  as const, guide: 'Khuôn gãy vỡ do tác động ngoại lực. Bắt buộc có hình ảnh.' },
  { value: 'WEAR',         label: 'Hao mòn tự nhiên (Natural Wear & Tear)',                tagType: 'warning' as const, guide: 'Khuôn đã hết vòng đời sử dụng, mòn theo thời gian.' },
  { value: 'DISCONTINUED', label: 'Dừng sản xuất / Bỏ mẫu (Discontinued Model)',          tagType: 'info'    as const, guide: 'Mẫu sản phẩm không còn sản xuất, khuôn không dùng nữa.' },
  { value: 'TECHNICAL',    label: 'Lỗi kỹ thuật / Sai thông số (Technical Error)',         tagType: 'danger'  as const, guide: 'Khuôn bị lỗi thông số, không đạt tiêu chuẩn. Bắt buộc mô tả.' },
]

// ── Form ──
const form = reactive({
  toolType:       '',
  toolCode:       '',
  partName:       '',
  locationCode:   '',
  size:           '',
  quantity:       1,
  reasonCategory: '',
  description:    '',
  reporter:       sessionStore.operator,
  scrapDate:      new Date(),
  evidenceImages: [] as UploadUserFile[],
})

// ── Size grid ──
const sizeGrid    = ref<SizeItem[]>([])
const loadingSizes = ref(false)

// ── Computed: current stock for selected size ──
const currentStock = computed(() => {
  if (!form.size) return sizeGrid.value.reduce((s, r) => s + r.CurrentQty, 0) || 0
  return sizeGrid.value.find(s => s.Size === form.size)?.CurrentQty ?? 0
})

const maxQuantity = computed(() => currentStock.value || 1)

// Reason-based validation flags
const needsDescription = computed(() =>
  ['TECHNICAL'].includes(form.reasonCategory)
)
const needsEvidence = computed(() =>
  form.reasonCategory === 'PHYSICAL'
)

// ── isValid ──
const isValid = computed(() =>
  !!form.toolCode &&
  !!form.locationCode &&
  !!form.size &&
  form.quantity > 0 &&
  form.quantity <= maxQuantity.value &&
  !!form.reasonCategory &&
  form.reporter.trim() !== '' &&
  (!needsDescription.value || form.description.trim() !== '') &&
  (!needsEvidence.value   || form.evidenceImages.length > 0)
)

// ── Filtered tools by type ──
const filteredTools = computed(() =>
  form.toolType ? masterStore.toolsByType(form.toolType) : masterStore.tools
)

// ── State ──
const submitting    = ref(false)
const loadingHistory = ref(false)
const scrapHistory  = ref<any[]>([])
const formRef       = ref()
const scrapFormRef  = ref()

const barcodeValue = ref('')
const stagingList = ref<any[]>([])

function handleBarcodeScan() {
  if (!barcodeValue.value.trim()) return
  const parts = barcodeValue.value.trim().split('*')
  if (parts.length >= 2) {
    form.toolCode = parts[0] ?? ''
    form.size = parts[1] ?? ''
    if (parts[2]) form.quantity = parseInt(parts[2]) || 1
  } else {
    form.toolCode = barcodeValue.value.trim()
  }
  barcodeValue.value = ''
  ElMessage.success('Đã quét mã vạch')
}

function addToStaging() {
  if (!isValid.value) return
  stagingList.value.push({
    id: Date.now(),
    toolCode: form.toolCode,
    size: form.size,
    locationCode: form.locationCode,
    quantity: form.quantity,
    reasonCategory: form.reasonCategory,
    description: form.description,
    reporter: form.reporter,
    evidenceImages: [...form.evidenceImages]
  })
  ElMessage.success('Đã thêm vào danh sách chờ')
  // Reset fields
  form.size = ''
  form.quantity = 1
  form.description = ''
  form.evidenceImages = []
}

function removeFromStaging(index: number) {
  stagingList.value.splice(index, 1)
}

// ── Event handlers ──
function onTypeChange() {
  form.toolCode = ''; form.partName = ''; form.size = ''; sizeGrid.value = []
}

// onToolChange / onLocationChange: chỉ cập nhật partName và reset size,
// việc gọi loadSizes sẽ do watch bên dưới đảm nhiệm.
function onToolChange(code: string) {
  const tool = masterStore.tools.find(t => t.ToolCode === code)
  form.partName = tool?.PartName || ''
  form.size = ''
  sizeGrid.value = []
}

function onLocationChange() {
  form.size = ''
}

async function loadSizes() {
  if (!form.toolCode) { sizeGrid.value = []; return }
  loadingSizes.value = true
  try {
    sizeGrid.value = (await getSizes(form.toolCode, form.locationCode || undefined)).data.data
  } catch {
    sizeGrid.value = []
  } finally {
    loadingSizes.value = false
  }
}

// ── CORE FIX: watch cả toolCode và locationCode ──
// Không phụ thuộc vào @change — hoạt động với cả select tay và programmatic.
watch(
  [() => form.toolCode, () => form.locationCode],
  async ([newCode, newLoc], [oldCode]) => {
    if (newCode !== oldCode) { sizeGrid.value = []; form.size = '' }
    if (newCode) await loadSizes()
  }
)

function onSizeChange(size: string) {
  const stock = sizeGrid.value.find(s => s.Size === size)
  form.quantity = Math.min(form.quantity, stock?.CurrentQty ?? 1)
  if (form.quantity < 1) form.quantity = 1
}

function clampQty(val: number | undefined) {
  if (!val || val < 1) form.quantity = 1
  if (val && val > maxQuantity.value) form.quantity = maxQuantity.value
}

// ── Submit Batch ──
async function confirmScrapAll() {
  if (stagingList.value.length === 0) return

  const totalQty = stagingList.value.reduce((s, i) => s + i.quantity, 0)

  // First confirm
  try {
    await ElMessageBox.confirm(
      `Bạn có chắc chắn muốn báo phế <strong style="color:#F56C6C;">tổng cộng ${totalQty} khuôn</strong> trong ${stagingList.value.length} mục?`,
      '⚠️ Xác nhận Báo Phế Hàng Loạt Lần 1',
      {
        type: 'warning',
        dangerouslyUseHTMLString: true,
        confirmButtonText: 'Tiếp tục',
        cancelButtonText: 'Hủy',
        confirmButtonClass: 'el-button--danger',
      }
    )
  } catch { return }

  // Second confirm (irreversible warning)
  try {
    await ElMessageBox.confirm(
      `⛔ CẢNH BÁO: Hành động này là <strong style="color:#F56C6C;">VĨNH VIỄN và KHÔNG THỂ HOÀN TÁC!</strong><br><br>` +
      `<strong>${totalQty} khuôn</strong> sẽ bị xóa khỏi tồn kho ngay lập tức.<br>` +
      `Bạn có thực sự chắc chắn không?`,
      '⛔ Xác nhận Báo Phế Lần 2 (Không thể hoàn tác)',
      {
        type: 'error',
        dangerouslyUseHTMLString: true,
        confirmButtonText: '✅ Xác nhận Báo Phế Tất Cả',
        cancelButtonText: 'Hủy bỏ',
        confirmButtonClass: 'el-button--danger',
      }
    )
  } catch { return }

  // Call API
  submitting.value = true
  try {
    const payload = stagingList.value.map(item => ({
      toolCode:     item.toolCode,
      size:         item.size,
      locationCode: item.locationCode,
      qty:          item.quantity,
      remark:       `[SCRAP] Category:${item.reasonCategory} | Desc:${item.description} | Reporter:${item.reporter} | Images:${item.evidenceImages.length}`
    }))

    await postOutbound(sessionStore.operator, payload)

    ElMessage({ type: 'success', message: `✅ Báo phế thành công ${totalQty} khuôn`, duration: 4000 })

    // Reset list
    stagingList.value = []
    await loadSizes()
    await fetchScrapHistory()
  } catch {
    // error handled by axios interceptor
  } finally {
    submitting.value = false
  }
}

// ── History ──
const historySearch = ref('')

async function fetchScrapHistory() {
  loadingHistory.value = true
  try {
    // Fetch a larger page to ensure we capture all SCRAP entries after client-side filter
    const res = await getHistory({
      transType: 'OUT',
      toolCode:  historySearch.value.trim() || undefined,
      pageSize:  100,
      pageNum:   1,
    })
    const allOut = (res.data.data as any[])
    // Keep only entries whose Remark contains [SCRAP] tag
    scrapHistory.value = allOut.filter((r: any) =>
      typeof r.Remark === 'string' && r.Remark.includes('[SCRAP]')
    )
    if (scrapHistory.value.length === 0 && allOut.length > 0) {
      ElMessage.info('Không tìm thấy bản ghi báo phế nào.')
    }
  } catch {
    scrapHistory.value = []
  } finally {
    loadingHistory.value = false
  }
}

/** Parse [SCRAP] remark string into structured fields */
function parseRemark(remark: string) {
  const get = (key: string) => {
    const match = remark.match(new RegExp(`${key}:([^|]+)`))
    return match ? (match[1]?.trim() ?? '') : ''
  }
  return {
    category: get('Category'),
    reporter: get('Reporter'),
    desc:     get('Desc'),
  }
}

function formatTime(ts: string): string {
  if (!ts) return '-'
  return new Date(ts).toLocaleString('vi-VN', { hour12: false })
}

function formatDateOnly(ts: string): string {
  if (!ts) return '-'
  return new Date(ts).toLocaleDateString('vi-VN')
}

// ── Watch quantity bounds ──
watch(() => form.size, () => { if (form.quantity > maxQuantity.value) form.quantity = maxQuantity.value })

// ── Lifecycle ──
onMounted(async () => {
  await masterStore.fetchMaster()
  await fetchScrapHistory()
})
</script>

<style scoped>
.card-scrap {
  border-radius: 8px;
  border: 1px solid #FFCDD2;
  border-top: 4px solid #F56C6C;
  background: #FFFAFA;
  box-shadow: 0 1px 4px rgba(245, 108, 108, 0.10);
  transition: all 0.25s ease;
}
</style>
