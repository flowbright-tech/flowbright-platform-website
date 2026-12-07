<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
    <!-- Total Flagged Items -->
    <div class="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between">
      <div class="space-y-1">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_analyzed_items') }}
        </p>
        <div class="flex items-baseline gap-2">
          <span class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ formatInteger(summary.totalItems) }}
          </span>
          <span
            v-if="paginationTotal && paginationTotal > summary.totalItems"
            class="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            / {{ formatInteger(paginationTotal) }}
          </span>
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">
          {{ days > 0 ? $t('ai_insights.window_days_caption', { days }) : $t('ai_insights.window_all_time_caption') }}
        </p>
      </div>
      <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
        <UIcon name="i-heroicons-sparkles" class="w-6 h-6" />
      </div>
    </div>

    <!-- High / Critical Priority -->
    <div class="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between">
      <div class="space-y-1">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_urgent_priority') }}
        </p>
        <div class="text-2xl font-extrabold tabular-nums" :class="summary.urgentCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">
          {{ formatInteger(summary.urgentCount) }}
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_urgent_caption') }}
        </p>
      </div>
      <div class="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
        <UIcon name="i-heroicons-fire" class="w-6 h-6" />
      </div>
    </div>

    <!-- Low / Out of Stock Risk -->
    <div class="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between">
      <div class="space-y-1">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_stock_risk') }}
        </p>
        <div class="text-2xl font-extrabold tabular-nums" :class="summary.lowOrOutStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'">
          {{ formatInteger(summary.lowOrOutStockCount) }}
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_stock_risk_caption') }}
        </p>
      </div>
      <div class="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
        <UIcon name="i-heroicons-exclamation-triangle" class="w-6 h-6" />
      </div>
    </div>

    <!-- Avg Margin & Demand -->
    <div class="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between">
      <div class="space-y-1">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {{ $t('ai_insights.kpi_avg_margin') }}
        </p>
        <div class="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
          {{ formatDecimal2(summary.avgGrossMarginPct) }}%
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {{ $t('ai_insights.kpi_sales_caption', {
            sold: formatInteger(summary.totalUnitsSold),
            orders: formatInteger(summary.totalOrders)
          }) }}
        </p>
      </div>
      <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
        <UIcon name="i-heroicons-arrow-trending-up" class="w-6 h-6" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AiInsightSummary } from '../types'
import { formatDecimal2, formatInteger } from '../composables/useAiInsightEngine'

defineProps<{
  summary: AiInsightSummary
  paginationTotal?: number
  days: number
}>()
</script>
