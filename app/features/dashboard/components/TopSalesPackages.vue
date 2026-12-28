<template>
  <UCard class="glass-panel h-full flex flex-col" :ui="{ body: { padding: 'p-4 sm:p-5 flex-1 flex flex-col' } }">
    <template #header>
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <UIcon name="i-heroicons-trophy" class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
              {{ $t('dashboard.top_sales_packages') }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              {{ $t('dashboard.top_packages_subtitle') }}
            </p>
          </div>
        </div>

        <UButton
          color="neutral"
          variant="ghost"
          size="xs"
          trailing-icon="i-heroicons-arrow-right"
          :to="localePath('/packages')"
          class="shrink-0 font-semibold"
        >
          {{ $t('dashboard.view_all') }}
        </UButton>
      </div>
    </template>

    <div v-if="!packages || packages.length === 0" class="py-12 my-auto text-center flex flex-col items-center gap-2">
      <div class="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
        <UIcon name="i-heroicons-gift" class="w-5.5 h-5.5" />
      </div>
      <span class="text-sm font-semibold text-slate-500 dark:text-slate-400">{{ $t('dashboard.no_packages_sold') }}</span>
    </div>

    <div v-else class="space-y-3 flex-1">
      <div
        v-for="(item, idx) in packages"
        :key="item.package_id"
        class="p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 hover:border-indigo-500/35 hover:bg-white dark:hover:bg-slate-800/60 transition-all duration-150"
      >
        <div class="flex items-center justify-between gap-2.5 mb-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 border tabular-nums"
              :class="rankBadgeClass(idx)"
            >
              #{{ idx + 1 }}
            </span>
            <div class="min-w-0">
              <div class="font-bold text-sm text-slate-900 dark:text-white truncate">
                {{ item.package_name }}
              </div>
              <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {{ item.quantity_sold }} {{ $t('dashboard.sold') }} · {{ getSharePercentage(item.total_revenue) }}% {{ $t('dashboard.share_label') }}
              </div>
            </div>
          </div>

          <div class="text-right shrink-0">
            <div class="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
              {{ formatCurrency(item.total_revenue) }}
            </div>
          </div>
        </div>

        <!-- Relative Performance Progress Bar -->
        <div class="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="progressBarClass(idx)"
            :style="{ width: `${getPercentage(item.total_revenue)}%` }"
          />
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLocalePath } from '#imports'
import type { TopSalesPackage } from '../types'
import { formatDashboardCurrency } from '../composables/useDashboardEngine'

const props = defineProps<{
  packages: TopSalesPackage[]
}>()

const localePath = useLocalePath()

const maxRevenue = computed(() => {
  if (!props.packages || props.packages.length === 0) return 1
  return Math.max(...props.packages.map(p => p.total_revenue), 1)
})

const totalPackagesRevenue = computed(() => {
  return (props.packages || []).reduce((sum, p) => sum + (p.total_revenue || 0), 0)
})

const getPercentage = (revenue: number) => {
  if (maxRevenue.value === 0) return 0
  return Math.min(Math.max(Math.round((revenue / maxRevenue.value) * 100), 4), 100)
}

const getSharePercentage = (revenue: number) => {
  if (totalPackagesRevenue.value <= 0) return 0
  return Math.round((revenue / totalPackagesRevenue.value) * 100)
}

const rankBadgeClass = (idx: number) => {
  if (idx === 0) return 'bg-amber-500/15 text-amber-700 border-amber-500/35 dark:text-amber-300 dark:border-amber-400/30'
  if (idx === 1) return 'bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
  if (idx === 2) return 'bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300 dark:border-orange-400/30'
  return 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/70 dark:text-slate-400 dark:border-slate-700/70'
}

const progressBarClass = (idx: number) => {
  if (idx === 0) return 'bg-gradient-to-r from-amber-500 to-indigo-500'
  if (idx === 1) return 'bg-gradient-to-r from-indigo-500 to-violet-500'
  return 'bg-gradient-to-r from-sky-500 to-cyan-500'
}

const formatCurrency = (val: number) => {
  return formatDashboardCurrency(val)
}
</script>
