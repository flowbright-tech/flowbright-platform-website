<template>
  <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-6' } }">
    <template #header>
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-chart-bar-square" class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
              {{ chartTitle }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ chartSubtitle }}
            </p>
          </div>
        </div>

        <!-- Dynamic Legend Swatches -->
        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold shrink-0">
          <span
            v-for="item in legendItems"
            :key="item.label"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70"
          >
            <span v-if="item.kind === 'bar'" class="w-2.5 h-2.5 rounded-xs" :class="item.colorClass" />
            <span v-else class="w-3.5 h-0.5 border-t-2 border-dashed" :class="item.colorClass" />
            <span>{{ item.label }}</span>
          </span>
        </div>
      </div>
    </template>

    <div v-if="chartGroups.length === 0" class="py-16 flex flex-col items-center justify-center text-center gap-2">
      <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <UIcon name="i-heroicons-chart-bar" class="w-6 h-6" />
      </div>
      <p class="text-sm font-semibold text-slate-500 dark:text-slate-400">
        {{ $t('insight_dashboard.no_data') }}
      </p>
    </div>

    <div v-else ref="chartViewportRef" class="relative w-full min-w-0">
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
            class="block w-full h-[290px] select-none"
            :viewBox="`0 0 ${svgWidth} 290`"
            preserveAspectRatio="xMidYMid meet"
            @mouseleave="hoveredIdx = null"
          >
            <defs>
              <linearGradient id="insightIndigoGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#6366f1" />
                <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.88" />
              </linearGradient>
              <linearGradient id="insightEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#10b981" />
                <stop offset="100%" stop-color="#059669" stop-opacity="0.88" />
              </linearGradient>
              <linearGradient id="insightCompareGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.85" />
                <stop offset="100%" stop-color="#64748b" stop-opacity="0.65" />
              </linearGradient>
            </defs>

            <!-- Top-Left Y-Axis Unit Label -->
            <text
              x="12"
              y="18"
              text-anchor="start"
              class="fill-slate-400 dark:fill-slate-500 font-sans text-[10px] font-bold uppercase tracking-wider"
            >
              {{ $t('dashboard.revenue_in_thb') }}
            </text>

            <!-- Horizontal Gridlines & Y-Axis Ticks -->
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

            <!-- Baseline Axis -->
            <line
              :x1="plotLeft"
              :y1="baselineY"
              :x2="plotRight"
              :y2="baselineY"
              class="stroke-slate-300 dark:stroke-slate-700"
              stroke-width="1.25"
            />

            <!-- Grouped Comparison Bars -->
            <g
              v-for="(grp, idx) in chartGroups"
              :key="grp.key"
              class="cursor-pointer"
              @mouseenter="hoveredIdx = idx"
              @touchstart.passive="hoveredIdx = idx"
              @click="handleGroupClick(grp, idx)"
            >
              <!-- Hover / Selected Column Backdrop -->
              <rect
                :x="grp.centerX - grp.groupWidth / 2"
                y="30"
                :width="grp.groupWidth"
                :height="baselineY - 30"
                rx="8"
                :class="grp.isSelected
                  ? 'fill-indigo-500/15 dark:fill-indigo-400/18 stroke-indigo-500/40 stroke-1'
                  : hoveredIdx === idx
                    ? 'fill-indigo-500/10 dark:fill-indigo-400/12'
                    : 'fill-transparent'"
              />

              <!-- Primary Bar (Left) -->
              <path
                v-if="grp.hPrimary > 0"
                :d="roundedTopBarPath(grp.xPrimary, grp.yPrimary, grp.barWidth, grp.hPrimary, 4)"
                :fill="grp.primaryFill"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                class="transition-opacity duration-150"
              />
              <text
                v-if="grp.primaryVal > 0"
                :x="grp.xPrimary + grp.barWidth / 2"
                :y="grp.primaryLabelY"
                text-anchor="middle"
                paint-order="stroke"
                stroke-linejoin="round"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                class="pointer-events-none stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-bold transition-opacity duration-150"
                :class="grp.primaryTextClass"
              >
                {{ formatInsightCompact(grp.primaryVal) }}
              </text>

              <!-- Secondary Bar (Right) -->
              <path
                v-if="grp.hSecondary > 0"
                :d="roundedTopBarPath(grp.xSecondary, grp.ySecondary, grp.barWidth, grp.hSecondary, 4)"
                :fill="grp.secondaryFill"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                class="transition-opacity duration-150"
              />
              <text
                v-if="grp.secondaryVal > 0"
                :x="grp.xSecondary + grp.barWidth / 2"
                :y="grp.secondaryLabelY"
                text-anchor="middle"
                paint-order="stroke"
                stroke-linejoin="round"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.45 : 1"
                class="pointer-events-none stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-bold transition-opacity duration-150"
                :class="grp.secondaryTextClass"
              >
                {{ formatInsightCompact(grp.secondaryVal) }}
              </text>

              <!-- X-Axis Period Label (Readable Jan-Dec or Year) -->
              <text
                :x="grp.centerX"
                :y="baselineY + 24"
                text-anchor="middle"
                class="font-sans text-[11px] transition-colors"
                :class="grp.isSelected || hoveredIdx === idx
                  ? 'fill-indigo-600 dark:fill-indigo-400 font-extrabold'
                  : 'fill-slate-600 dark:fill-slate-300 font-bold'"
              >
                {{ grp.label }}
              </text>

              <!-- Subtle Growth Sub-Label under X-Axis (Month single-metric or Year YoY) -->
              <text
                v-if="grp.growthLabel"
                :x="grp.centerX"
                :y="baselineY + 40"
                text-anchor="middle"
                class="font-mono text-[9.5px] font-bold"
                :class="grp.growthPositive ? 'fill-emerald-600 dark:fill-emerald-400' : grp.growthNegative ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-400'"
              >
                {{ grp.growthLabel }}
              </text>
            </g>

            <!-- Baseline Overlay Curve (When Month Mode + Both Lens) -->
            <template v-if="showBaselineOverlayLine && baselineLinePath">
              <path
                :d="baselineLinePath"
                fill="none"
                class="stroke-slate-500/80 dark:stroke-slate-400/85 pointer-events-none"
                stroke-width="2.25"
                stroke-dasharray="5 4"
                stroke-linecap="round"
              />
              <circle
                v-for="(grp, idx) in chartGroups"
                :key="`base-dot-${grp.key}`"
                :cx="grp.centerX"
                :cy="grp.yBaselineOverlay"
                :r="hoveredIdx === idx ? 5 : 3.5"
                class="fill-white dark:fill-slate-900 stroke-slate-500 dark:stroke-slate-300 stroke-2 pointer-events-none transition-all"
              />
            </template>
          </svg>
        </div>
      </div>

      <!-- Rich Side-by-Side Detail Tooltip -->
      <div
        v-if="hoveredGroup"
        class="mt-3 sm:mt-0 sm:absolute sm:z-20 sm:pointer-events-none bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 rounded-xl shadow-xl border border-slate-200/90 dark:border-slate-700/90 space-y-2 text-xs sm:min-w-[265px]"
        :style="tooltipStyle"
      >
        <div class="font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 flex items-center justify-between gap-3">
          <span>{{ hoveredGroup.tooltipTitle }}</span>
          <span class="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-mono text-[11px]">
            {{ hoveredGroup.orders }} {{ $t('dashboard.orders_unit') }}
          </span>
        </div>

        <!-- Month Comparison Detail -->
        <template v-if="insight.group_by === 'month' && hoveredGroup.monthRow">
          <div class="space-y-1.5 tabular-nums">
            <div class="flex items-center justify-between gap-3">
              <span class="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-xs bg-indigo-500" />
                {{ insight.year }} {{ $t('insight_dashboard.lens_income') }}
              </span>
              <span class="font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                ฿{{ formatInsightNumber(hoveredGroup.monthRow.current.income) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 text-[11px]">
              <span class="text-slate-500 dark:text-slate-400 pl-3.5">
                {{ insight.compare_year }} {{ $t('insight_dashboard.lens_income') }}
              </span>
              <span class="font-mono text-slate-600 dark:text-slate-300">
                ฿{{ formatInsightNumber(hoveredGroup.monthRow.compare.income) }}
                <strong
                  class="ml-1"
                  :class="hoveredGroup.monthRow.delta.income_growth_pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
                >
                  ({{ formatInsightGrowth(hoveredGroup.monthRow.delta.income_growth_pct) }})
                </strong>
              </span>
            </div>

            <div class="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
              <span class="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-xs bg-emerald-500" />
                {{ insight.year }} {{ $t('insight_dashboard.lens_profit') }}
              </span>
              <span class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                ฿{{ formatInsightNumber(hoveredGroup.monthRow.current.profit) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 text-[11px]">
              <span class="text-slate-500 dark:text-slate-400 pl-3.5">
                {{ insight.compare_year }} {{ $t('insight_dashboard.lens_profit') }}
              </span>
              <span class="font-mono text-slate-600 dark:text-slate-300">
                ฿{{ formatInsightNumber(hoveredGroup.monthRow.compare.profit) }}
                <strong
                  class="ml-1"
                  :class="hoveredGroup.monthRow.delta.profit_growth_pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
                >
                  ({{ formatInsightGrowth(hoveredGroup.monthRow.delta.profit_growth_pct) }})
                </strong>
              </span>
            </div>

            <div class="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span>{{ $t('dashboard.cost_prefix') }} ฿{{ formatInsightNumber(hoveredGroup.monthRow.current.total_cost) }}</span>
              <span class="font-bold text-slate-700 dark:text-slate-200">
                {{ $t('insight_dashboard.margin_label') }}: {{ hoveredGroup.monthRow.current.profit_margin_pct.toFixed(1) }}%
              </span>
            </div>
          </div>
        </template>

        <!-- Year YoY Detail -->
        <template v-else-if="hoveredGroup.yearRow">
          <div class="space-y-1.5 tabular-nums">
            <div class="flex items-center justify-between gap-3">
              <span class="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-xs bg-indigo-500" />
                {{ $t('insight_dashboard.lens_income') }}
              </span>
              <span class="font-mono font-extrabold text-indigo-600 dark:text-indigo-400">
                ฿{{ formatInsightNumber(hoveredGroup.yearRow.metrics.income) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3">
              <span class="text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-xs bg-emerald-500" />
                {{ $t('insight_dashboard.lens_profit') }}
              </span>
              <span class="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                ฿{{ formatInsightNumber(hoveredGroup.yearRow.metrics.profit) }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              <span>{{ $t('dashboard.cost_prefix') }} ฿{{ formatInsightNumber(hoveredGroup.yearRow.metrics.total_cost) }}</span>
              <span class="font-bold text-slate-700 dark:text-slate-200">
                {{ $t('insight_dashboard.margin_label') }}: {{ hoveredGroup.yearRow.metrics.profit_margin_pct.toFixed(1) }}%
              </span>
            </div>
            <div
              v-if="hoveredGroup.yearRow.yoy_delta"
              class="pt-1 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-[11px] font-mono"
            >
              <span class="text-slate-500 dark:text-slate-400">{{ $t('insight_dashboard.yoy_growth') }}</span>
              <span>
                <strong :class="hoveredGroup.yearRow.yoy_delta.income_growth_pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">
                  {{ formatInsightGrowth(hoveredGroup.yearRow.yoy_delta.income_growth_pct) }}
                </strong>
                <span class="text-slate-400 mx-1">/</span>
                <strong :class="hoveredGroup.yearRow.yoy_delta.profit_growth_pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">
                  {{ formatInsightGrowth(hoveredGroup.yearRow.yoy_delta.profit_growth_pct) }}
                </strong>
              </span>
            </div>
          </div>
        </template>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '#imports'
import type {
  DashboardInsight,
  InsightMetricLens,
  InsightMonthlyComparison,
  InsightYearlyComparison
} from '../types'
import {
  formatInsightCompact,
  formatInsightGrowth,
  formatInsightMonthShort,
  formatInsightNumber
} from '../composables/useInsightDashboardEngine'
import {
  computeResponsiveChartDimensions,
  resolveBarPairLabelPositions
} from '../../dashboard/composables/useDashboardEngine'

const props = withDefaults(defineProps<{
  insight: DashboardInsight
  metricLens: InsightMetricLens
  selectedMonth?: number
}>(), {
  selectedMonth: 0
})

const emit = defineEmits<{
  (e: 'select-month', month: number): void
}>()

const { t } = useI18n()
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
const baselineY = 230
const plotHeight = 188

const showBaselineOverlayLine = computed(
  () => props.insight.group_by === 'month' && props.metricLens === 'both'
)

const chartTitle = computed(() => {
  if (props.insight.group_by === 'year') {
    return t('insight_dashboard.chart_title_year')
  }
  return t('insight_dashboard.chart_title_month', {
    year: props.insight.year,
    compareYear: props.insight.compare_year
  })
})

const chartSubtitle = computed(() => {
  if (props.insight.group_by === 'year') {
    return t('insight_dashboard.chart_subtitle_year')
  }
  if (props.metricLens === 'income') {
    return t('insight_dashboard.chart_subtitle_month_income', {
      year: props.insight.year,
      compareYear: props.insight.compare_year
    })
  }
  if (props.metricLens === 'profit') {
    return t('insight_dashboard.chart_subtitle_month_profit', {
      year: props.insight.year,
      compareYear: props.insight.compare_year
    })
  }
  return t('insight_dashboard.chart_subtitle_month_both', {
    year: props.insight.year,
    compareYear: props.insight.compare_year
  })
})

const legendItems = computed(() => {
  if (props.insight.group_by === 'year') {
    const items: Array<{ label: string; kind: 'bar' | 'line'; colorClass: string }> = []
    if (props.metricLens !== 'profit') {
      items.push({ label: t('insight_dashboard.lens_income'), kind: 'bar', colorClass: 'bg-indigo-500' })
    }
    if (props.metricLens !== 'income') {
      items.push({ label: t('insight_dashboard.lens_profit'), kind: 'bar', colorClass: 'bg-emerald-500' })
    }
    return items
  }

  if (props.metricLens === 'income') {
    return [
      { label: `${props.insight.year} ${t('insight_dashboard.lens_income')}`, kind: 'bar', colorClass: 'bg-indigo-500' },
      { label: `${props.insight.compare_year} ${t('insight_dashboard.lens_income')}`, kind: 'bar', colorClass: 'bg-slate-400' }
    ]
  }
  if (props.metricLens === 'profit') {
    return [
      { label: `${props.insight.year} ${t('insight_dashboard.lens_profit')}`, kind: 'bar', colorClass: 'bg-emerald-500' },
      { label: `${props.insight.compare_year} ${t('insight_dashboard.lens_profit')}`, kind: 'bar', colorClass: 'bg-slate-400' }
    ]
  }
  return [
    { label: `${props.insight.year} ${t('insight_dashboard.lens_income')}`, kind: 'bar', colorClass: 'bg-indigo-500' },
    { label: `${props.insight.year} ${t('insight_dashboard.lens_profit')}`, kind: 'bar', colorClass: 'bg-emerald-500' },
    { label: `${props.insight.compare_year} ${t('insight_dashboard.lens_income')}`, kind: 'line', colorClass: 'border-slate-500 dark:border-slate-400' }
  ]
})

const rawCount = computed(() => {
  if (props.insight.group_by === 'year') {
    return props.insight.by_year?.length || 0
  }
  return props.insight.by_month?.length || 0
})

const chartDimensions = computed(() =>
  computeResponsiveChartDimensions(containerWidth.value, rawCount.value, {
    minItemWidth: 46,
    horizontalChrome: plotLeft + plotRightPad,
    fallbackWidth: 960,
    minSvgWidth: 320
  })
)
const svgWidth = computed(() => chartDimensions.value.svgWidth)
const needsHorizontalScroll = computed(() => chartDimensions.value.needsHorizontalScroll)
const plotRight = computed(() => svgWidth.value - plotRightPad)

const roundedMaxVal = computed(() => {
  let maxVal = 0
  if (props.insight.group_by === 'year') {
    for (const row of props.insight.by_year || []) {
      if (props.metricLens !== 'profit') maxVal = Math.max(maxVal, row.metrics.income)
      if (props.metricLens !== 'income') maxVal = Math.max(maxVal, row.metrics.profit)
    }
  } else {
    for (const row of props.insight.by_month || []) {
      if (props.metricLens === 'income') {
        maxVal = Math.max(maxVal, row.current.income, row.compare.income)
      } else if (props.metricLens === 'profit') {
        maxVal = Math.max(maxVal, row.current.profit, row.compare.profit)
      } else {
        maxVal = Math.max(maxVal, row.current.income, row.current.profit, row.compare.income)
      }
    }
  }

  if (maxVal <= 0) return 10000
  const target = maxVal * 1.24
  const magnitude = Math.pow(10, Math.floor(Math.log10(target)))
  return Math.ceil(target / (magnitude / 2)) * (magnitude / 2)
})

const yTicks = computed(() => {
  const count = 4
  const max = roundedMaxVal.value
  const ticks = []
  for (let i = 0; i <= count; i++) {
    const val = (max / count) * i
    const y = baselineY - (val / max) * plotHeight
    ticks.push({ val, y, label: formatInsightCompact(val) })
  }
  return ticks.reverse()
})

interface RenderedGroup {
  key: string
  label: string
  tooltipTitle: string
  orders: number
  centerX: number
  groupWidth: number
  barWidth: number
  xPrimary: number
  yPrimary: number
  hPrimary: number
  primaryLabelY: number
  primaryVal: number
  primaryFill: string
  primaryTextClass: string
  xSecondary: number
  ySecondary: number
  hSecondary: number
  secondaryLabelY: number
  secondaryVal: number
  secondaryFill: string
  secondaryTextClass: string
  yBaselineOverlay: number
  growthLabel: string
  growthPositive: boolean
  growthNegative: boolean
  isSelected: boolean
  monthRow?: InsightMonthlyComparison
  yearRow?: InsightYearlyComparison
}

const handleGroupClick = (grp: RenderedGroup, idx: number) => {
  if (props.insight.group_by === 'month' && grp.monthRow) {
    const targetMonth = props.selectedMonth === grp.monthRow.month ? 0 : grp.monthRow.month
    emit('select-month', targetMonth)
  } else {
    hoveredIdx.value = hoveredIdx.value === idx ? null : idx
  }
}

const chartGroups = computed<RenderedGroup[]>(() => {
  const chartWidth = plotRight.value - plotLeft
  const max = roundedMaxVal.value

  if (props.insight.group_by === 'year') {
    const rows = props.insight.by_year || []
    if (rows.length === 0) return []
    const groupWidth = chartWidth / rows.length
    const isSingle = props.metricLens !== 'both'
    const barWidth = isSingle
      ? Math.min(Math.max(groupWidth * 0.34, 18), 44)
      : Math.min(Math.max(groupWidth * 0.28, 12), 34)
    const gap = 5

    return rows.map((row, i) => {
      const centerX = plotLeft + i * groupWidth + groupWidth / 2
      const primaryVal = props.metricLens === 'profit' ? row.metrics.profit : row.metrics.income
      const secondaryVal = props.metricLens === 'both' ? row.metrics.profit : 0

      const hPrimary = primaryVal > 0 ? Math.max((primaryVal / max) * plotHeight, 4) : 0
      const hSecondary = secondaryVal > 0 ? Math.max((secondaryVal / max) * plotHeight, 4) : 0

      const xPrimary = isSingle ? centerX - barWidth / 2 : centerX - barWidth - gap / 2
      const xSecondary = centerX + gap / 2
      const yPrimary = baselineY - hPrimary
      const ySecondary = baselineY - hSecondary
      const { incomeLabelY: primaryLabelY, profitLabelY: secondaryLabelY } = resolveBarPairLabelPositions(
        yPrimary,
        ySecondary,
        primaryVal > 0,
        secondaryVal > 0,
        barWidth + gap
      )

      const growthPct = props.metricLens === 'profit'
        ? row.yoy_delta?.profit_growth_pct
        : row.yoy_delta?.income_growth_pct

      return {
        key: `year-${row.year}`,
        label: String(row.year),
        tooltipTitle: `${t('insight_dashboard.year_label')} ${row.year}`,
        orders: row.metrics.total_orders,
        centerX,
        groupWidth,
        barWidth,
        xPrimary,
        yPrimary,
        hPrimary,
        primaryLabelY,
        primaryVal,
        primaryFill: props.metricLens === 'profit' ? 'url(#insightEmeraldGrad)' : 'url(#insightIndigoGrad)',
        primaryTextClass: props.metricLens === 'profit' ? 'fill-emerald-600 dark:fill-emerald-400' : 'fill-indigo-600 dark:fill-indigo-400',
        xSecondary,
        ySecondary,
        hSecondary,
        secondaryLabelY,
        secondaryVal,
        secondaryFill: 'url(#insightEmeraldGrad)',
        secondaryTextClass: 'fill-emerald-600 dark:fill-emerald-400',
        yBaselineOverlay: baselineY,
        growthLabel: growthPct !== undefined && growthPct !== null ? formatInsightGrowth(growthPct) : '',
        growthPositive: (growthPct ?? 0) > 0,
        growthNegative: (growthPct ?? 0) < 0,
        isSelected: false,
        yearRow: row
      }
    })
  }

  const rows = props.insight.by_month || []
  if (rows.length === 0) return []
  const groupWidth = chartWidth / rows.length
  const barWidth = Math.min(Math.max(groupWidth * 0.3, 10), 24)
  const gap = 3

  return rows.map((row, i) => {
    const centerX = plotLeft + i * groupWidth + groupWidth / 2
    let primaryVal = row.current.income
    let secondaryVal = row.current.profit
    let primaryFill = 'url(#insightIndigoGrad)'
    let secondaryFill = 'url(#insightEmeraldGrad)'
    let primaryTextClass = 'fill-indigo-600 dark:fill-indigo-400'
    let secondaryTextClass = 'fill-emerald-600 dark:fill-emerald-400'
    let growthPct: number | null = null

    if (props.metricLens === 'income') {
      primaryVal = row.current.income
      secondaryVal = row.compare.income
      primaryFill = 'url(#insightIndigoGrad)'
      secondaryFill = 'url(#insightCompareGrad)'
      primaryTextClass = 'fill-indigo-600 dark:fill-indigo-400'
      secondaryTextClass = 'fill-slate-500 dark:fill-slate-400'
      growthPct = row.current.income > 0 || row.compare.income > 0 ? row.delta.income_growth_pct : null
    } else if (props.metricLens === 'profit') {
      primaryVal = row.current.profit
      secondaryVal = row.compare.profit
      primaryFill = 'url(#insightEmeraldGrad)'
      secondaryFill = 'url(#insightCompareGrad)'
      primaryTextClass = 'fill-emerald-600 dark:fill-emerald-400'
      secondaryTextClass = 'fill-slate-500 dark:fill-slate-400'
      growthPct = row.current.profit > 0 || row.compare.profit > 0 ? row.delta.profit_growth_pct : null
    }

    const hPrimary = primaryVal > 0 ? Math.max((primaryVal / max) * plotHeight, 4) : 0
    const hSecondary = secondaryVal > 0 ? Math.max((secondaryVal / max) * plotHeight, 4) : 0
    const yPrimary = baselineY - hPrimary
    const ySecondary = baselineY - hSecondary
    const yBaselineOverlay = baselineY - (Math.max(0, row.compare.income) / max) * plotHeight
    const { incomeLabelY: primaryLabelY, profitLabelY: secondaryLabelY } = resolveBarPairLabelPositions(
      yPrimary,
      ySecondary,
      primaryVal > 0,
      secondaryVal > 0,
      barWidth + gap
    )
    const readableMonth = formatInsightMonthShort(row.month || row.month_label)

    return {
      key: `month-${row.month}`,
      label: readableMonth,
      tooltipTitle: `${readableMonth} (${props.insight.year} vs ${props.insight.compare_year})`,
      orders: row.current.total_orders,
      centerX,
      groupWidth,
      barWidth,
      xPrimary: centerX - barWidth - gap / 2,
      yPrimary,
      hPrimary,
      primaryLabelY,
      primaryVal,
      primaryFill,
      primaryTextClass,
      xSecondary: centerX + gap / 2,
      ySecondary,
      hSecondary,
      secondaryLabelY,
      secondaryVal,
      secondaryFill,
      secondaryTextClass,
      yBaselineOverlay,
      growthLabel: growthPct !== null ? formatInsightGrowth(growthPct) : '',
      growthPositive: (growthPct ?? 0) > 0,
      growthNegative: (growthPct ?? 0) < 0,
      isSelected: props.selectedMonth === row.month,
      monthRow: row
    }
  })
})

const baselineLinePath = computed(() => {
  if (!showBaselineOverlayLine.value || chartGroups.value.length < 2) return ''
  const pts = chartGroups.value.map(g => ({ x: g.centerX, y: g.yBaselineOverlay }))
  let path = `M ${pts[0]!.x} ${pts[0]!.y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]!
    const p1 = pts[i + 1]!
    const midX = (p0.x + p1.x) / 2
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return path
})

const hoveredGroup = computed(() => {
  if (hoveredIdx.value === null || !chartGroups.value[hoveredIdx.value]) return null
  return chartGroups.value[hoveredIdx.value]
})

const tooltipStyle = computed(() => {
  if (!hoveredGroup.value) return {}
  const leftPct = (hoveredGroup.value.centerX / svgWidth.value) * 100
  return {
    left: `${Math.min(Math.max(leftPct, 20), 78)}%`,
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
</script>
