<template>
  <UCard class="glass-panel" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
    <div class="space-y-4">
      <!-- Top Row: Compare Granularity + Period Pickers + Refresh -->
      <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <!-- 1. Group By Segmented Switch -->
        <div class="space-y-1.5">
          <span class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('insight_dashboard.compare_mode') }}
          </span>
          <div class="inline-grid grid-cols-2 p-1 h-10 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 w-full sm:w-auto">
            <button
              type="button"
              class="px-3.5 h-full rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              :class="groupBy === 'month'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="$emit('change-group-by', 'month')"
            >
              <UIcon name="i-heroicons-calendar-days" class="w-4 h-4 shrink-0" />
              <span>{{ $t('insight_dashboard.by_month') }}</span>
            </button>
            <button
              type="button"
              class="px-3.5 h-full rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              :class="groupBy === 'year'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="$emit('change-group-by', 'year')"
            >
              <UIcon name="i-heroicons-chart-bar" class="w-4 h-4 shrink-0" />
              <span>{{ $t('insight_dashboard.by_year') }}</span>
            </button>
          </div>
        </div>

        <!-- 2. Dynamic Year, Month & Branch Selectors -->
        <div class="flex flex-wrap items-end gap-3 flex-1">
          <!-- Branch Filter (Company Admin Only) -->
          <div
            v-if="showBranchFilter && branchOptions.length > 0"
            class="space-y-1.5 min-w-[180px] flex-1 sm:flex-none"
          >
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('dashboard.branch_filter_label') }}
            </label>
            <USelectMenu
              :model-value="selectedBranchId"
              :items="branchOptions"
              value-key="value"
              label-key="label"
              icon="i-heroicons-building-storefront"
              size="md"
              class="w-full sm:w-52"
              @update:model-value="onSelectBranch"
            />
          </div>

          <!-- Month Mode: Target Year vs Compare Year + Optional Month Focus (Jan-Dec) -->
          <template v-if="groupBy === 'month'">
            <div class="space-y-1.5 min-w-[105px] flex-1 sm:flex-none">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.target_year') }}
              </label>
              <USelectMenu
                :model-value="selectedYear"
                :items="yearOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-28"
                @update:model-value="onSelectYear"
              />
            </div>

            <div class="h-10 flex items-center text-xs font-extrabold text-slate-400 uppercase px-0.5">
              {{ $t('insight_dashboard.vs_label') }}
            </div>

            <div class="space-y-1.5 min-w-[105px] flex-1 sm:flex-none">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.compare_year') }}
              </label>
              <USelectMenu
                :model-value="compareYear"
                :items="yearOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-28"
                @update:model-value="onSelectCompareYear"
              />
            </div>

            <!-- Readable MMM Month Focus for Top Sales Drill-Down -->
            <div class="space-y-1.5 min-w-[130px] flex-1 sm:flex-none">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.month_focus') }}
              </label>
              <USelectMenu
                :model-value="selectedMonth"
                :items="monthOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-36"
                @update:model-value="onSelectMonth"
              />
            </div>

            <div
              v-if="selectedMonth > 0"
              class="space-y-1.5 min-w-[120px] flex-1 sm:flex-none"
            >
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.compare_month') }}
              </label>
              <USelectMenu
                :model-value="compareMonth || selectedMonth"
                :items="compareMonthOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-32"
                @update:model-value="onSelectCompareMonth"
              />
            </div>
          </template>

          <!-- Year Mode: Start Year -> End Year + Presets -->
          <template v-else>
            <div class="space-y-1.5 min-w-[110px] flex-1 sm:flex-none">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.start_year') }}
              </label>
              <USelectMenu
                :model-value="startYear"
                :items="yearOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-28"
                @update:model-value="onSelectStartYear"
              />
            </div>

            <div class="h-10 flex items-center text-slate-400">
              <UIcon name="i-heroicons-arrow-right" class="w-4 h-4" />
            </div>

            <div class="space-y-1.5 min-w-[110px] flex-1 sm:flex-none">
              <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {{ $t('insight_dashboard.end_year') }}
              </label>
              <USelectMenu
                :model-value="endYear"
                :items="yearOptions"
                value-key="value"
                label-key="label"
                size="md"
                class="w-full sm:w-28"
                @update:model-value="onSelectEndYear"
              />
            </div>

            <div class="flex items-center gap-1.5 h-10">
              <button
                v-for="span in [3, 5]"
                :key="span"
                type="button"
                class="px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer whitespace-nowrap"
                :class="endYear - startYear + 1 === span
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400'"
                @click="$emit('apply-range', span)"
              >
                {{ $t('insight_dashboard.range_years', { count: span }) }}
              </button>
            </div>
          </template>
        </div>

        <!-- 3. Metric Lens Toggle + Refresh -->
        <div class="flex flex-wrap items-end gap-2.5 shrink-0">
          <div class="space-y-1.5">
            <span class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.metric_focus') }}
            </span>
            <div class="inline-flex p-1 h-10 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
              <button
                v-for="lens in lensOptions"
                :key="lens.value"
                type="button"
                class="px-3 h-full rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                :class="metricLens === lens.value
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
                @click="$emit('update:metricLens', lens.value)"
              >
                {{ lens.label }}
              </button>
            </div>
          </div>

          <UButton
            color="primary"
            variant="soft"
            size="md"
            icon="i-heroicons-arrow-path"
            class="h-10 px-4 rounded-xl font-bold shrink-0"
            :loading="isLoading"
            @click="$emit('refresh')"
          >
            <span class="hidden sm:inline">{{ $t('dashboard.refresh') }}</span>
          </UButton>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { InsightGroupBy, InsightMetricLens } from '../types'
import { INSIGHT_MONTH_SHORT_NAMES } from '../composables/useInsightDashboardEngine'

const { t } = useI18n()

const props = withDefaults(defineProps<{
  groupBy: InsightGroupBy
  selectedYear: number
  compareYear: number
  startYear: number
  endYear: number
  selectedMonth?: number
  compareMonth?: number
  availableYears: number[]
  metricLens: InsightMetricLens
  isLoading: boolean
  showBranchFilter?: boolean
  selectedBranchId?: string
  branchOptions?: Array<{ value: string; label: string }>
}>(), {
  selectedMonth: 0,
  compareMonth: 0,
  showBranchFilter: false,
  selectedBranchId: '',
  branchOptions: () => []
})

const emit = defineEmits<{
  (e: 'change-group-by', mode: InsightGroupBy): void
  (e: 'update:selectedYear', year: number): void
  (e: 'update:compareYear', year: number): void
  (e: 'update:startYear', year: number): void
  (e: 'update:endYear', year: number): void
  (e: 'update:selectedMonth', month: number): void
  (e: 'update:compareMonth', month: number): void
  (e: 'update:selectedBranchId', branchId: string): void
  (e: 'update:metricLens', lens: InsightMetricLens): void
  (e: 'apply-range', span: number): void
  (e: 'refresh'): void
}>()

const yearOptions = computed(() =>
  props.availableYears.map(y => ({ label: String(y), value: y }))
)

const monthOptions = computed(() => [
  { label: t('insight_dashboard.all_months'), value: 0 },
  ...INSIGHT_MONTH_SHORT_NAMES.map((mmm, idx) => ({
    label: mmm,
    value: idx + 1
  }))
])

const compareMonthOptions = computed(() =>
  INSIGHT_MONTH_SHORT_NAMES.map((mmm, idx) => ({
    label: mmm,
    value: idx + 1
  }))
)

const lensOptions = computed<Array<{ value: InsightMetricLens; label: string }>>(() => [
  { value: 'both', label: t('insight_dashboard.lens_both') },
  { value: 'income', label: t('insight_dashboard.lens_income') },
  { value: 'profit', label: t('insight_dashboard.lens_profit') }
])

const extractNum = (val: any): number => {
  if (typeof val === 'object' && val !== null && 'value' in val) {
    return Number(val.value)
  }
  return Number(val)
}

const onSelectYear = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:selectedYear', num)
}

const onSelectCompareYear = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:compareYear', num)
}

const onSelectStartYear = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:startYear', num)
}

const onSelectEndYear = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:endYear', num)
}

const onSelectMonth = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:selectedMonth', num)
}

const onSelectCompareMonth = (val: any) => {
  const num = extractNum(val)
  if (Number.isFinite(num)) emit('update:compareMonth', num)
}

const onSelectBranch = (val: any) => {
  const next = typeof val === 'object' && val !== null && 'value' in val ? String(val.value) : String(val ?? '')
  emit('update:selectedBranchId', next)
}
</script>
