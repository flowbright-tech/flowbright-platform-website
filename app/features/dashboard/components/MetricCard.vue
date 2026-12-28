<template>
  <UCard
    class="glass-panel hover:border-indigo-500/40 dark:hover:border-indigo-400/40 hover:shadow-md transition-all duration-200 group relative overflow-hidden"
    :ui="{ body: { padding: 'p-4 sm:p-5' } }"
  >
    <!-- Subtle Top Semantic Accent Strip -->
    <div class="absolute inset-x-0 top-0 h-1" :class="topAccentClass" />
    <!-- Soft Ambient Corner Glow -->
    <div
      class="absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl opacity-40 group-hover:opacity-75 transition-opacity pointer-events-none"
      :class="glowClass"
    />

    <div class="relative flex flex-col justify-between h-full">
      <!-- Top Row: Label + Icon -->
      <div class="flex items-start justify-between gap-3">
        <span class="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-snug line-clamp-1 pt-0.5">
          {{ $t(`dashboard.${metric.key}`) }}
        </span>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 shrink-0 border"
          :class="iconBgClass"
        >
          <UIcon :name="metric.icon" class="w-5 h-5" />
        </div>
      </div>

      <!-- Primary Value -->
      <div class="mt-3">
        <div
          class="text-xl sm:text-2xl xl:text-[26px] font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums truncate"
          :title="String(metric.value)"
        >
          {{ metric.value }}
        </div>
      </div>

      <!-- Footer Metadata Row -->
      <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 min-h-[28px]">
        <div
          v-if="metric.subTextKey"
          class="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 min-w-0 truncate"
        >
          <span class="truncate">{{ $t(`dashboard.${metric.subTextKey}`) }}</span>
          <span class="font-bold text-slate-800 dark:text-slate-200 tabular-nums shrink-0">{{ metric.subTextVal }}</span>
        </div>

        <div
          v-else-if="metric.subText"
          class="text-xs font-medium text-slate-500 dark:text-slate-400 truncate"
        >
          {{ metric.subText }}
        </div>

        <div v-else-if="metric.change" class="flex items-center gap-1.5">
          <UBadge
            :color="metric.isPositive ? 'success' : 'error'"
            variant="subtle"
            size="sm"
            class="font-bold rounded-full px-2 py-0.5 tabular-nums"
          >
            <UIcon
              :name="metric.isPositive ? 'i-heroicons-arrow-trending-up' : 'i-heroicons-arrow-trending-down'"
              class="w-3.5 h-3.5 mr-0.5"
            />
            {{ metric.change }}
          </UBadge>
          <span class="text-[11px] font-semibold text-slate-400 dark:text-slate-500 truncate">{{ $t('dashboard.vs_last_period') }}</span>
        </div>

        <span
          v-if="metric.badgeText"
          class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 border"
          :class="pillClass"
        >
          {{ metric.badgeText }}
        </span>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { DashboardMetric } from '../types'

const props = defineProps<{
  metric: DashboardMetric
}>()

const topAccentClass = computed(() => {
  switch (props.metric.color) {
    case 'emerald':
      return 'bg-gradient-to-r from-emerald-500 to-teal-400'
    case 'amber':
      return 'bg-gradient-to-r from-amber-500 to-orange-400'
    case 'sky':
      return 'bg-gradient-to-r from-sky-500 to-cyan-400'
    case 'indigo':
    default:
      return 'bg-gradient-to-r from-indigo-500 to-violet-500'
  }
})

const glowClass = computed(() => {
  switch (props.metric.color) {
    case 'emerald':
      return 'bg-emerald-500/20'
    case 'amber':
      return 'bg-amber-500/20'
    case 'sky':
      return 'bg-sky-500/20'
    case 'indigo':
    default:
      return 'bg-indigo-500/20'
  }
})

const iconBgClass = computed(() => {
  switch (props.metric.color) {
    case 'emerald':
      return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-400/20'
    case 'amber':
      return 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-400/20'
    case 'sky':
      return 'bg-sky-500/10 text-sky-600 border-sky-500/20 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-400/20'
    case 'indigo':
    default:
      return 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-400 dark:border-indigo-400/20'
  }
})

const pillClass = computed(() => {
  switch (props.metric.badgeTone) {
    case 'success':
      return 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300 dark:border-emerald-400/30'
    case 'warning':
      return 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300 dark:border-amber-400/30'
    case 'error':
      return 'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300 dark:border-rose-400/30'
    case 'info':
      return 'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300 dark:border-sky-400/30'
    default:
      return 'bg-indigo-500/10 text-indigo-700 border-indigo-500/25 dark:text-indigo-300 dark:border-indigo-400/30'
  }
})
</script>
