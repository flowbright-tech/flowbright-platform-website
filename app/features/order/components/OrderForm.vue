<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <UCard class="glass-panel" :ui="{ body: { padding: 'p-6 sm:p-8' } }">
      <form @submit.prevent="submitForm" class="space-y-8">

        <!-- Section 1: Customer Selection & Details (Hidden for Logistic, POS, and LineBot company types) -->
        <div v-if="!isSimplifiedCompany" class="space-y-4">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <UIcon name="i-heroicons-user" class="w-5 h-5 text-indigo-500" />
              {{ $t('orders.sec_customer') || 'Customer Information' }}
            </div>
            <span v-if="isStore" class="text-xs font-medium text-slate-500 dark:text-slate-400 font-sans">
              ({{ $t('common.optional') || 'Optional' }})
            </span>
          </h3>

          <div class="space-y-4">
            <!-- Customer Dropdown Search -->
            <UFormField :error="errors.customer_name || undefined">
              <template #label>
                <span>{{ $t('orders.select_customer') || 'Select Customer from Database' }}</span>
                <span v-if="!isStore" class="text-red-500 font-bold ml-0.5">*</span>
                <span v-else class="text-xs font-normal text-slate-400 dark:text-slate-500 ml-1.5 font-sans">({{ $t('common.optional') || 'Optional' }})</span>
              </template>

              <USelectMenu
                v-model="selectedCustomer"
                v-model:search-term="customerSearchQuery"
                :items="customerOptions"
                :placeholder="$t('orders.select_customer') || 'Type to search customer by code or name...'"
                size="md"
                class="w-full"
                label-key="label"
                ignore-filter
                :loading="isSearchingCustomers"
              />
            </UFormField>

            <!-- Auto-populated Customer Fields -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <!-- Customer Name -->
              <UFormField :error="errors.customer_name || undefined">
                <template #label>
                  <span>{{ $t('orders.customer_name') || 'Customer Name' }}</span>
                  <span v-if="!isStore" class="text-red-500 font-bold ml-0.5">*</span>
                  <span v-else class="text-xs font-normal text-slate-400 dark:text-slate-500 ml-1.5 font-sans">({{ $t('common.optional') || 'Optional' }})</span>
                </template>
                <UInput
                  v-model="form.customer_name"
                  placeholder="e.g. John Doe"
                  size="md"
                  class="w-full"
                />
              </UFormField>

              <!-- Customer Email -->
              <UFormField :label="$t('orders.customer_email') || 'Customer Email'">
                <UInput
                  v-model="form.customer_email"
                  type="email"
                  placeholder="e.g. customer@example.com"
                  size="md"
                  class="w-full"
                />
              </UFormField>

              <!-- Customer Phone -->
              <UFormField :label="$t('orders.customer_phone') || 'Customer Phone'">
                <UInput
                  v-model="form.customer_phone"
                  placeholder="e.g. 0812345678"
                  size="md"
                  class="w-full"
                />
              </UFormField>
            </div>
          </div>
        </div>

        <!-- Section 2: Delivery & Payment Details -->
        <div class="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <UIcon name="i-heroicons-truck" class="w-5 h-5 text-emerald-500" />
            {{ $t('orders.sec_delivery') || 'Delivery & Payment Details' }}
          </h3>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <!-- Delivery Date (Default Today, Date Only) -->
            <UFormField :error="errors.delivery_date || undefined">
              <template #label>
                <span>{{ $t('orders.delivery_date') || 'Delivery Date' }}</span>
                <span class="text-red-500 font-bold ml-0.5">*</span>
              </template>
              <UInput
                v-model="form.delivery_date"
                type="date"
                size="md"
                class="w-full font-mono"
              />
            </UFormField>

            <!-- Payment Channel (Required, No Default) -->
            <UFormField :error="errors.payment_channel || undefined">
              <template #label>
                <span>{{ $t('orders.payment_channel') || 'Payment Channel' }}</span>
                <span class="text-red-500 font-bold ml-0.5">*</span>
              </template>
              <USelectMenu
                v-model="form.payment_channel"
                :items="paymentOptions"
                value-key="value"
                label-key="label"
                placeholder="Select payment channel..."
                size="md"
                class="w-full"
              />
            </UFormField>

            <!-- Credit Card Surcharge Auto Info Banner & Rate Control -->
            <div v-if="form.payment_channel === 'credit_card'" class="md:col-span-3 p-4 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <UIcon name="i-heroicons-credit-card" class="w-5 h-5" />
                </div>
                <div>
                  <div class="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex flex-wrap items-center gap-2">
                    <span>{{ $t('orders.credit_card_auto_charge_title') || 'Credit Card Surcharge Active' }}</span>
                    <span class="px-2 py-0.5 rounded-md bg-indigo-200/70 dark:bg-indigo-800/70 text-indigo-900 dark:text-indigo-100 text-[10px] font-mono font-bold">
                      {{ companyCreditCardRate }}% {{ $t('orders.from_company_profile') || 'from Company Profile' }}
                    </span>
                  </div>
                  <div class="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5">
                    {{ $t('orders.credit_card_auto_charge_hint') || 'Automatic rate applied from company profile settings.' }}
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <span class="text-xs font-bold text-indigo-900 dark:text-indigo-200">{{ $t('orders.charge_rate') || 'Rate' }}:</span>
                <div class="w-24">
                  <UInput
                    v-model.number="form.credit_card_charge_percent"
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    size="sm"
                    class="font-mono font-bold text-right"
                    @input="form.credit_card_percent_charge = form.credit_card_charge_percent; recalculateOrderTotal()"
                  />
                </div>
                <span class="text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">%</span>
              </div>
            </div>

            <!-- Order Status (Default Pending, or Completed for Logistic/POS) -->
            <UFormField :label="$t('orders.status') || 'Order Status'">
              <div class="relative">
                <USelectMenu
                  v-model="form.status"
                  :items="statusOptions"
                  value-key="value"
                  label-key="label"
                  :disabled="isLogisticOrPos"
                  size="md"
                  class="w-full"
                  :class="{ 'opacity-85 cursor-not-allowed bg-slate-50 dark:bg-slate-900/50 rounded-lg': isLogisticOrPos }"
                />
              </div>
              <p v-if="isLogisticOrPos" class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-1.5">
                <UIcon name="i-heroicons-lock-closed" class="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{{ $t('orders.status_locked_completed') || 'Status is automatically set to Completed for this business type.' }}</span>
              </p>
            </UFormField>
          </div>
        </div>

        <!-- Section 3: Package Items -->
        <div class="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UIcon name="i-heroicons-gift" class="w-5 h-5 text-indigo-500" />
              <span>{{ $t('orders.sec_items') || 'Order Package Items' }}</span>
              <span class="text-red-500 font-bold ml-0.5">*</span>
            </h3>

            <!-- Actions: Barcode Scanner Input + Package Search Dropdown -->
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <!-- Barcode Scanner Input with Enter listener & auto-focus readiness -->
              <div class="relative w-full sm:w-72">
                <UInput
                  ref="barcodeInputRef"
                  v-model="barcodeScanInput"
                  :placeholder="$t('orders.scan_barcode_placeholder') || 'Scan Barcode / SKU (Enter)...'"
                  icon="i-heroicons-qr-code"
                  size="sm"
                  class="w-full font-mono text-xs transition-all duration-200"
                  :class="{ 'ring-2 ring-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20': scanSuccessFlash }"
                  :disabled="isScanningBarcode"
                  @keydown.enter.prevent="handleBarcodeScan"
                >
                  <template #trailing>
                    <button
                      type="button"
                      class="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      :title="$t('orders.barcode_scanner_tooltip') || 'Press Enter to scan'"
                      @click="handleBarcodeScan"
                    >
                      ↵ Enter
                    </button>
                  </template>
                </UInput>
              </div>

              <!-- Package Search & Dropdown -->
              <div class="w-full sm:w-64">
                <USelectMenu
                  v-model="selectedPackage"
                  v-model:search-term="packageSearchQuery"
                  :items="packageOptions"
                  :placeholder="$t('orders.package_placeholder') || 'Type to search packages...'"
                  size="sm"
                  class="w-full"
                  label-key="label"
                  ignore-filter
                  :loading="isSearchingPackages"
                />
              </div>
            </div>
          </div>

          <!-- Empty Items State -->
          <div v-if="form.items.length === 0" class="p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
            <div class="flex justify-center items-center gap-2 text-slate-400">
              <UIcon name="i-heroicons-qr-code" class="w-8 h-8" />
              <UIcon name="i-heroicons-archive-box-x-mark" class="w-8 h-8" />
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 font-semibold max-w-md mx-auto">
              {{ $t('orders.no_items_placeholder') || 'No packages added yet. Scan a package barcode or use the search dropdown above to add items.' }}
            </p>
            <div>
              <UButton
                type="button"
                variant="outline"
                size="xs"
                icon="i-heroicons-qr-code"
                color="primary"
                @click="focusBarcodeInput"
              >
                {{ $t('orders.focus_scanner') || 'Focus Barcode Scanner' }}
              </UButton>
            </div>
          </div>

          <!-- Items Table -->
          <div v-else class="space-y-4">
            <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table class="min-w-full divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900/30">
                <thead>
                  <tr class="bg-slate-50 dark:bg-slate-900/50 text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                    <th class="px-4 py-3 text-left w-1/3">Package Name</th>
                    <th class="px-4 py-3 text-left w-24">Unit Price</th>
                    <th class="px-4 py-3 text-left w-20">Quantity</th>
                    <th class="px-4 py-3 text-left w-28">Subtotal</th>
                    <th class="px-4 py-3 text-left">Notes</th>
                    <th class="px-4 py-3 text-center w-[50px]"></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr v-for="(item, index) in form.items" :key="item.package_id">
                    <td class="px-4 py-3">
                      <div class="font-bold text-sm text-slate-900 dark:text-white">
                        {{ locale === 'th' ? (item.package_name_th || item.package_name_en) : (item.package_name_en || item.package_name_th) }}
                      </div>
                      <div v-if="item.package_barcode" class="flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        <UIcon name="i-heroicons-qr-code" class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{{ item.package_barcode }}</span>
                      </div>
                    </td>
                    <td class="px-4 py-3">
                      <UInput
                        v-model.number="item.unit_price"
                        type="number"
                        disabled
                        size="xs"
                        class="w-24 font-bold font-mono bg-slate-100 dark:bg-slate-800 cursor-not-allowed"
                      />
                    </td>
                    <td class="px-4 py-3">
                      <UInput
                        v-model.number="item.quantity"
                        type="number"
                        min="1"
                        size="xs"
                        class="w-20 font-bold font-mono"
                      />
                    </td>
                    <td class="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                      ฿{{ formatCurrency(item.subtotal) }}
                    </td>
                    <td class="px-4 py-3">
                      <UInput
                        v-model="item.notes"
                        placeholder="Item note..."
                        size="xs"
                        class="w-full"
                      />
                    </td>
                    <td class="px-4 py-3 text-center">
                      <UButton
                        type="button"
                        color="error"
                        variant="ghost"
                        icon="i-heroicons-trash"
                        size="xs"
                        @click="removeItem(index)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Financial Breakdown & Discount Input -->
            <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-slate-200/60 dark:border-slate-700/60">
                <!-- Discount Input -->
                <UFormField :label="$t('orders.discount') || 'Discount (THB)'">
                  <UInput
                    v-model.number="form.discount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    size="sm"
                    class="w-full font-mono"
                    @input="recalculateOrderTotal"
                  />
                </UFormField>

                <!-- Detailed Financial Summary -->
                <div class="space-y-1.5 text-xs self-end text-right sm:border-l sm:border-slate-200/60 dark:sm:border-slate-700/60 sm:pl-4">
                  <div class="flex justify-between items-center text-slate-500 dark:text-slate-400">
                    <span>{{ $t('orders.subtotal_items') || 'Items Subtotal' }}:</span>
                    <span class="font-mono font-semibold">฿{{ formatCurrency(summaryBreakdown.itemsSubtotal) }}</span>
                  </div>
                  <div v-if="summaryBreakdown.discountAmount > 0" class="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
                    <span>{{ $t('orders.discount') || 'Discount' }}:</span>
                    <span class="font-mono font-semibold">-฿{{ formatCurrency(summaryBreakdown.discountAmount) }}</span>
                  </div>
                  <div v-if="form.payment_channel === 'credit_card' && summaryBreakdown.creditCardFee > 0" class="flex justify-between items-center text-indigo-600 dark:text-indigo-400">
                    <span>{{ $t('orders.credit_card_fee') || 'Credit Card Fee' }} ({{ form.credit_card_charge_percent || 0 }}%):</span>
                    <span class="font-mono font-semibold">+฿{{ formatCurrency(summaryBreakdown.creditCardFee) }}</span>
                  </div>
                </div>
              </div>

              <!-- Final Total Amount -->
              <div class="flex items-center justify-between pt-1">
                <span class="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {{ $t('orders.total_amount') || 'Total Amount' }}
                </span>
                <span class="text-2xl font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                  ฿{{ formatCurrency(form.total_amount) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Section 4: General Order Notes -->
        <div class="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UIcon name="i-heroicons-document-text" class="w-5 h-5 text-amber-500" />
            {{ $t('orders.sec_notes') || 'Additional Notes' }}
          </h3>

          <UTextarea
            v-model="form.notes"
            :placeholder="$t('orders.notes_placeholder') || 'Optional special delivery instructions or order notes...'"
            :rows="3"
            class="w-full"
          />
        </div>

        <!-- Action Buttons (Save Button with Check Icon) -->
        <div class="flex items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
          <UButton type="button" color="neutral" variant="ghost" @click="$emit('cancel')">
            {{ $t('common.cancel') || 'Cancel' }}
          </UButton>
          <UButton
            type="submit"
            color="primary"
            icon="i-heroicons-check"
            class="px-6 font-semibold"
            :loading="isLoading"
          >
            {{ $t('common.save') || 'Save Order' }}
          </UButton>
        </div>

      </form>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch, ref, computed, onMounted, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from '#imports'
import type { Order, OrderFormData } from '../types'
import { calculateItemSubtotal, calculateOrderSummary, calculateOrderTotal, getTodayDateString, safeLowerCase } from '../composables/useOrderEngine'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'
import { useAppToast } from '../../../composables/useAppToast'
import type { Customer } from '../../customer/types'
import type { Package } from '../../package/types'

const { t, locale } = useI18n()
const { apiFetch } = useApiFetch()
const { showError } = useAppToast()
const toast = useToast()
const { company, isStore, isLogistic, isPos, isLinebot, isSimplifiedCompany } = useAuthEngine()
const isLogisticOrPos = isSimplifiedCompany

// Barcode scanner states & hardware UX
const barcodeScanInput = ref('')
const isScanningBarcode = ref(false)
const barcodeInputRef = ref<any>(null)
const scanSuccessFlash = ref(false)

const focusBarcodeInput = () => {
  nextTick(() => {
    const el = barcodeInputRef.value?.$el?.querySelector?.('input') || barcodeInputRef.value?.$el || barcodeInputRef.value
    el?.focus?.()
  })
}

// Helper to look up credit_card_percent_charge from local storage company profile
const getCompanyCreditCardPercentCharge = (): number => {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const c = window.localStorage.getItem('srp_company_profile')
      if (c) {
        const parsed = JSON.parse(c)
        const val = parsed.credit_card_percent_charge ?? parsed.credit_card_charge_percent
        if (val !== undefined && val !== null && !isNaN(Number(val))) {
          return Number(val)
        }
      }
    } catch (e) {
      console.warn('Could not read srp_company_profile from localStorage', e)
    }
  }

  if (company.value) {
    const val = (company.value as any).credit_card_percent_charge ?? (company.value as any).credit_card_charge_percent
    if (val !== undefined && val !== null && !isNaN(Number(val))) {
      return Number(val)
    }
  }

  return 3 // Default 3% fallback
}

const companyCreditCardRate = computed(() => getCompanyCreditCardPercentCharge())

const props = defineProps<{
  orderToEdit?: Order | null
  isLoading?: boolean
}>()

const emit = defineEmits<{
  (e: 'save', data: OrderFormData): void
  (e: 'cancel'): void
}>()

// Form reactive state - Payment channel has NO DEFAULT value (required field), Status defaults to 'completed' for logistic/pos or 'pending'
const form = reactive<OrderFormData>({
  customer_id: '',
  customer_name: '',
  customer_email: '',
  customer_phone: '',
  delivery_date: getTodayDateString(), // Default today date
  payment_channel: '', // No default value
  status: isLogisticOrPos.value ? 'completed' : 'pending',
  discount: 0,
  credit_card_charge_percent: 3,
  credit_card_percent_charge: 3,
  notes: '',
  total_amount: 0,
  items: []
})

// Watch isLogisticOrPos to enforce completed status when active
watch(isLogisticOrPos, (fixed) => {
  if (fixed) {
    form.status = 'completed'
  }
}, { immediate: true })

// Validation errors
const errors = reactive({
  customer: '',
  customer_name: '',
  delivery_date: '',
  payment_channel: '',
  items: ''
})

// Search states for Customer Dropdown
const selectedCustomer = ref<any>(null)
const customerSearchQuery = ref('')
const customerOptions = ref<any[]>([])
const isSearchingCustomers = ref(false)

// Search states for Package Dropdown
const selectedPackage = ref<any>(null)
const packageSearchQuery = ref('')
const packageOptions = ref<any[]>([])
const isSearchingPackages = ref(false)

// Payment Channels (Strictly 3 options: Cash, Credit Card, Internet Banking)
const paymentOptions = computed(() => [
  { value: 'cash', label: t('orders.payment_cash') || 'Cash' },
  { value: 'credit_card', label: t('orders.payment_credit_card') || 'Credit Card' },
  { value: 'internet_banking', label: t('orders.payment_internet_banking') || 'Internet Banking' }
])

const statusOptions = computed(() => [
  { value: 'pending', label: t('orders.status_pending') || 'Pending' },
  { value: 'processing', label: t('orders.status_processing') || 'Processing' },
  { value: 'completed', label: t('orders.status_completed') || 'Completed' },
  { value: 'cancelled', label: t('orders.status_cancelled') || 'Cancelled' }
])

// Debounce helper
function debounce(fn: Function, delay = 300) {
  let timeoutId: any
  return (...args: any[]) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      fn(...args)
    }, delay)
  }
}

// Dynamic Customer API Query (Shows Customer Code + Name)
const fetchCustomerOptions = async (query: string) => {
  isSearchingCustomers.value = true
  try {
    const res = await apiFetch(`/api/v1/customers?search=${encodeURIComponent(query.toLowerCase())}&page=1&limit=10`)
    if (res.ok) {
      const json = await res.json()
      if (json.success && Array.isArray(json.data)) {
        customerOptions.value = json.data.map((c: Customer) => {
          const name = locale.value === 'th'
            ? `${c.first_name_th || ''} ${c.last_name_th || ''}`.trim() || c.first_name_en || c.email
            : `${c.first_name_en || ''} ${c.last_name_en || ''}`.trim() || c.email
          const displayLabel = c.code ? `[${c.code}] ${name}` : name
          return {
            id: c.id,
            label: displayLabel,
            name,
            email: c.email || '',
            phone: c.phone || ''
          }
        })
      } else {
        customerOptions.value = []
      }
    } else {
      customerOptions.value = []
    }
  } catch (err) {
    console.error('Error fetching customers:', err)
    customerOptions.value = []
  } finally {
    isSearchingCustomers.value = false
  }
}

const debouncedFetchCustomerOptions = debounce((query: string) => {
  if (isSimplifiedCompany.value) return
  fetchCustomerOptions(query)
}, 300)

watch(customerSearchQuery, (newVal) => {
  if (isSimplifiedCompany.value) return
  debouncedFetchCustomerOptions(newVal)
})

// On customer select, populate form customer details
watch(selectedCustomer, (val) => {
  if (isSimplifiedCompany.value) return
  if (val) {
    form.customer_id = val.id
    form.customer_name = val.name
    form.customer_email = val.email
    form.customer_phone = val.phone
  }
})

// Dynamic Package API Query
const fetchPackageOptions = async (query: string) => {
  isSearchingPackages.value = true
  try {
    const res = await apiFetch(`/api/v1/packages?search=${encodeURIComponent(query.toLowerCase())}&page=1&limit=10`)
    if (res.ok) {
      const json = await res.json()
      if (json.success && Array.isArray(json.data)) {
        packageOptions.value = json.data.map((p: Package) => ({
          id: p.id,
          label: locale.value === 'th' ? `${p.name_th} (฿${p.price})` : `${p.name_en} (฿${p.price})`,
          name_en: p.name_en,
          name_th: p.name_th,
          price: p.price,
          barcode: p.barcode || ''
        }))
      } else {
        packageOptions.value = []
      }
    } else {
      packageOptions.value = []
    }
  } catch (err) {
    console.error('Error fetching packages:', err)
    packageOptions.value = []
  } finally {
    isSearchingPackages.value = false
  }
}

const debouncedFetchPackageOptions = debounce((query: string) => {
  fetchPackageOptions(query)
}, 300)

watch(packageSearchQuery, (newVal) => {
  debouncedFetchPackageOptions(newVal)
})

// Shared helper to add or increment package item
const addPackageItem = (pkg: {
  id: string
  name_en?: string
  name_th?: string
  price: number
  barcode?: string
}): number => {
  const existing = form.items.find(i => i.package_id === pkg.id)
  let currentQty = 1
  if (existing) {
    existing.quantity += 1
    existing.subtotal = calculateItemSubtotal(existing.quantity, existing.unit_price)
    if (!existing.package_barcode && pkg.barcode) {
      existing.package_barcode = pkg.barcode
    }
    currentQty = existing.quantity
  } else {
    const unit_price = Number(pkg.price) || 0
    const quantity = 1
    form.items.push({
      package_id: pkg.id,
      quantity,
      unit_price,
      subtotal: calculateItemSubtotal(quantity, unit_price),
      notes: '',
      package_name_en: pkg.name_en,
      package_name_th: pkg.name_th,
      package_barcode: pkg.barcode || ''
    })
    currentQty = 1
  }
  recalculateOrderTotal()
  return currentQty
}

// On package select from dropdown, add item to order items list
watch(selectedPackage, (val) => {
  if (val) {
    addPackageItem(val)
    selectedPackage.value = null
  }
})

// Hardware Barcode Scanner & Enter Key Handler
const handleBarcodeScan = async () => {
  const code = barcodeScanInput.value.trim()
  if (!code) return

  isScanningBarcode.value = true
  try {
    const normalizedCode = code.toLowerCase()
    // 1. Try finding in loaded options first (fast path)
    let found: any = packageOptions.value.find((p: any) =>
      (p.barcode && p.barcode.toLowerCase() === normalizedCode) ||
      (p.id && p.id.toLowerCase() === normalizedCode) ||
      (p.code && p.code.toLowerCase() === normalizedCode)
    )

    // 2. Query API if not found in memory
    if (!found) {
      const res = await apiFetch(`/api/v1/packages?search=${encodeURIComponent(code)}&page=1&limit=10`)
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          const exactBarcode = json.data.find((p: Package) => p.barcode && p.barcode.toLowerCase() === normalizedCode)
          const exactCode = json.data.find((p: Package) => p.code && p.code.toLowerCase() === normalizedCode)
          const matched = exactBarcode || exactCode || json.data[0]

          found = {
            id: matched.id,
            name_en: matched.name_en,
            name_th: matched.name_th,
            price: matched.price,
            barcode: matched.barcode || ''
          }
        }
      }
    }

    if (found) {
      const qty = addPackageItem(found)
      const pkgName = locale.value === 'th' ? (found.name_th || found.name_en) : (found.name_en || found.name_th)

      // Green flash indicator
      scanSuccessFlash.value = true
      setTimeout(() => {
        scanSuccessFlash.value = false
      }, 800)

      toast.add({
        title: t('orders.barcode_added', { name: pkgName }) || `Added ${pkgName}`,
        description: `${pkgName} × ${qty} (฿${formatCurrency(found.price * qty)})`,
        color: 'success',
        icon: 'i-heroicons-qr-code'
      })
      barcodeScanInput.value = ''
    } else {
      toast.add({
        title: t('orders.barcode_not_found', { code }) || `No package found with barcode "${code}"`,
        description: code,
        color: 'error',
        icon: 'i-heroicons-exclamation-circle'
      })
      barcodeScanInput.value = ''
    }
  } catch (err) {
    console.error('Barcode scan error:', err)
    showError(err)
  } finally {
    isScanningBarcode.value = false
    focusBarcodeInput()
  }
}

// Summary breakdown computation
const summaryBreakdown = computed(() => {
  return calculateOrderSummary(
    form.items,
    form.discount || 0,
    form.payment_channel,
    form.credit_card_charge_percent ?? form.credit_card_percent_charge ?? 0
  )
})

// Deep watcher on form.items to automatically recalculate item subtotals and total amount whenever quantity changes
watch(
  () => form.items,
  (newItems) => {
    if (Array.isArray(newItems)) {
      newItems.forEach(item => {
        item.subtotal = calculateItemSubtotal(item.quantity, item.unit_price)
      })
      recalculateOrderTotal()
    }
  },
  { deep: true }
)

watch(
  () => form.payment_channel,
  (newChannel) => {
    if (newChannel === 'credit_card') {
      const autoRate = getCompanyCreditCardPercentCharge()
      form.credit_card_charge_percent = autoRate
      form.credit_card_percent_charge = autoRate
    }
    recalculateOrderTotal()
  }
)

watch(
  [() => form.discount, () => form.credit_card_charge_percent, () => form.credit_card_percent_charge],
  () => {
    recalculateOrderTotal()
  }
)

// Helper methods
const recalculateOrderTotal = () => {
  form.total_amount = summaryBreakdown.value.totalAmount
}

const removeItem = (index: number) => {
  form.items.splice(index, 1)
  recalculateOrderTotal()
}

const formatCurrency = (val: number) => {
  return Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Initial fetch for dropdown options on mount
onMounted(() => {
  fetchCustomerOptions('')
  fetchPackageOptions('')
  if (isLogisticOrPos.value) {
    focusBarcodeInput()
  }
})

// Watch editing prop to populate form on edit
watch(() => props.orderToEdit, (newVal) => {
  if (newVal) {
    form.customer_id = newVal.customer_id || ''
    form.customer_name = newVal.customer_name || ''
    form.customer_email = newVal.customer_email || ''
    form.customer_phone = newVal.customer_phone || ''
    form.delivery_date = newVal.delivery_date ? newVal.delivery_date.split('T')[0] : getTodayDateString()
    form.payment_channel = newVal.payment_channel ? newVal.payment_channel.toLowerCase() : ''
    form.status = isLogisticOrPos.value ? 'completed' : (newVal.status || 'pending').toLowerCase()
    form.discount = Number(newVal.discount || 0)
    form.credit_card_charge_percent = Number(newVal.credit_card_charge_percent ?? newVal.credit_card_percent_charge ?? 3)
    form.credit_card_percent_charge = Number(newVal.credit_card_percent_charge ?? newVal.credit_card_charge_percent ?? 3)
    form.notes = newVal.notes || ''
    form.total_amount = newVal.total_amount || 0
    form.items = Array.isArray(newVal.items)
      ? newVal.items.map(item => ({
          package_id: item.package_id,
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          subtotal: item.subtotal || calculateItemSubtotal(item.quantity || 1, item.unit_price || 0),
          notes: item.notes || '',
          package_name_en: item.package_name_en || (item as any).package?.name_en || (item as any).name_en || item.package_id,
          package_name_th: item.package_name_th || (item as any).package?.name_th || (item as any).name_th || item.package_id,
          package_barcode: item.package_barcode || (item as any).package?.barcode || (item as any).barcode || ''
        }))
      : []
    recalculateOrderTotal()
  }
}, { immediate: true })

// Form Submission with required field validation
const submitForm = () => {
  // Clear previous errors
  errors.customer = ''
  errors.customer_name = ''
  errors.delivery_date = ''
  errors.payment_channel = ''
  errors.items = ''

  if (!isStore.value && !isSimplifiedCompany.value && !form.customer_name.trim()) {
    const errMsg = t('orders.err_customer_required') || 'Please select or specify customer information'
    errors.customer_name = errMsg
    showError(errMsg)
    return
  }

  if (!form.delivery_date) {
    const errMsg = t('orders.err_delivery_date_required') || 'Delivery date is required'
    errors.delivery_date = errMsg
    showError(errMsg)
    return
  }

  if (!form.payment_channel) {
    const errMsg = t('orders.err_payment_channel_required') || 'Please select a payment channel'
    errors.payment_channel = errMsg
    showError(errMsg)
    return
  }

  if (form.items.length === 0) {
    const errMsg = t('orders.err_items_empty') || 'Order must contain at least one package item'
    errors.items = errMsg
    showError(errMsg)
    return
  }

  for (let i = 0; i < form.items.length; i++) {
    if (form.items[i].quantity <= 0) {
      const errMsg = `${t('orders.err_quantity_invalid') || 'Quantity must be greater than 0'} (${t('orders.col_items') || 'Item'} ${i + 1})`
      errors.items = errMsg
      showError(errMsg)
      return
    }
  }

  recalculateOrderTotal()
  const ccChargePercent = safeLowerCase(form.payment_channel) === 'credit_card'
    ? Number(form.credit_card_charge_percent ?? form.credit_card_percent_charge ?? 0)
    : 0

  emit('save', {
    ...form,
    customer_id: isSimplifiedCompany.value ? '' : form.customer_id,
    customer_name: isSimplifiedCompany.value ? '' : form.customer_name,
    customer_email: isSimplifiedCompany.value ? '' : form.customer_email,
    customer_phone: isSimplifiedCompany.value ? '' : form.customer_phone,
    transaction_date: form.delivery_date,
    discount: Number(form.discount || 0),
    credit_card_charge_percent: ccChargePercent,
    credit_card_percent_charge: ccChargePercent,
    status: isLogisticOrPos.value ? 'completed' : safeLowerCase(form.status || 'pending'),
    payment_channel: safeLowerCase(form.payment_channel)
  })
}
</script>
