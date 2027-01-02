<template>
  <UCard class="glass-panel overflow-hidden" :ui="{ body: { padding: 'p-0 sm:p-0' } }">
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-table-cells" class="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {{ insight.group_by === 'year'
                ? $t('insight_dashboard.table_title_year')
                : $t('insight_dashboard.table_title_month', { year: insight.year, compareYear: insight.compare_year }) }}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ $t('insight_dashboard.table_subtitle') }}
            </p>
          </div>
        </div>

        <div v-if="insight.group_by === 'month'" class="flex items-center gap-2">
          <USwitch
            :model-value="hideEmptyMonths"
            size="sm"
            color="primary"
            @update:model-value="(val) => $emit('update:hideEmptyMonths', Boolean(val))"
          />
          <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {{ $t('insight_dashboard.hide_empty_months') }}
          </span>
        </div>
      </div>
    </template>

    <!-- Month-by-Month Comparison Table -->
    <div v-if="insight.group_by === 'month'" class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <th class="py-3 px-4">{{ $t('insight_dashboard.col_month') }}</th>
            <th class="py-3 px-4 text-right">{{ insight.year }} {{ $t('insight_dashboard.lens_income') }}</th>
            <th class="py-3 px-4 text-right">{{ insight.compare_year }} {{ $t('insight_dashboard.lens_income') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_income_delta') }}</th>
            <th class="py-3 px-4 text-right">{{ insight.year }} {{ $t('insight_dashboard.lens_profit') }}</th>
            <th class="py-3 px-4 text-right">{{ insight.compare_year }} {{ $t('insight_dashboard.lens_profit') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_profit_delta') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.margin_label') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_orders') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/70 text-xs sm:text-sm tabular-nums">
          <tr
            v-for="row in visibleMonths"
            :key="row.month"
            class="cursor-pointer transition-colors"
            :class="[
              selectedMonth === row.month
                ? 'bg-indigo-50/75 dark:bg-indigo-950/35'
                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
              isMonthEmpty(row) && selectedMonth !== row.month ? 'opacity-55' : ''
            ]"
            @click="$emit('select-month', selectedMonth === row.month ? 0 : row.month)"
          >
            <td class="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
              <div class="flex items-center gap-2">
                <span
                  class="inline-flex items-center justify-center min-w-[38px] px-2 py-0.5 rounded-md text-xs font-extrabold tracking-wide"
                  :class="selectedMonth === row.month
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'"
                >
                  {{ formatMonthLabel(row) }}
                </span>
                <UIcon
                  v-if="peakMonthNumber === row.month && row.current.profit > 0"
                  name="i-heroicons-star-solid"
                  class="w-3.5 h-3.5 text-amber-500"
                  :title="$t('insight_dashboard.best_profit_period')"
                />
              </div>
            </td>
            <td class="py-3 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.current.income) }}
            </td>
            <td class="py-3 px-4 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.compare.income) }}
            </td>
            <td class="py-3 px-4 text-right whitespace-nowrap">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(row.delta.income_growth_pct)"
              >
                {{ formatInsightGrowth(row.delta.income_growth_pct) }}
              </span>
            </td>
            <td class="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.current.profit) }}
            </td>
            <td class="py-3 px-4 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.compare.profit) }}
            </td>
            <td class="py-3 px-4 text-right whitespace-nowrap">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(row.delta.profit_growth_pct)"
              >
                {{ formatInsightGrowth(row.delta.profit_growth_pct) }}
              </span>
            </td>
            <td class="py-3 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {{ row.current.profit_margin_pct.toFixed(1) }}%
            </td>
            <td class="py-3 px-4 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {{ row.current.total_orders }}
            </td>
          </tr>
        </tbody>
        <!-- Full Year Total Footer -->
        <tfoot>
          <tr class="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 font-extrabold text-xs sm:text-sm tabular-nums">
            <td class="py-3.5 px-4 text-slate-900 dark:text-white">{{ $t('insight_dashboard.total_row') }}</td>
            <td class="py-3.5 px-4 text-right font-mono text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(insight.current_year.income) }}
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
              ฿{{ formatInsightNumber(insight.previous_year.income) }}
            </td>
            <td class="py-3.5 px-4 text-right whitespace-nowrap">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(insight.year_comparison.income_growth_pct)"
              >
                {{ formatInsightGrowth(insight.year_comparison.income_growth_pct) }}
              </span>
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(insight.current_year.profit) }}
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
              ฿{{ formatInsightNumber(insight.previous_year.profit) }}
            </td>
            <td class="py-3.5 px-4 text-right whitespace-nowrap">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(insight.year_comparison.profit_growth_pct)"
              >
                {{ formatInsightGrowth(insight.year_comparison.profit_growth_pct) }}
              </span>
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-900 dark:text-white whitespace-nowrap">
              {{ insight.current_year.profit_margin_pct.toFixed(1) }}%
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-900 dark:text-white whitespace-nowrap">
              {{ insight.current_year.total_orders }}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>

    <!-- Year-over-Year Comparison Table -->
    <div v-else class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <th class="py-3 px-4">{{ $t('insight_dashboard.col_year') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.lens_income') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_cost') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.lens_profit') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.margin_label') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_orders') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_yoy_income') }}</th>
            <th class="py-3 px-4 text-right">{{ $t('insight_dashboard.col_yoy_profit') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/70 text-xs sm:text-sm tabular-nums">
          <tr
            v-for="row in insight.by_year || []"
            :key="row.year"
            class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
          >
            <td class="py-3.5 px-4 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
              <div class="flex items-center gap-1.5">
                <span>{{ row.year }}</span>
                <UIcon
                  v-if="peakYearValue === row.year && row.metrics.profit > 0"
                  name="i-heroicons-star-solid"
                  class="w-3.5 h-3.5 text-amber-500"
                />
              </div>
            </td>
            <td class="py-3.5 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.metrics.income) }}
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.metrics.total_cost) }}
            </td>
            <td class="py-3.5 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              ฿{{ formatInsightNumber(row.metrics.profit) }}
            </td>
            <td class="py-3.5 px-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {{ row.metrics.profit_margin_pct.toFixed(1) }}%
            </td>
            <td class="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
              {{ row.metrics.total_orders }}
            </td>
            <td class="py-3.5 px-4 text-right whitespace-nowrap">
              <span
                v-if="row.yoy_delta"
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(row.yoy_delta.income_growth_pct)"
              >
                {{ formatInsightGrowth(row.yoy_delta.income_growth_pct) }}
              </span>
              <span v-else class="text-slate-400 text-xs">-</span>
            </td>
            <td class="py-3.5 px-4 text-right whitespace-nowrap">
              <span
                v-if="row.yoy_delta"
                class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold font-mono"
                :class="deltaPillClass(row.yoy_delta.profit_growth_pct)"
              >
                {{ formatInsightGrowth(row.yoy_delta.profit_growth_pct) }}
              </span>
              <span v-else class="text-slate-400 text-xs">-</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { DashboardInsight, InsightMonthlyComparison } from '../types'
import {
  formatInsightGrowth,
  formatInsightMonthShort,
  formatInsightNumber
} from '../composables/useInsightDashboardEngine'

const props = withDefaults(defineProps<{
  insight: DashboardInsight
  hideEmptyMonths: boolean
  selectedMonth?: number
}>(), {
  selectedMonth: 0
})

defineEmits<{
  (e: 'update:hideEmptyMonths', val: boolean): void
  (e: 'select-month', month: number): void
}>()

const formatMonthLabel = (row: InsightMonthlyComparison) =>
  formatInsightMonthShort(row.month || row.month_label)

const isMonthEmpty = (row: InsightMonthlyComparison) =>
  row.current.income === 0 &&
  row.compare.income === 0 &&
  row.current.profit === 0 &&
  row.compare.profit === 0

const visibleMonths = computed(() => {
  const list = props.insight.by_month || []
  if (!props.hideEmptyMonths) return list
  const nonEmpty = list.filter(row => !isMonthEmpty(row))
  return nonEmpty.length > 0 ? nonEmpty : list
})

const peakMonthNumber = computed(() => {
  let best = -1
  let bestVal = 0
  for (const row of props.insight.by_month || []) {
    if (row.current.profit > bestVal) {
      bestVal = row.current.profit
      best = row.month
    }
  }
  return best
})

const peakYearValue = computed(() => {
  let best = -1
  let bestVal = 0
  for (const row of props.insight.by_year || []) {
    if (row.metrics.profit > bestVal) {
      bestVal = row.metrics.profit
      best = row.year
    }
  }
  return best
})

const deltaPillClass = (pct: number) => {
  if (pct > 0) return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
  if (pct < 0) return 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
  return 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
}
</script>
