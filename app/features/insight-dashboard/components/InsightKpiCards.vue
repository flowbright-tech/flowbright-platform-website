<template>
  <div class="space-y-4">
    <!-- 4 Executive Comparison KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <!-- 1. Income (Net Revenue) -->
      <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
        <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
        <div class="flex items-start justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('insight_dashboard.kpi_income') }} ({{ insight.year }})
          </span>
          <div class="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-banknotes" class="w-5 h-5" />
          </div>
        </div>

        <div class="mt-2.5 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
          {{ formatInsightCurrency(insight.current_year.income) }}
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div class="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {{ $t('insight_dashboard.vs_year', { year: insight.compare_year }) }}:
            <span class="font-bold text-slate-700 dark:text-slate-200">{{ formatInsightCurrency(insight.previous_year.income) }}</span>
          </div>
          <span
            class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 border"
            :class="growthBadgeClass(insight.year_comparison.income_growth_pct)"
          >
            <UIcon :name="growthIcon(insight.year_comparison.income_growth_pct)" class="w-3.5 h-3.5" />
            {{ formatInsightGrowth(insight.year_comparison.income_growth_pct) }}
          </span>
        </div>
      </UCard>

      <!-- 2. Net Profit -->
      <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
        <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
        <div class="flex items-start justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('insight_dashboard.kpi_profit') }} ({{ insight.year }})
          </span>
          <div class="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-arrow-trending-up" class="w-5 h-5" />
          </div>
        </div>

        <div class="mt-2.5 text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
          {{ formatInsightCurrency(insight.current_year.profit) }}
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div class="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {{ $t('insight_dashboard.margin_label') }}:
            <span class="font-bold text-slate-800 dark:text-slate-200">{{ insight.current_year.profit_margin_pct.toFixed(1) }}%</span>
            <span class="text-[11px] text-slate-400"> ({{ insight.previous_year.profit_margin_pct.toFixed(1) }}%)</span>
          </div>
          <span
            class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 border"
            :class="growthBadgeClass(insight.year_comparison.profit_growth_pct)"
          >
            <UIcon :name="growthIcon(insight.year_comparison.profit_growth_pct)" class="w-3.5 h-3.5" />
            {{ formatInsightGrowth(insight.year_comparison.profit_growth_pct) }}
          </span>
        </div>
      </UCard>

      <!-- 3. Total Sales & Cost -->
      <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
        <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
        <div class="flex items-start justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('insight_dashboard.kpi_total_sales') }}
          </span>
          <div class="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-currency-dollar" class="w-5 h-5" />
          </div>
        </div>

        <div class="mt-2.5 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
          {{ formatInsightCurrency(insight.current_year.total_sales) }}
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div class="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {{ $t('dashboard.cost_prefix') }}
            <span class="font-bold text-slate-700 dark:text-slate-200">{{ formatInsightCurrency(insight.current_year.total_cost) }}</span>
          </div>
          <span
            class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 border"
            :class="growthBadgeClass(insight.year_comparison.total_sales_growth_pct)"
          >
            <UIcon :name="growthIcon(insight.year_comparison.total_sales_growth_pct)" class="w-3.5 h-3.5" />
            {{ formatInsightGrowth(insight.year_comparison.total_sales_growth_pct) }}
          </span>
        </div>
      </UCard>

      <!-- 4. Orders & Units Sold -->
      <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
        <div class="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-cyan-400" />
        <div class="flex items-start justify-between gap-2">
          <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ $t('insight_dashboard.kpi_orders') }}
          </span>
          <div class="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-shopping-bag" class="w-5 h-5" />
          </div>
        </div>

        <div class="mt-2.5 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
          {{ new Intl.NumberFormat('en-US').format(insight.current_year.total_orders) }}
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">{{ $t('dashboard.orders_unit') }}</span>
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
          <div class="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {{ $t('insight_dashboard.units_sold') }}:
            <span class="font-bold text-slate-700 dark:text-slate-200">{{ new Intl.NumberFormat('en-US').format(insight.current_year.total_units_sold) }}</span>
          </div>
          <span
            class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 border"
            :class="growthBadgeClass(insight.year_comparison.total_orders_growth_pct)"
          >
            <UIcon :name="growthIcon(insight.year_comparison.total_orders_growth_pct)" class="w-3.5 h-3.5" />
            {{ formatInsightGrowth(insight.year_comparison.total_orders_growth_pct) }}
          </span>
        </div>
      </UCard>
    </div>

    <!-- Instant Executive Takeaways Strip -->
    <div
      v-if="highlight"
      class="glass-panel rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs"
    >
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-trophy" class="w-4 h-4" />
          </span>
          <div>
            <span class="text-slate-500 dark:text-slate-400">{{ $t('insight_dashboard.best_income_period') }}:</span>
            <strong class="ml-1 text-slate-900 dark:text-white">{{ highlight.bestIncomeLabel }}</strong>
            <span class="ml-1 font-mono font-bold text-indigo-600 dark:text-indigo-400">({{ formatInsightCurrency(highlight.bestIncomeValue) }})</span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UIcon name="i-heroicons-sparkles" class="w-4 h-4" />
          </span>
          <div>
            <span class="text-slate-500 dark:text-slate-400">{{ $t('insight_dashboard.best_profit_period') }}:</span>
            <strong class="ml-1 text-slate-900 dark:text-white">{{ highlight.bestProfitLabel }}</strong>
            <span class="ml-1 font-mono font-bold text-emerald-600 dark:text-emerald-400">({{ formatInsightCurrency(highlight.bestProfitValue) }})</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 tabular-nums">
        <span class="text-slate-500 dark:text-slate-400">{{ $t('insight_dashboard.net_diff_label') }}:</span>
        <span
          class="font-mono font-extrabold"
          :class="insight.year_comparison.profit_diff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
        >
          {{ formatInsightSignedCurrency(insight.year_comparison.profit_diff) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DashboardInsight, InsightExecutiveHighlight } from '../types'
import {
  formatInsightCurrency,
  formatInsightGrowth,
  formatInsightSignedCurrency
} from '../composables/useInsightDashboardEngine'

defineProps<{
  insight: DashboardInsight
  highlight: InsightExecutiveHighlight | null
}>()

const growthBadgeClass = (pct: number) => {
  if (pct > 0) {
    return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/30'
  }
  if (pct < 0) {
    return 'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300 dark:border-rose-400/30'
  }
  return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
}

const growthIcon = (pct: number) => {
  if (pct > 0) return 'i-heroicons-arrow-trending-up'
  if (pct < 0) return 'i-heroicons-arrow-trending-down'
  return 'i-heroicons-minus'
}
</script>
