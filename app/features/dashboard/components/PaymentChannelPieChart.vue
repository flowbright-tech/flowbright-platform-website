<template>
  <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-6' } }">
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-chart-pie" class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex flex-wrap items-center gap-2 leading-snug">
              <span>{{ $t('dashboard.payment_channel_title') }}</span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/20">
                {{ periodBadgeLabel }}
              </span>
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ $t('dashboard.payment_channel_subtitle') }}
            </p>
          </div>
        </div>

        <div v-if="slices.length > 0" class="flex items-center gap-2 text-xs font-bold shrink-0 tabular-nums">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70">
            {{ slices.length }} {{ $t('dashboard.payment_channels_unit') }}
          </span>
        </div>
      </div>
    </template>

    <!-- Empty State -->
    <div v-if="slices.length === 0" class="py-14 flex flex-col items-center justify-center text-center gap-2.5">
      <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <UIcon name="i-heroicons-chart-pie" class="w-6 h-6" />
      </div>
      <p class="text-sm font-semibold text-slate-500 dark:text-slate-400">
        {{ $t('dashboard.no_payment_channel_data') }}
      </p>
    </div>

    <!-- Pie Chart + Interactive Breakdown Grid -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <!-- Left: Interactive SVG Donut / Pie Chart -->
      <div class="lg:col-span-5 flex flex-col items-center justify-center">
        <div class="relative w-full max-w-[260px] aspect-square mx-auto">
          <svg
            viewBox="0 0 240 240"
            class="w-full h-full select-none"
            role="img"
            :aria-label="$t('dashboard.payment_channel_title')"
            @mouseleave="activeIndex = null"
          >
            <!-- Subtle Background Ring -->
            <circle
              cx="120"
              cy="120"
              r="79"
              fill="none"
              stroke-width="42"
              class="stroke-slate-100 dark:stroke-slate-800/60"
            />

            <!-- Pie Slices -->
            <g
              v-for="(slice, idx) in slices"
              :key="slice.key"
              class="cursor-pointer transition-all duration-200"
              :opacity="activeIndex !== null && activeIndex !== idx ? 0.45 : 1"
              @mouseenter="activeIndex = idx"
              @click="activeIndex = activeIndex === idx ? null : idx"
            >
              <!-- Single 100% Full Circle Ring -->
              <circle
                v-if="slice.isFullCircle"
                cx="120"
                cy="120"
                r="79"
                fill="none"
                :stroke="slice.color"
                stroke-width="42"
              />
              <!-- Multi-slice Arc -->
              <path
                v-else
                :d="slice.path"
                :fill="slice.color"
                class="stroke-white dark:stroke-slate-900 stroke-[2]"
              />

              <!-- Always-Visible Percentage Number Label on Slice -->
              <text
                v-if="slice.sharePct >= 6"
                :x="slice.isFullCircle ? 120 : slice.labelX"
                :y="slice.isFullCircle ? 45 : slice.labelY + 4"
                text-anchor="middle"
                paint-order="stroke"
                stroke-linejoin="round"
                class="pointer-events-none fill-white stroke-slate-900/45 stroke-[2.5] font-mono text-[10.5px] font-extrabold"
              >
                {{ slice.sharePct.toFixed(1) }}%
              </text>
            </g>
          </svg>

          <!-- Center Dynamic Summary Readout -->
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
            <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate max-w-full">
              {{ activeSlice ? getChannelLabel(activeSlice.paymentMethod) : $t('dashboard.total_income_header') }}
            </span>
            <span class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5 truncate max-w-full">
              ฿{{ formatCompactOrFull(activeSlice ? activeSlice.income : totalIncome) }}
            </span>
            <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              <template v-if="activeSlice">
                {{ activeSlice.sharePct.toFixed(1) }}% · {{ activeSlice.totalOrders }} {{ $t('dashboard.orders_unit') }}
              </template>
              <template v-else>
                {{ totalOrders }} {{ $t('dashboard.orders_unit') }}
              </template>
            </span>
          </div>
        </div>
      </div>

      <!-- Right: Detailed Payment Channel Breakdown Cards -->
      <div class="lg:col-span-7 space-y-2.5">
        <div
          v-for="(slice, idx) in slices"
          :key="`row-${slice.key}`"
          class="p-3.5 rounded-xl border transition-all duration-150 cursor-pointer"
          :class="activeIndex === idx
            ? 'bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-400/60 dark:border-indigo-500/50 shadow-xs'
            : 'bg-slate-50/75 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'"
          @mouseenter="activeIndex = idx"
          @mouseleave="activeIndex = null"
          @click="activeIndex = activeIndex === idx ? null : idx"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span
                class="w-3 h-3 rounded-full shrink-0 ring-2 ring-white dark:ring-slate-900 shadow-xs"
                :style="{ backgroundColor: slice.color }"
              />
              <span class="font-bold text-sm text-slate-900 dark:text-white truncate">
                {{ getChannelLabel(slice.paymentMethod) }}
              </span>
              <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums">
                {{ slice.sharePct.toFixed(1) }}%
              </span>
            </div>

            <div class="text-right tabular-nums">
              <span class="font-mono text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                ฿{{ formatDecimalNumber(slice.income) }}
              </span>
            </div>
          </div>

          <!-- Proportional Share Bar -->
          <div class="w-full h-1.5 rounded-full bg-slate-200/75 dark:bg-slate-800 overflow-hidden mb-2">
            <div
              class="h-full rounded-full transition-all duration-500"
              :style="{ width: `${Math.min(100, Math.max(2, slice.sharePct))}%`, backgroundColor: slice.color }"
            />
          </div>

          <!-- Secondary Financial Metrics Row -->
          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span>
                {{ $t('dashboard.total_profit_header') }}:
                <strong class="font-mono text-emerald-600 dark:text-emerald-400">฿{{ formatDecimalNumber(slice.profit) }}</strong>
              </span>
              <span>
                {{ $t('dashboard.profit_margin_header') }}:
                <strong class="font-mono text-slate-700 dark:text-slate-200">{{ slice.profitMarginPct.toFixed(1) }}%</strong>
              </span>
            </div>
            <div class="flex items-center gap-3 font-mono">
              <span>{{ slice.totalOrders }} {{ $t('dashboard.orders_unit') }}</span>
              <span>{{ $t('dashboard.avg_order_value_short') }} ฿{{ formatDecimalNumber(slice.averageOrderValue) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '#imports'
import type { DashboardPeriod, PaymentMethodIncomeItem } from '../types'
import {
  buildPaymentPieSlices,
  formatCompactChartValue,
  formatDecimalNumber,
  formatPaymentChannelLabel
} from '../composables/useDashboardEngine'

const props = defineProps<{
  items: PaymentMethodIncomeItem[]
  period: DashboardPeriod
}>()

const { t } = useI18n()
const activeIndex = ref<number | null>(null)

const slices = computed(() => buildPaymentPieSlices(props.items || []))

const activeSlice = computed(() => {
  if (activeIndex.value === null) return null
  return slices.value[activeIndex.value] || null
})

const totalIncome = computed(() =>
  slices.value.reduce((sum, s) => sum + s.income, 0)
)

const totalOrders = computed(() =>
  slices.value.reduce((sum, s) => sum + s.totalOrders, 0)
)

const periodBadgeLabel = computed(() => {
  if (props.period === 'daily') return t('dashboard.period_today')
  if (props.period === 'yearly') return t('dashboard.period_this_year')
  return t('dashboard.period_this_month')
})

const getChannelLabel = (method: string) => formatPaymentChannelLabel(method, t)

const formatCompactOrFull = (val: number) => {
  if (Math.abs(val) >= 100000) return formatCompactChartValue(val)
  return formatDecimalNumber(val)
}
</script>
