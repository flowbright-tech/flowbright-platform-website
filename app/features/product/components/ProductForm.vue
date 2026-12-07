<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <UCard class="glass-panel" :ui="{ body: { padding: 'p-6 sm:p-8' } }">
      <form @submit.prevent="submitForm" class="space-y-6">

        <!-- Section 1: Basic Information -->
        <div class="space-y-4">
          <h3 class="text-sm font-bold text-highlighted pb-2 border-b border-muted">
            {{ $t('products.sec_general') || 'Basic Information' }}
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormField :error="errors.name_en || undefined">
              <template #label>
                <span>{{ $t('products.name_en') || 'Product Name (English)' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model="form.name_en"
                placeholder="e.g. Reagent Kit A"
                size="md"
                class="w-full"
              />
            </UFormField>

            <UFormField :error="errors.name_th || undefined">
              <template #label>
                <span>{{ $t('products.name_th') || 'Product Name (Thai)' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model="form.name_th"
                placeholder="เช่น ชุดทดสอบสารเคมี เอ"
                size="md"
                class="w-full"
              />
            </UFormField>

            <UFormField :error="errors.sku || undefined">
              <template #label>
                <span>{{ $t('products.sku') || 'SKU Identifier' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model="form.sku"
                placeholder="e.g. FB-REA-001"
                size="md"
                class="w-full"
              />
            </UFormField>

            <UFormField :label="$t('products.barcode') || 'Barcode'">
              <UInput
                v-model="form.barcode"
                placeholder="e.g. 8851234567890"
                size="md"
                class="w-full"
              />
            </UFormField>

            <!-- Category Dropdown (Replaces Product Type) -->
            <UFormField :label="dl('category', $t('products.category') || 'Category')">
              <USelectMenu
                v-model="selectedCategoryId"
                :items="categoryOptions"
                value-key="value"
                label-key="label"
                searchable
                size="md"
                class="w-full"
                :placeholder="dl('select_category', $t('products.select_category') || 'Select Category')"
              />
            </UFormField>

            <!-- Subcategory Dropdown (Calls API with parent_id=x) -->
            <UFormField :label="dl('subcategory', $t('products.subcategory') || 'Subcategory')">
              <USelectMenu
                v-model="form.subcategory_id"
                :items="subcategoryOptions"
                value-key="value"
                label-key="label"
                searchable
                size="md"
                class="w-full"
                :placeholder="dl('select_subcategory', $t('products.select_subcategory') || 'Select Subcategory')"
                :disabled="!selectedCategoryId || selectedCategoryId === 'root'"
                :loading="isLoadingSubcategories"
              />
            </UFormField>

            <UFormField :error="errors.unit || undefined">
              <template #label>
                <span>{{ $t('products.unit') || 'Inventory Unit' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model="form.unit"
                placeholder="e.g. vials, pcs, boxes"
                size="md"
                class="w-full"
              />
            </UFormField>

            <div class="flex items-center gap-3 pt-2">
              <label class="text-sm font-semibold text-toned">
                {{ $t('products.is_active') || 'Active Status' }}
              </label>
              <USwitch v-model="form.is_active" color="primary" />
            </div>
          </div>
        </div>

        <!-- Section 2: Product / Test Image -->
        <div class="space-y-4 pt-4 border-t border-muted">
          <h3 class="text-sm font-bold text-highlighted">
            {{ dl('sec_image', $t('products.sec_image') || 'Product Image') }}
          </h3>

          <div class="flex items-center justify-center border-2 border-dashed border-muted rounded-xl p-6 hover:bg-muted transition-colors cursor-pointer relative">
            <input
              type="file"
              accept="image/*"
              class="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              @change="handleImageUpload"
            />
            <div class="text-center space-y-2 pointer-events-none">
              <UIcon name="i-lucide-upload" class="w-8 h-8 text-dimmed mx-auto" />
              <div class="text-xs font-semibold text-muted">
                {{ dl('upload_image_hint', $t('products.upload_image_hint') || 'Drag and drop or click to upload image...') }}
              </div>
            </div>
          </div>

          <!-- Image Preview -->
          <div v-if="form.image_url" class="space-y-2 pt-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-toned flex items-center gap-1.5">
                <UIcon name="i-lucide-image" class="w-4 h-4 text-primary" />
                {{ dl('uploaded_preview', $t('products.uploaded_preview') || 'Image Preview') }}
              </span>
              <UButton color="error" variant="ghost" icon="i-lucide-trash-2" size="xs" @click="form.image_url = ''">
                {{ dl('remove_image', $t('products.remove_image') || 'Remove') }}
              </UButton>
            </div>
            <div class="w-40 h-40 rounded-xl overflow-hidden border border-muted shadow-sm bg-muted">
              <img :src="form.image_url" class="w-full h-full object-cover" />
            </div>
          </div>
        </div>

        <!-- Section 3: Description & Remarks -->
        <div class="space-y-4 pt-4 border-t border-muted">
          <h3 class="text-sm font-bold text-highlighted pb-2 border-b border-muted">
            {{ $t('products.description') || 'General Description' }}
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormField :label="$t('products.description') || 'General Description'">
              <UTextarea v-model="form.description" :rows="3" autoresize :maxrows="6" placeholder="Product description details..." class="w-full" />
            </UFormField>
            <UFormField :label="$t('products.remark') || 'General Remark'">
              <UTextarea v-model="form.remark" :rows="3" autoresize :maxrows="6" placeholder="Additional remarks..." class="w-full" />
            </UFormField>
          </div>
        </div>

        <!-- Section 4: Pricing & Financials / Inventory -->
        <div class="space-y-4 pt-4 border-t border-muted">
          <h3 class="text-sm font-bold text-highlighted pb-2 border-b border-muted">
            {{ hideStockFields ? ($t('products.sec_financial_pricing_lab') || 'Pricing & Financials') : ($t('products.sec_financial_pricing') || 'Pricing & Inventory') }}
          </h3>

          <div
            v-if="isServiceCategory && !isLab"
            class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 text-xs font-medium text-indigo-800 dark:text-indigo-300"
          >
            <UIcon name="i-heroicons-information-circle" class="w-4 h-4 shrink-0 text-indigo-500" />
            <span>{{ $t('products.service_category_stock_notice') || 'Stock and inventory fields are not required because the selected category is marked as a Service.' }}</span>
          </div>

          <!-- KPI Summary Cards -->
          <div class="grid grid-cols-1 gap-4" :class="{ 'sm:grid-cols-2': !hideStockFields }">
            <div class="p-4 rounded-xl border border-muted bg-muted flex items-center justify-between">
              <div class="space-y-0.5">
                <span class="text-[10px] text-dimmed font-bold uppercase tracking-wider">{{ $t('products.profit_margin') || 'Gross Profit Margin' }}</span>
                <h5 class="text-xl font-black" :class="grossMargin >= 30 ? 'text-success' : grossMargin > 0 ? 'text-warning' : 'text-dimmed'">
                  {{ grossMargin > 0 ? `${grossMargin.toFixed(1)}%` : '-' }}
                </h5>
              </div>
              <div class="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center">
                <UIcon name="i-lucide-trending-up" class="w-5 h-5" />
              </div>
            </div>

            <div v-if="!hideStockFields" class="p-4 rounded-xl border border-muted bg-muted flex items-center justify-between">
              <div class="space-y-0.5">
                <span class="text-[10px] text-dimmed font-bold uppercase tracking-wider">{{ $t('products.available_stock') || 'Available Inventory' }}</span>
                <h5 class="text-xl font-black text-info">
                  {{ availableStock }} <span class="text-xs text-dimmed font-medium">{{ form.unit || 'pcs' }}</span>
                </h5>
              </div>
              <div class="w-10 h-10 rounded-xl bg-info/10 text-info flex items-center justify-center">
                <UIcon name="i-lucide-package-check" class="w-5 h-5" />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormField :error="errors.cost || undefined">
              <template #label>
                <span>{{ $t('products.cost') || 'Unit Cost (THB)' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model.number="form.cost"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                size="md"
                class="w-full"
              />
            </UFormField>

            <UFormField :error="errors.selling_price || undefined">
              <template #label>
                <span>{{ $t('products.selling_price') || 'Selling Price (THB)' }}</span>
                <span class="text-error font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model.number="form.selling_price"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                size="md"
                class="w-full"
              />
            </UFormField>

            <template v-if="!hideStockFields">
              <UFormField :error="errors.stock || undefined" :label="$t('products.stock') || 'Total Stock'">
                <UInput
                  v-model.number="form.stock"
                  type="number"
                  min="0"
                  placeholder="0"
                  size="md"
                  class="w-full"
                />
              </UFormField>

              <UFormField :error="errors.reserve_stock || undefined" :label="$t('products.reserve_stock') || 'Reserve Stock'">
                <UInput
                  v-model.number="form.reserve_stock"
                  type="number"
                  min="0"
                  placeholder="0"
                  size="md"
                  class="w-full"
                />
              </UFormField>
            </template>
          </div>

          <div v-if="!hideStockFields" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UFormField :label="$t('products.storage_condition') || 'Storage Condition'">
              <UInput v-model="form.storage_condition" placeholder="e.g. 2-8°C, -20°C, Room Temp" size="md" class="w-full" />
            </UFormField>

            <UFormField :label="$t('products.leadtime') || 'Lead Time'">
              <UInput v-model="form.leadtime" placeholder="e.g. 3 days, 2 weeks" size="md" class="w-full" />
            </UFormField>
          </div>
        </div>

        <!-- Section 5: Specifications / Lab Details (Hidden for logistic, pos, linebot and non-lab) -->
        <div v-if="!isSimplifiedCompany && isLab" class="space-y-4 pt-4 border-t border-muted">
          <h3 class="text-sm font-bold text-highlighted pb-2 border-b border-muted">
            {{ $t('products.sec_specs') || 'Specifications / Lab Details' }}
          </h3>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <UFormField :label="$t('products.lab_flag') || 'Lab Flag'">
              <USelectMenu
                v-model="form.lab_flag"
                :items="labFlagOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full"
              />
            </UFormField>

            <UFormField :label="$t('products.sample_type_volum') || 'Sample Type / Volume'">
              <UInput v-model="form.sample_type_volum" placeholder="e.g. Serum 500uL" size="md" class="w-full" />
            </UFormField>

            <UFormField :label="$t('products.reference_range_unit') || 'Reference Range Unit'">
              <UInput v-model="form.reference_range_unit" placeholder="e.g. mg/dL, mmol/L" size="md" class="w-full" />
            </UFormField>

            <UFormField :label="$t('products.method') || 'Analytical Method'">
              <UInput v-model="form.method" placeholder="e.g. ELISA, PCR, CLIA" size="md" class="w-full" />
            </UFormField>
          </div>

          <UFormField :label="$t('products.principle') || 'Analytical Principle'">
            <UTextarea v-model="form.principle" :rows="3" autoresize :maxrows="6" placeholder="Describe the chemical or biological principle..." class="w-full" />
          </UFormField>

          <UFormField :label="$t('products.clinical_use') || 'Clinical Use & Application'">
            <UTextarea v-model="form.clinical_use" :rows="3" autoresize :maxrows="6" placeholder="Document the medical or diagnostics clinical use..." class="w-full" />
          </UFormField>

          <UFormField :label="$t('products.collection_remark') || 'Collection Remark'">
            <UTextarea v-model="form.collection_remark" :rows="3" autoresize :maxrows="6" placeholder="Instructions for collecting samples..." class="w-full" />
          </UFormField>
        </div>

        <!-- Action buttons -->
        <div class="flex items-center justify-end gap-3 pt-6 border-t border-muted">
          <UButton type="button" color="neutral" variant="ghost" icon="i-heroicons-x-mark" @click="$emit('cancel')">
            {{ $t('common.cancel') }}
          </UButton>
          <UButton type="submit" color="primary" class="px-6 font-semibold" icon="i-heroicons-check" :loading="isLoading || isUploadingImage">
            {{ $t('common.save') }}
          </UButton>
        </div>

      </form>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch, computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Product, ProductFormData } from '../types'
import type { Category } from '../../category/types'
import { useImageUpload } from '../../../composables/useImageUpload'
import { useAppToast } from '../../../composables/useAppToast'
import { useDomainLabels } from '../../../composables/useDomainLabels'
import { useAuthEngine } from '../../../features/auth/composables/useAuthEngine'
import { useCategoryEngine } from '../../category/composables/useCategoryEngine'
import { isCategoryServiceFlagged } from '../composables/useProductEngine'

const { t, locale } = useI18n()
const { dl, isLab } = useDomainLabels()
const { isLogistic, isSimplifiedCompany } = useAuthEngine()
const { uploadImage } = useImageUpload()
const { showError } = useAppToast()
const { fetchSubcategoriesByParent, fetchCategoryById } = useCategoryEngine()

const isUploadingImage = ref(false)
const selectedCategoryId = ref('root')
const subcategoryList = ref<Category[]>([])
const isLoadingSubcategories = ref(false)
const isInitializing = ref(false)

const props = defineProps<{
  categoryToEdit?: Product | null
  productToEdit?: Product | null
  isLoading?: boolean
  categories?: Category[]
}>()

const emit = defineEmits<{
  (e: 'save', data: ProductFormData): void
  (e: 'cancel'): void
}>()

const form = reactive({
  name_en: '',
  name_th: '',
  sku: '',
  barcode: '',
  product_type: isSimplifiedCompany.value ? 'standard' : (isLab.value ? 'test' : 'standard'),
  subcategory_id: 'root',
  selling_price: 0,
  cost: 0,
  stock: 0,
  reserve_stock: 0,
  unit: 'pcs',
  description: '',
  image_url: '',
  is_active: true,
  remark: '',
  leadtime: '',
  sample_type_volum: '',
  storage_condition: '',
  collection_remark: '',
  principle: '',
  method: '',
  clinical_use: '',
  reference_range_unit: '',
  lab_flag: 'labout'
})

const errors = reactive({
  name_en: '',
  name_th: '',
  sku: '',
  unit: '',
  selling_price: '',
  cost: '',
  stock: '',
  reserve_stock: ''
})

// Real-time KPI calculations
const grossMargin = computed(() => {
  if (!form.selling_price || form.selling_price <= 0) return 0
  const margin = ((form.selling_price - form.cost) / form.selling_price) * 100
  return isNaN(margin) ? 0 : margin
})

const availableStock = computed(() => {
  return Math.max(0, form.stock - form.reserve_stock)
})

const labFlagOptions = [
  { label: 'Lab Out', value: 'labout' },
  { label: 'Lab In', value: 'labin' }
]

const extractVal = (val: any): string => {
  if (!val) return ''
  if (typeof val === 'object' && 'value' in val) return String(val.value)
  return String(val)
}

const isServiceCategory = computed(() =>
  isCategoryServiceFlagged(
    extractVal(selectedCategoryId.value),
    extractVal(form.subcategory_id),
    props.categories || [],
    subcategoryList.value
  )
)

const hideStockFields = computed(() => isLab.value || isServiceCategory.value)

watch(isServiceCategory, (isService) => {
  if (isService) {
    errors.stock = ''
    errors.reserve_stock = ''
  }
})

const categoryOptions = computed(() => {
  const list = props.categories || []
  return [
    { label: dl('no_category', t('products.no_category') || 'None (Uncategorized)'), value: 'root' },
    ...list.map(c => ({
      label: locale.value === 'th' ? (c.name_th || c.name_en) : (c.name_en || c.name_th),
      value: c.id
    }))
  ]
})

const subcategoryOptions = computed(() => {
  return [
    { label: dl('no_subcategory', t('products.no_subcategory') || 'None (No Subcategory)'), value: 'root' },
    ...subcategoryList.value.map(c => ({
      label: locale.value === 'th' ? (c.name_th || c.name_en) : (c.name_en || c.name_th),
      value: c.id
    }))
  ]
})

const fetchSubcategories = async (parentId: string) => {
  if (!parentId || parentId === 'root') {
    subcategoryList.value = []
    return
  }
  isLoadingSubcategories.value = true
  try {
    const list = await fetchSubcategoriesByParent(parentId)
    subcategoryList.value = list || []
  } catch (err) {
    console.error('Error fetching subcategories by parent_id:', parentId, err)
    subcategoryList.value = []
  } finally {
    isLoadingSubcategories.value = false
  }
}

watch(selectedCategoryId, async (newVal, oldVal) => {
  if (isInitializing.value) return
  const catId = extractVal(newVal)
  if (oldVal !== undefined && catId !== extractVal(oldVal)) {
    form.subcategory_id = 'root'
  }
  if (!catId || catId === 'root') {
    subcategoryList.value = []
    return
  }
  await fetchSubcategories(catId)
})

watch(() => props.productToEdit || props.categoryToEdit, async (newVal) => {
  if (newVal) {
    isInitializing.value = true
    try {
      form.name_en = newVal.name_en || ''
      form.name_th = newVal.name_th || ''
      form.sku = newVal.sku || ''
      form.barcode = newVal.barcode || ''
      form.product_type = newVal.product_type || (isSimplifiedCompany.value ? 'standard' : (isLab.value ? 'test' : 'standard'))
      form.selling_price = Number(newVal.selling_price ?? 0)
      form.cost = Number(newVal.cost ?? 0)
      form.stock = Number(newVal.stock ?? 0)
      form.reserve_stock = Number(newVal.reserve_stock ?? 0)
      form.unit = newVal.unit || 'pcs'
      form.description = newVal.description || ''
      form.image_url = newVal.image_url || ''
      form.is_active = newVal.is_active ?? true
      form.remark = newVal.remark || ''
      form.leadtime = newVal.leadtime || ''
      form.sample_type_volum = newVal.sample_type_volum || ''
      form.storage_condition = newVal.storage_condition || ''
      form.collection_remark = newVal.collection_remark || ''
      form.principle = newVal.principle || ''
      form.method = newVal.method || ''
      form.clinical_use = newVal.clinical_use || ''
      form.reference_range_unit = newVal.reference_range_unit || ''
      form.lab_flag = newVal.lab_flag || 'labout'

      const rawCatId = (newVal as any).category_id
      const rawSubcatId = newVal.subcategory_id

      if (rawCatId && rawCatId !== 'root') {
        selectedCategoryId.value = rawCatId
        await fetchSubcategories(rawCatId)
        form.subcategory_id = (rawSubcatId && rawSubcatId !== 'root') ? rawSubcatId : 'root'
      } else if (rawSubcatId && rawSubcatId !== 'root') {
        const isRoot = props.categories?.some(c => c.id === rawSubcatId)
        if (isRoot) {
          selectedCategoryId.value = rawSubcatId
          await fetchSubcategories(rawSubcatId)
          form.subcategory_id = 'root'
        } else {
          const catInfo = await fetchCategoryById(rawSubcatId)
          if (catInfo?.parent_id) {
            selectedCategoryId.value = catInfo.parent_id
            await fetchSubcategories(catInfo.parent_id)
            form.subcategory_id = rawSubcatId
          } else {
            selectedCategoryId.value = rawSubcatId
            await fetchSubcategories(rawSubcatId)
            form.subcategory_id = 'root'
          }
        }
      } else {
        selectedCategoryId.value = 'root'
        form.subcategory_id = 'root'
        subcategoryList.value = []
      }
    } finally {
      isInitializing.value = false
    }
  }
}, { immediate: true })

const handleImageUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    if (e.target?.result) {
      form.image_url = e.target.result as string
    }
  }
  reader.readAsDataURL(file)
}

const submitForm = async () => {
  let isValid = true

  // Reset errors
  Object.keys(errors).forEach(k => {
    (errors as any)[k] = ''
  })

  if (!form.name_en.trim()) {
    errors.name_en = dl('err_name_en', 'English name is required')
    isValid = false
  }

  if (!form.name_th.trim()) {
    errors.name_th = dl('err_name_th', 'Thai name is required')
    isValid = false
  }

  if (!form.sku.trim()) {
    errors.sku = dl('err_sku', 'SKU identifier is required')
    isValid = false
  }

  if (!form.product_type) {
    form.product_type = isSimplifiedCompany.value ? 'standard' : (isLab.value ? 'test' : 'standard')
  }

  if (!form.unit.trim()) {
    errors.unit = dl('err_unit', 'Unit is required')
    isValid = false
  }

  if (form.cost === undefined || form.cost === null || isNaN(form.cost) || (form.cost as any) === '') {
    form.cost = 0
  } else if (form.cost < 0) {
    errors.cost = dl('err_cost', 'Cost must be a non-negative number')
    isValid = false
  }

  if (form.selling_price === undefined || form.selling_price === null || isNaN(form.selling_price) || (form.selling_price as any) === '') {
    form.selling_price = 0
  } else if (form.selling_price < 0) {
    errors.selling_price = dl('err_price', 'Selling price must be a non-negative number')
    isValid = false
  }

  if (hideStockFields.value) {
    form.stock = 0
    form.reserve_stock = 0
  } else {
    if (form.stock === undefined || form.stock === null || isNaN(form.stock) || (form.stock as any) === '') {
      form.stock = 0
    } else if (form.stock < 0) {
      errors.stock = dl('err_stock', 'Stock count must be a non-negative number')
      isValid = false
    }

    if (form.reserve_stock === undefined || form.reserve_stock === null || isNaN(form.reserve_stock) || (form.reserve_stock as any) === '') {
      form.reserve_stock = 0
    } else if (form.reserve_stock < 0) {
      errors.reserve_stock = dl('err_reserve', 'Reserve stock must be a non-negative number')
      isValid = false
    }
  }

  if (!isValid) {
    showError(dl('err_validation', 'Please fill in all required fields marked with *'))
    return
  }

  let uploadedImageUrl = form.image_url

  if (form.image_url && form.image_url.startsWith('data:image/')) {
    isUploadingImage.value = true
    try {
      const url = await uploadImage(form.image_url, 'products')
      if (url) {
        uploadedImageUrl = url
      }
    } catch (err: any) {
      showError(`Failed to upload product image: ${err.message || err}`)
      isUploadingImage.value = false
      return
    } finally {
      isUploadingImage.value = false
    }
  }

  const selectedType = extractVal(form.product_type) || (isSimplifiedCompany.value ? 'standard' : (isLab.value ? 'test' : 'standard'))
  const selectedCat = extractVal(selectedCategoryId.value)
  const selectedSubcat = extractVal(form.subcategory_id)
  const selectedLabFlag = isSimplifiedCompany.value ? null : (extractVal(form.lab_flag) || 'labout')

  const finalCategoryId = (selectedCat && selectedCat !== 'root') ? selectedCat : null
  const finalSubcategoryId = (selectedSubcat && selectedSubcat !== 'root') ? selectedSubcat : null

  const payload: ProductFormData = {
    name_en: form.name_en,
    name_th: form.name_th,
    sku: form.sku,
    barcode: form.barcode || '',
    product_type: selectedType,
    category_id: finalCategoryId,
    subcategory_id: finalSubcategoryId,
    selling_price: Number(form.selling_price || 0),
    cost: Number(form.cost || 0),
    stock: hideStockFields.value ? 0 : Number(form.stock || 0),
    reserve_stock: hideStockFields.value ? 0 : Number(form.reserve_stock || 0),
    unit: form.unit,
    description: form.description || '',
    image_url: uploadedImageUrl || null,
    is_active: form.is_active,
    remark: form.remark || '',
    leadtime: hideStockFields.value ? '' : (form.leadtime || ''),
    sample_type_volum: isSimplifiedCompany.value ? '' : (form.sample_type_volum || ''),
    storage_condition: hideStockFields.value ? '' : (form.storage_condition || ''),
    collection_remark: isSimplifiedCompany.value ? '' : (form.collection_remark || ''),
    principle: isSimplifiedCompany.value ? '' : (form.principle || ''),
    method: isSimplifiedCompany.value ? '' : (form.method || ''),
    clinical_use: isSimplifiedCompany.value ? '' : (form.clinical_use || ''),
    reference_range_unit: isSimplifiedCompany.value ? '' : (form.reference_range_unit || ''),
    lab_flag: selectedLabFlag
  }

  emit('save', payload)
}
</script>
