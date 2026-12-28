<template>
  <UCard class="glass-panel relative overflow-hidden" :ui="{ body: { padding: 'p-4 sm:p-6' } }">
    <template #header>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-presentation-chart-line" class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
              {{ $t('dashboard.forecast_trend') }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ $t('dashboard.forecast_subtitle') }}
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 text-xs font-semibold shrink-0">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
            <span class="w-3 h-1 rounded-full bg-emerald-500"></span>
            {{ $t('dashboard.actual_revenue_legend') }}
          </span>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
            <span class="w-3 h-0.5 border-t-2 border-dashed border-indigo-500"></span>
            {{ $t('dashboard.forecast_revenue_legend') }}
          </span>
        </div>
      </div>
    </template>

    <div v-if="!items || items.length === 0" class="py-16 flex flex-col items-center justify-center text-center gap-2">
      <div class="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <UIcon name="i-heroicons-presentation-chart-line" class="w-6 h-6" />
      </div>
      <p class="text-sm font-semibold text-slate-500 dark:text-slate-400">
        {{ $t('dashboard.no_data') }}
      </p>
    </div>

    <!-- Responsive Distortion-Free SVG Line & Area Chart -->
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
            class="block w-full h-[268px] select-none"
            :viewBox="`0 0 ${svgWidth} 268`"
            preserveAspectRatio="xMidYMid meet"
            @mouseleave="hoveredIdx = null"
          >
            <defs>
              <linearGradient id="actualAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#10b981" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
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

            <!-- Y-Axis Gridlines & Labels -->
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

            <!-- Smooth Actual Area Fill -->
            <path
              v-if="actualAreaPath"
              :d="actualAreaPath"
              fill="url(#actualAreaGradient)"
            />

            <!-- Smooth Forecast Line (Dashed) -->
            <path
              v-if="forecastLinePath"
              :d="forecastLinePath"
              fill="none"
              class="stroke-indigo-500 dark:stroke-indigo-400"
              stroke-width="2.5"
              stroke-dasharray="6 4"
              stroke-linecap="round"
            />

            <!-- Smooth Actual Line -->
            <path
              v-if="actualLinePath"
              :d="actualLinePath"
              fill="none"
              class="stroke-emerald-500 dark:stroke-emerald-400"
              stroke-width="3.25"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Active Vertical Crosshair -->
            <line
              v-if="hoveredNode"
              :x1="hoveredNode.x"
              y1="28"
              :x2="hoveredNode.x"
              y2="220"
              class="stroke-indigo-400/80 dark:stroke-indigo-400/70"
              stroke-dasharray="3 3"
              stroke-width="1.5"
            />

            <!-- Interactive Nodes & Labels -->
            <g
              v-for="(node, idx) in chartNodes"
              :key="idx"
              class="cursor-pointer"
              @mouseenter="hoveredIdx = idx"
              @touchstart.passive="hoveredIdx = idx"
              @click="hoveredIdx = hoveredIdx === idx ? null : idx"
            >
              <!-- Wide Hit Area -->
              <rect
                :x="node.x - hitHalfWidth"
                y="28"
                :width="hitHalfWidth * 2"
                height="192"
                fill="transparent"
              />

              <!-- Forecast Node -->
              <circle
                :cx="node.x"
                :cy="node.yForecast"
                :r="hoveredIdx === idx ? 6.5 : 4.5"
                class="fill-white dark:fill-slate-900 stroke-indigo-500 stroke-2 transition-all"
              />

              <text
                v-if="node.item.forecast_revenue > 0"
                :x="node.x"
                :y="node.forecastLabelY"
                text-anchor="middle"
                paint-order="stroke"
                stroke-linejoin="round"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.5 : 1"
                class="pointer-events-none fill-indigo-600 dark:fill-indigo-400 stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-bold transition-opacity duration-150"
              >
                {{ formatValCompact(node.item.forecast_revenue) }}
              </text>

              <!-- Actual Node Halo & Dot -->
              <circle
                v-if="node.item.actual_revenue > 0 && hoveredIdx === idx"
                :cx="node.x"
                :cy="node.yActual"
                r="11"
                class="fill-emerald-500/15"
              />
              <circle
                v-if="node.item.actual_revenue > 0"
                :cx="node.x"
                :cy="node.yActual"
                :r="hoveredIdx === idx ? 6.5 : 5"
                class="fill-white dark:fill-slate-900 stroke-emerald-500 stroke-[2.75] transition-all"
              />

              <text
                v-if="node.item.actual_revenue > 0"
                :x="node.x"
                :y="node.actualLabelY"
                text-anchor="middle"
                paint-order="stroke"
                stroke-linejoin="round"
                :opacity="hoveredIdx !== null && hoveredIdx !== idx ? 0.5 : 1"
                class="pointer-events-none fill-emerald-600 dark:fill-emerald-400 stroke-white/95 dark:stroke-slate-900/95 stroke-[3] font-mono text-[10px] font-extrabold transition-opacity duration-150"
              >
                {{ formatValCompact(node.item.actual_revenue) }}
              </text>

              <!-- Period X-Axis Label -->
              <text
                :x="node.x"
                y="246"
                text-anchor="middle"
                :class="hoveredIdx === idx
                  ? 'fill-indigo-600 dark:fill-indigo-400 font-extrabold'
                  : 'fill-slate-600 dark:fill-slate-300 font-bold'"
                class="font-sans text-[11px] transition-colors"
              >
                {{ formatPeriodLabel(node.period) }}
              </text>
            </g>
          </svg>
        </div>
      </div>

      <!-- Edge-Clamped Interactive Detail Callout Card -->
      <div
        v-if="hoveredNode"
        class="mt-3 sm:mt-0 sm:absolute sm:z-20 sm:pointer-events-none bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-3.5 rounded-xl shadow-lg border border-slate-200/90 dark:border-slate-700/90 space-y-2 text-xs transition-all sm:min-w-[235px]"
        :style="tooltipStyle"
      >
        <div class="font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1.5 flex items-center justify-between gap-3">
          <span>{{ formatPeriodLabel(hoveredNode.period) }}</span>
          <UBadge color="primary" variant="subtle" size="xs" class="font-bold">
            {{ $t('dashboard.forecast') }}
          </UBadge>
        </div>
        <div class="space-y-1">
          <div class="flex items-center justify-between gap-4 font-semibold">
            <span class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
              {{ $t('dashboard.actual_revenue_legend') }}
            </span>
            <span class="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
              ฿{{ formatFullVal(hoveredNode.item.actual_revenue) }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-4 font-semibold">
            <span class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span class="w-2 h-2 rounded-full bg-indigo-500"></span>
              {{ $t('dashboard.forecast_revenue_legend') }}
            </span>
            <span class="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
              ฿{{ formatFullVal(hoveredNode.item.forecast_revenue) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import type { ForecastTrendItem } from '../types'
import {
  computeResponsiveChartDimensions,
  formatCompactChartValue,
  formatDecimalNumber,
  resolveDualLineLabelPositions
} from '../composables/useDashboardEngine'

const props = defineProps<{
  items: ForecastTrendItem[]
}>()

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
const plotRightPad = 24
const chartDimensions = computed(() =>
  computeResponsiveChartDimensions(containerWidth.value, props.items?.length || 0, {
    minItemWidth: 56,
    horizontalChrome: plotLeft + plotRightPad,
    fallbackWidth: 960,
    minSvgWidth: 320
  })
)
const svgWidth = computed(() => chartDimensions.value.svgWidth)
const needsHorizontalScroll = computed(() => chartDimensions.value.needsHorizontalScroll)
const plotRight = computed(() => svgWidth.value - plotRightPad)

const roundedMaxVal = computed(() => {
  if (!props.items || props.items.length === 0) return 30000
  const max = Math.max(...props.items.map(i => Math.max(i.actual_revenue, i.forecast_revenue)))
  if (max <= 0) return 30000
  const target = max * 1.24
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

const chartNodes = computed(() => {
  if (!props.items || props.items.length === 0) return []
  const edgeInset = 24
  const usableWidth = Math.max(0, plotRight.value - plotLeft - edgeInset * 2)
  const startX = plotLeft + edgeInset
  const count = props.items.length
  const step = count > 1 ? usableWidth / (count - 1) : 0

  return props.items.map((item, i) => {
    const x = count === 1 ? plotLeft + (plotRight.value - plotLeft) / 2 : startX + i * step
    const yActual = 220 - (item.actual_revenue / roundedMaxVal.value) * 182
    const yForecast = 220 - (item.forecast_revenue / roundedMaxVal.value) * 182
    const { actualLabelY, forecastLabelY } = resolveDualLineLabelPositions(
      yActual,
      yForecast,
      item.actual_revenue > 0,
      item.forecast_revenue > 0
    )
    return {
      x,
      yActual,
      yForecast,
      actualLabelY,
      forecastLabelY,
      period: item.period,
      item
    }
  })
})

const hitHalfWidth = computed(() => {
  if (chartNodes.value.length <= 1) return 30
  const spacing = chartNodes.value[1]!.x - chartNodes.value[0]!.x
  return Math.max(18, Math.min(spacing / 2, 42))
})

const buildSmoothLinePath = (pts: Array<{ x: number; y: number }>): string => {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M ${pts[0]!.x} ${pts[0]!.y}`

  let path = `M ${pts[0]!.x} ${pts[0]!.y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]!
    const p1 = pts[i + 1]!
    const midX = (p0.x + p1.x) / 2
    path += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return path
}

const forecastLinePath = computed(() => {
  return buildSmoothLinePath(chartNodes.value.map(n => ({ x: n.x, y: n.yForecast })))
})

const actualLinePath = computed(() => {
  return buildSmoothLinePath(chartNodes.value.map(n => ({ x: n.x, y: n.yActual })))
})

const actualAreaPath = computed(() => {
  if (chartNodes.value.length < 2) return ''
  const line = actualLinePath.value
  const firstX = chartNodes.value[0]!.x
  const lastX = chartNodes.value[chartNodes.value.length - 1]!.x
  return `${line} L ${lastX} 220 L ${firstX} 220 Z`
})

const hoveredNode = computed(() => {
  if (hoveredIdx.value === null || !chartNodes.value[hoveredIdx.value]) return null
  return chartNodes.value[hoveredIdx.value]
})

const tooltipStyle = computed(() => {
  if (!hoveredNode.value) return {}
  const leftPct = (hoveredNode.value.x / svgWidth.value) * 100
  return {
    left: `${Math.min(Math.max(leftPct, 18), 80)}%`,
    top: '8px',
    transform: 'translateX(-50%)'
  }
})

const formatPeriodLabel = (periodStr: string) => {
  if (!periodStr) return ''
  const parts = periodStr.split('-')
  if (parts.length === 2) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const mIdx = parseInt(parts[1] || '', 10) - 1
    if (mIdx >= 0 && mIdx < 12) {
      return `${monthNames[mIdx]} '${(parts[0] || '').substring(2)}`
    }
  }
  return periodStr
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
