<template>
  <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-6' } }">
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-chart-bar-square" class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex flex-wrap items-center gap-2 leading-snug">
              <span>{{ $t('dashboard.daily_chart_title') }}</span>
              <span
                v-if="chartMonthLabel"
                class="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20"
              >
                {{ chartMonthLabel }}
              </span>
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ $t('dashboard.daily_chart_subtitle') }}
            </p>
          </div>
        </div>

        <!-- Legend Pills -->
        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold shrink-0">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
            <span class="w-2.5 h-2.5 rounded-xs bg-indigo-500"></span>
            {{ $t('dashboard.daily_income_legend') }}
          </span>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
            <span class="w-2.5 h-2.5 rounded-xs bg-emerald-500"></span>
            {{ $t('dashboard.daily_profit_legend') }}
          </span>
        </div>
      </div>
    </template>

    <div v-if="!byDate || byDate.length === 0" class="py-16 flex flex-col items-center justify-center text-center gap-2">
      <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <UIcon name="i-heroicons-chart-bar" class="w-6 h-6" />
      </div>
      <p class="text-sm font-semibold text-slate-500 dark:text-slate-400">
        {{ $t('dashboard.no_daily_data') }}
      </p>
    </div>

    <div v-else class="space-y-5">
      <!-- 4-Stat Responsive Summary Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div class="p-3 sm:p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800">
          <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
            {{ $t('dashboard.total_income_header') }}
          </p>
          <p class="text-base sm:text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums truncate">
            ฿{{ formatFullVal(totalIncome) }}
          </p>
        </div>

        <div class="p-3 sm:p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800">
          <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
            {{ $t('dashboard.total_profit_header') }}
          </p>
          <p class="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums truncate">
            ฿{{ formatFullVal(totalProfit) }}
          </p>
        </div>

        <div class="p-3 sm:p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800">
          <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
            {{ $t('dashboard.profit_margin_header') }}
          </p>
          <p
            class="text-base sm:text-lg font-extrabold mt-1 tabular-nums truncate"
            :class="overallMarginPct >= 30 ? 'text-emerald-600 dark:text-emerald-400' : overallMarginPct > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'"
          >
            {{ overallMarginPct.toFixed(1) }}%
          </p>
        </div>

        <div class="p-3 sm:p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/45 border border-slate-200/70 dark:border-slate-800">
          <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
            {{ $t('dashboard.orders_executed_header') }}
          </p>
          <p class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums truncate">
            {{ totalOrders }}
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">{{ $t('dashboard.orders_unit') }}</span>
          </p>
        </div>
      </div>

      <!-- Responsive Distortion-Free SVG Chart Viewport -->
      <div ref="chartViewportRef" class="relative w-full min-w-0">
        <div
          v-if="needsHorizontalScroll"
          class="flex items-center justify-end gap-1 text-[11px] font-medium text-slate-400 mb-1.5"
        >
          <UIcon name="i-heroicons-arrows-right-left" class="w-3.5 h-3.5" />
          <span>{{ $t('dashboard.swipe_to_explore') }}</span>
        </div>

        <div class="w-full" :class="needsHorizontalScroll ? 'overflow-x-auto pb-1' : 'overflow-x-hidden'">
          <div :style="needsHorizontalScroll ? { width: `${svgWidth}px` } : undefined" class="w-full">
            <svg
              class="block w-full h-[268px] select-none"
              :viewBox="`0 0 ${svgWidth} 268`"
              preserveAspectRatio="xMidYMid meet"
              @mouseleave="hoveredIdx = null"
            >
              <defs>
                <linearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#6366f1" />
                  <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.88" />
                </linearGradient>
                <linearGradient id="profitBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#10b981" />
                  <stop offset="100%" stop-color="#059669" stop-opacity="0.88" />
                </linearGradient>
              </defs>

              <!-- Top-Left Y-Axis Unit Label -->
              <text
                x="12"
                y="16"
                text-anchor="start"
                class="fill-slate-400 dark:fill-slate-500 font-sans text-[10px] font-bold uppercase tracking-wider"
              >
                {{ $t('dashboard.revenue_in_thb') }}
              </text>

              <!-- Horizontal Y-Axis Gridlines & Labels -->
              <g v-for="(tick, tIdx) in yTicks" :key="tIdx">
                <line
                  :x1="plotLeft"
                  :y1="tick.y"
                  :x2="plotRight"
                  :y2="tick.y"
                  class="stroke-slate-200/75 dark:stroke-slate-800/80"
                  stroke-dasharray="4 4"
                  stroke-width="1"
                />
                <text
                  :x="plotLeft - 10"
                  :y="tick.y + 4"
                  text-anchor="end"
                  class="fill-slate-500 dark:fill-slate-400 font-mono text-[10px] font-semibold"
                >
                  {{ tick.label }}
                </text>
              </g>

              <!-- Baseline Axis Line -->
              <line
                :x1="plotLeft"
                y1="220"
                :x2="plotRight"
                y2="220"
                class="stroke-slate-300 dark:stroke-slate-700"
                stroke-width="1.25"
              />

              <!-- Grouped Daily Bars -->
              <g
                v-for="(group, idx) in barGroups"
                :key="idx"
                class="cursor-pointer"
                @mouseenter="hoveredIdx = idx"
                @touchstart.passive="hoveredIdx = idx"
                @click="hoveredIdx = hoveredIdx === idx ? null : idx"
              >
                <!-- Interactive Column Highlight -->
                <rect
                  :x="group.groupCenterX - group.groupWidth / 2"
                  y="28"
                  :width="group.groupWidth"
                  height="192"
                  rx="8"
                  :class="hoveredIdx === idx
                    ? 'fill-indigo-500/10 dark:fill-indigo-400/12'
                    : 'fill-transparent'"
                />

                <!-- Income Bar (Rounded Top) -->
                <path
                  :d="roundedTopBarPath(group.xIncome, group.yIncome, group.barWidth, group.hIncome, 4)"
                  fill="url(#incomeBarGrad)"
                  :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.5 : 1"
                  class="transition-opacity duration-150"
                />

                <!-- Always-Visible Value Label above Income Bar -->
                <text
                  v-if="group.item.net_revenue > 0"
                  :x="group.xIncome + group.barWidth / 2"
                  :y="group.incomeLabelY"
                  text-anchor="middle"
                  paint-order="stroke"
                  stroke-linejoin="round"
                  :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                  class="pointer-events-none fill-indigo-600 dark:fill-indigo-400 stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-bold transition-opacity duration-150"
                >
                  {{ formatValCompact(group.item.net_revenue) }}
                </text>

                <!-- Profit Bar (Rounded Top) -->
                <path
                  :d="roundedTopBarPath(group.xProfit, group.yProfit, group.barWidth, group.hProfit, 4)"
                  fill="url(#profitBarGrad)"
                  :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.5 : 1"
                  class="transition-opacity duration-150"
                />

                <!-- Always-Visible Value Label above Profit Bar -->
                <text
                  v-if="group.item.total_profit > 0"
                  :x="group.xProfit + group.barWidth / 2"
                  :y="group.profitLabelY"
                  text-anchor="middle"
                  paint-order="stroke"
                  stroke-linejoin="round"
                  :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                  class="pointer-events-none fill-emerald-600 dark:fill-emerald-400 stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-bold transition-opacity duration-150"
                >
                  {{ formatValCompact(group.item.total_profit) }}
                </text>

                <!-- Day-Only X-Axis Label -->
                <text
                  :x="group.groupCenterX"
                  y="246"
                  text-anchor="middle"
                  :class="hoveredIdx === idx
                    ? 'fill-indigo-600 dark:fill-indigo-400 font-extrabold'
                    : 'fill-slate-600 dark:fill-slate-300 font-bold'"
                  class="font-sans text-[11px] transition-colors"
                >
                  {{ formatDateLabel(group.date) }}
                </text>
              </g>
            </svg>
          </div>
        </div>

        <!-- Edge-Clamped Interactive Detail Callout Card -->
        <div
          v-if="hoveredGroup"
          class="mt-3 sm:mt-0 sm:absolute sm:z-20 sm:pointer-events-none bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 rounded-xl shadow-lg border border-slate-200/90 dark:border-slate-700/90 space-y-2 text-xs transition-all sm:min-w-[235px]"
          :style="tooltipStyle"
        >
          <div class="font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 flex items-center justify-between gap-3">
            <span>{{ hoveredGroup.date }}</span>
            <span class="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-mono text-[11px]">
              {{ hoveredGroup.item.total_orders }} {{ $t('dashboard.orders_unit') }}
            </span>
          </div>
          <div class="space-y-1">
            <div class="flex items-center justify-between gap-4 font-semibold">
              <span class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span class="w-2 h-2 rounded-xs bg-indigo-500"></span>
                {{ $t('dashboard.daily_income_legend') }}
              </span>
              <span class="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                ฿{{ formatFullVal(hoveredGroup.item.net_revenue) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-4 font-semibold">
              <span class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span class="w-2 h-2 rounded-xs bg-emerald-500"></span>
                {{ $t('dashboard.daily_profit_legend') }}
              </span>
              <span class="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                ฿{{ formatFullVal(hoveredGroup.item.total_profit) }}
              </span>
            </div>
          </div>
          <div class="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span>{{ $t('dashboard.cost_prefix') }} ฿{{ formatFullVal(hoveredGroup.item.total_cost) }}</span>
            <span class="font-bold text-slate-700 dark:text-slate-200">{{ calculateMargin(hoveredGroup.item) }}%</span>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '#imports'
import type { FinancialByDate } from '../types'
import {
  calculateProfitMarginPct,
  computeResponsiveChartDimensions,
  formatCompactChartValue,
  formatDailyChartDayLabel,
  formatDailyChartMonthTitle,
  formatDecimalNumber,
  resolveBarPairLabelPositions
} from '../composables/useDashboardEngine'

const props = defineProps<{
  byDate: FinancialByDate[]
}>()

const { locale } = useI18n()
const hoveredIdx = ref<number | null>(null)
const chartViewportRef = ref<HTMLElement | null>(null)
const containerWidth = ref<number>(0)

let resizeObserver: ResizeObserver | null = null

const detachObserver = () => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
}

const updateContainerWidth = () => {
  if (chartViewportRef.value) {
    const measured = Math.floor(chartViewportRef.value.clientWidth)
    if (measured > 0) {
      containerWidth.value = measured
    }
  }
}

watch(
  chartViewportRef,
  (el) => {
    detachObserver()
    if (!el) return
    updateContainerWidth()
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (entry && entry.contentRect.width > 0) {
          containerWidth.value = Math.floor(entry.contentRect.width)
        }
      })
      resizeObserver.observe(el)
    }
  },
  { flush: 'post' }
)

onMounted(() => {
  updateContainerWidth()
  if (typeof ResizeObserver === 'undefined' && typeof window !== 'undefined') {
    window.addEventListener('resize', updateContainerWidth)
  }
})

onBeforeUnmount(() => {
  detachObserver()
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', updateContainerWidth)
  }
})

const plotLeft = 58
const plotRightPad = 18
const chartDimensions = computed(() =>
  computeResponsiveChartDimensions(containerWidth.value, props.byDate?.length || 0, {
    minItemWidth: 28,
    horizontalChrome: plotLeft + plotRightPad,
    fallbackWidth: 960,
    minSvgWidth: 320
  })
)
const svgWidth = computed(() => chartDimensions.value.svgWidth)
const needsHorizontalScroll = computed(() => chartDimensions.value.needsHorizontalScroll)
const plotRight = computed(() => svgWidth.value - plotRightPad)

const chartMonthLabel = computed(() => {
  const dates = (props.byDate || []).map(item => item.date)
  return formatDailyChartMonthTitle(dates, locale.value)
})

const totalIncome = computed(() => {
  return (props.byDate || []).reduce((acc, i) => acc + i.net_revenue, 0)
})

const totalProfit = computed(() => {
  return (props.byDate || []).reduce((acc, i) => acc + i.total_profit, 0)
})

const totalOrders = computed(() => {
  return (props.byDate || []).reduce((acc, i) => acc + i.total_orders, 0)
})

const overallMarginPct = computed(() => {
  return calculateProfitMarginPct(totalIncome.value, totalProfit.value)
})

const roundedMaxVal = computed(() => {
  if (!props.byDate || props.byDate.length === 0) return 30000
  const maxInDate = Math.max(...props.byDate.map(d => Math.max(d.net_revenue, d.total_profit)))
  if (maxInDate <= 0) return 30000
  const target = maxInDate * 1.24
  const magnitude = Math.pow(10, Math.floor(Math.log10(target)))
  return Math.ceil(target / (magnitude / 2)) * (magnitude / 2)
})

const yTicks = computed(() => {
  const count = 4
  const max = roundedMaxVal.value
  const ticks = []
  for (let i = 0; i <= count; i++) {
    const val = (max / count) * i
    const y = 220 - (val / max) * 182
    ticks.push({
      val,
      y,
      label: formatValCompactAxis(val)
    })
  }
  return ticks.reverse()
})

const barGroups = computed(() => {
  if (!props.byDate || props.byDate.length === 0) return []
  const chartWidth = plotRight.value - plotLeft
  const count = props.byDate.length
  const groupWidth = chartWidth / count
  const barWidth = Math.min(Math.max(groupWidth * 0.3, 8), 26)
  const gap = Math.min(4, Math.max(2, barWidth * 0.18))

  return props.byDate.map((item, i) => {
    const groupCenterX = plotLeft + i * groupWidth + groupWidth / 2
    const xIncome = groupCenterX - barWidth - gap / 2
    const xProfit = groupCenterX + gap / 2

    const hIncome = item.net_revenue > 0 ? Math.max((item.net_revenue / roundedMaxVal.value) * 182, 4) : 0
    const yIncome = 220 - hIncome

    const hProfit = item.total_profit > 0 ? Math.max((item.total_profit / roundedMaxVal.value) * 182, 4) : 0
    const yProfit = 220 - hProfit

    const { incomeLabelY, profitLabelY } = resolveBarPairLabelPositions(
      yIncome,
      yProfit,
      item.net_revenue > 0,
      item.total_profit > 0,
      barWidth + gap
    )

    return {
      date: item.date,
      groupCenterX,
      groupWidth,
      xIncome,
      yIncome,
      hIncome,
      incomeLabelY,
      xProfit,
      yProfit,
      hProfit,
      profitLabelY,
      barWidth,
      item
    }
  })
})

const hoveredGroup = computed(() => {
  if (hoveredIdx.value === null || !barGroups.value[hoveredIdx.value]) return null
  return barGroups.value[hoveredIdx.value]
})

const tooltipStyle = computed(() => {
  if (!hoveredGroup.value) return {}
  const leftPct = (hoveredGroup.value.groupCenterX / svgWidth.value) * 100
  return {
    left: `${Math.min(Math.max(leftPct, 18), 80)}%`,
    top: '8px',
    transform: 'translateX(-50%)'
  }
})

const roundedTopBarPath = (x: number, y: number, w: number, h: number, r: number): string => {
  if (h <= 0) return ''
  const radius = Math.min(r, w / 2, h)
  return [
    `M ${x} ${y + h}`,
    `L ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + w - radius} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `L ${x + w} ${y + h}`,
    'Z'
  ].join(' ')
}

const calculateMargin = (item: FinancialByDate) => {
  return calculateProfitMarginPct(item.net_revenue, item.total_profit).toFixed(1)
}

const formatDateLabel = (dateStr: string) => {
  return formatDailyChartDayLabel(dateStr)
}

const formatValCompact = (val: number) => {
  return formatCompactChartValue(val)
}

const formatValCompactAxis = (val: number) => {
  return formatCompactChartValue(val)
}

const formatFullVal = (val: number) => {
  return formatDecimalNumber(val)
}
</script>
