<template>
  <div class="space-y-4">
    <!-- Action Cards View -->
    <div v-if="viewMode === 'cards'" class="grid grid-cols-1 gap-4">
      <article
        v-for="item in items"
        :key="`${item.product_id}-${item.priority_rank}`"
        class="glass-panel rounded-2xl p-5 sm:p-6 transition-all duration-200 hover:shadow-md border-l-4"
        :class="getPriorityBorderClass(item.priority_level)"
      >
        <div class="space-y-4">
          <!-- Header Row: Rank, Product Identity, Priority & Score -->
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div class="flex items-start gap-3.5 min-w-0">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 shadow-xs"
                :class="getRankBadgeClass(item.priority_level)"
              >
                #{{ item.priority_rank }}
              </div>

              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                    {{ getPrimaryName(item) }}
                  </h3>
                  <span
                    v-if="item.sku"
                    class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                  >
                    {{ item.sku }}
                  </span>
                </div>

                <p
                  v-if="getSecondaryName(item)"
                  class="text-xs text-slate-500 dark:text-slate-400"
                >
                  {{ getSecondaryName(item) }}
                </p>

                <div class="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  <span v-if="item.category_name" class="inline-flex items-center gap-1 font-medium">
                    <UIcon name="i-heroicons-tag" class="w-3.5 h-3.5 text-indigo-500" />
                    {{ item.category_name }}
                  </span>
                  <span v-if="item.lead_time" class="inline-flex items-center gap-1 font-medium">
                    <UIcon name="i-heroicons-clock" class="w-3.5 h-3.5 text-amber-500" />
                    {{ $t('ai_insights.lead_time') }}: {{ item.lead_time }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Priority Level Pill & Priority Score -->
            <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              <span
                class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide border"
                :class="getPriorityPillClass(item.priority_level)"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="getPriorityDotClass(item.priority_level)" />
                {{ item.priority_level || normalizePriorityLevel(item.priority_level) }}
              </span>

              <div class="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                <span class="text-slate-400 dark:text-slate-500">{{ $t('ai_insights.priority_score') }}</span>
                <span class="font-extrabold text-slate-900 dark:text-white">{{ formatDecimal2(item.priority_score) }}</span>
              </div>
            </div>
          </div>

          <!-- Metrics Strip -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <!-- Remaining Stock -->
            <div class="rounded-xl p-3 bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
              <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {{ $t('ai_insights.metric_remaining_stock') }}
              </div>
              <div
                class="text-lg font-extrabold tabular-nums mt-0.5"
                :class="getStockHealthClass(item)"
              >
                {{ formatInteger(item.remaining_stock) }}
                <span class="text-xs font-medium text-slate-500 dark:text-slate-400">{{ item.unit || '' }}</span>
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {{ $t('ai_insights.stock_breakdown', {
                  stock: formatInteger(item.stock),
                  reserve: formatInteger(item.reserve_stock)
                }) }}
              </div>
            </div>

            <!-- Sales Velocity -->
            <div class="rounded-xl p-3 bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
              <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {{ $t('ai_insights.metric_sales_velocity') }}
              </div>
              <div class="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums mt-0.5">
                {{ formatInteger(item.sell_count) }}
                <span class="text-xs font-medium text-slate-500 dark:text-slate-400">{{ item.unit || '' }}</span>
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {{ $t('ai_insights.order_count_label', { count: formatInteger(item.order_count) }) }}
              </div>
            </div>

            <!-- Selling Price vs Cost -->
            <div class="rounded-xl p-3 bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
              <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {{ $t('ai_insights.metric_price_cost') }}
              </div>
              <div class="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                ฿{{ formatDecimal2(item.selling_price) }}
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {{ $t('ai_insights.cost_label') }}: ฿{{ formatDecimal2(item.cost) }}
              </div>
            </div>

            <!-- Gross Margin -->
            <div class="rounded-xl p-3 bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60">
              <div class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {{ $t('ai_insights.metric_gross_margin') }}
              </div>
              <div
                class="text-lg font-extrabold tabular-nums mt-0.5"
                :class="item.gross_margin_pct >= 30
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : item.gross_margin_pct > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'"
              >
                {{ formatDecimal2(item.gross_margin_pct) }}%
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {{ $t('ai_insights.profit_per_unit') }}: ฿{{ formatDecimal2((item.selling_price || 0) - (item.cost || 0)) }}
              </div>
            </div>
          </div>

          <!-- AI Recommended Action & Why -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div class="rounded-xl p-3.5 bg-indigo-50/75 dark:bg-indigo-500/10 border border-indigo-200/80 dark:border-indigo-500/25 space-y-1">
              <div class="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                <UIcon name="i-heroicons-bolt" class="w-4 h-4 shrink-0" />
                <span>{{ $t('ai_insights.recommended_action') }}</span>
              </div>
              <p class="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                {{ item.recommended_action || '-' }}
              </p>
            </div>

            <div class="rounded-xl p-3.5 bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1">
              <div class="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                <UIcon name="i-heroicons-light-bulb" class="w-4 h-4 shrink-0 text-amber-500" />
                <span>{{ $t('ai_insights.why_label') }}</span>
              </div>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {{ item.why || '-' }}
              </p>
            </div>
          </div>

          <!-- Card Footer Action -->
          <div
            v-if="item.product_id"
            class="flex items-center justify-end pt-1"
          >
            <UButton
              color="neutral"
              variant="soft"
              size="xs"
              icon="i-heroicons-arrow-top-right-on-square"
              :to="localePath(`/products/${item.product_id}`)"
            >
              {{ $t('ai_insights.view_product') }}
            </UButton>
          </div>
        </div>
      </article>
    </div>

    <!-- Compact Table View -->
    <UCard v-else class="glass-panel overflow-hidden" :ui="{ body: { padding: 'p-0 sm:p-0' } }">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th class="py-3 px-4">#</th>
              <th class="py-3 px-4">{{ $t('ai_insights.col_product') }}</th>
              <th class="py-3 px-4">{{ $t('ai_insights.col_priority') }}</th>
              <th class="py-3 px-4 text-right">{{ $t('ai_insights.metric_remaining_stock') }}</th>
              <th class="py-3 px-4 text-right">{{ $t('ai_insights.metric_sales_velocity') }}</th>
              <th class="py-3 px-4 text-right">{{ $t('ai_insights.metric_gross_margin') }}</th>
              <th class="py-3 px-4">{{ $t('ai_insights.recommended_action') }}</th>
              <th class="py-3 px-4 text-center">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/70 text-sm">
            <tr
              v-for="item in items"
              :key="`row-${item.product_id}-${item.priority_rank}`"
              class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
            >
              <td class="py-3.5 px-4 font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                #{{ item.priority_rank }}
              </td>
              <td class="py-3.5 px-4 min-w-[200px]">
                <div class="font-bold text-slate-900 dark:text-white">{{ getPrimaryName(item) }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span class="font-mono">{{ item.sku }}</span>
                  <span v-if="item.category_name">· {{ item.category_name }}</span>
                </div>
              </td>
              <td class="py-3.5 px-4 whitespace-nowrap">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border"
                  :class="getPriorityPillClass(item.priority_level)"
                >
                  {{ item.priority_level }}
                </span>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {{ $t('ai_insights.priority_score') }}: {{ formatDecimal2(item.priority_score) }}
                </div>
              </td>
              <td class="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                <div class="font-extrabold" :class="getStockHealthClass(item)">
                  {{ formatInteger(item.remaining_stock) }} {{ item.unit }}
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">
                  {{ formatInteger(item.stock) }} / {{ formatInteger(item.reserve_stock) }}
                </div>
              </td>
              <td class="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                <div class="font-bold text-indigo-600 dark:text-indigo-400">
                  {{ formatInteger(item.sell_count) }} {{ item.unit }}
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">
                  {{ $t('ai_insights.order_count_label', { count: formatInteger(item.order_count) }) }}
                </div>
              </td>
              <td class="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ formatDecimal2(item.gross_margin_pct) }}%
                </div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">
                  ฿{{ formatDecimal2(item.selling_price) }}
                </div>
              </td>
              <td class="py-3.5 px-4 min-w-[260px] max-w-md space-y-1">
                <div class="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {{ item.recommended_action || '-' }}
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {{ item.why || '-' }}
                </p>
              </td>
              <td class="py-3.5 px-4 text-center whitespace-nowrap">
                <UButton
                  v-if="item.product_id"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  icon="i-heroicons-arrow-top-right-on-square"
                  :to="localePath(`/products/${item.product_id}`)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UCard>
  </div>
</template>

<script setup lang="ts">
import { useLocalePath } from '#imports'
import type { AiConsultLang, AiStockConsultItem, InsightViewMode } from '../types'
import { formatDecimal2, formatInteger, normalizePriorityLevel } from '../composables/useAiInsightEngine'

const props = defineProps<{
  items: AiStockConsultItem[]
  lang: AiConsultLang
  viewMode: InsightViewMode
}>()

const localePath = useLocalePath()

const getPrimaryName = (item: AiStockConsultItem): string => {
  if (props.lang === 'th') {
    return item.name_th || item.product_name || item.name_en || '-'
  }
  return item.name_en || item.product_name || item.name_th || '-'
}

const getSecondaryName = (item: AiStockConsultItem): string => {
  const primary = getPrimaryName(item)
  const alt = props.lang === 'th' ? item.name_en : item.name_th
  if (!alt || alt === primary) return ''
  return alt
}

const getPriorityBorderClass = (level?: string): string => {
  const tier = normalizePriorityLevel(level)
  switch (tier) {
    case 'critical':
      return 'border-l-rose-500'
    case 'high':
      return 'border-l-amber-500'
    case 'medium':
      return 'border-l-sky-500'
    default:
      return 'border-l-emerald-500'
  }
}

const getRankBadgeClass = (level?: string): string => {
  const tier = normalizePriorityLevel(level)
  switch (tier) {
    case 'critical':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/40'
    case 'high':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/40'
    case 'medium':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/40'
    default:
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40'
  }
}

const getPriorityPillClass = (level?: string): string => {
  const tier = normalizePriorityLevel(level)
  switch (tier) {
    case 'critical':
      return 'bg-rose-500/15 text-rose-700 border-rose-400/50 dark:text-rose-300 dark:border-rose-500/40'
    case 'high':
      return 'bg-amber-500/15 text-amber-800 border-amber-400/50 dark:text-amber-300 dark:border-amber-500/40'
    case 'medium':
      return 'bg-sky-500/15 text-sky-800 border-sky-400/50 dark:text-sky-300 dark:border-sky-500/40'
    default:
      return 'bg-emerald-500/15 text-emerald-800 border-emerald-400/50 dark:text-emerald-300 dark:border-emerald-500/40'
  }
}

const getPriorityDotClass = (level?: string): string => {
  const tier = normalizePriorityLevel(level)
  switch (tier) {
    case 'critical':
      return 'bg-rose-500 animate-pulse'
    case 'high':
      return 'bg-amber-500'
    case 'medium':
      return 'bg-sky-500'
    default:
      return 'bg-emerald-500'
  }
}

const getStockHealthClass = (item: AiStockConsultItem): string => {
  const remaining = Number(item.remaining_stock ?? 0)
  const reserve = Number(item.reserve_stock ?? 0)
  if (remaining <= 0) return 'text-rose-600 dark:text-rose-400'
  if (reserve > 0 && remaining <= reserve) return 'text-amber-600 dark:text-amber-400'
  return 'text-emerald-600 dark:text-emerald-400'
}
</script>
