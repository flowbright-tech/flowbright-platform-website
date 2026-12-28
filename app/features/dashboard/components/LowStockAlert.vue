<template>
  <UCard class="glass-panel h-full flex flex-col" :ui="{ body: { padding: 'p-4 sm:p-5 flex-1 flex flex-col' } }">
    <template #header>
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div
            class="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
            :class="items && items.length > 0
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'"
          >
            <UIcon
              :name="items && items.length > 0 ? 'i-heroicons-exclamation-triangle' : 'i-heroicons-check-circle'"
              class="w-5 h-5"
            />
          </div>
          <div class="min-w-0">
            <h2 class="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
              {{ $t('dashboard.low_stock_items') }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              {{ $t('dashboard.low_stock_subtitle') }}
            </p>
          </div>
        </div>

        <UBadge
          :color="items && items.length > 0 ? 'error' : 'success'"
          variant="subtle"
          size="sm"
          class="font-bold px-2.5 py-1 rounded-lg shrink-0 tabular-nums"
        >
          {{ items ? items.length : 0 }} {{ $t('dashboard.items_alert') }}
        </UBadge>
      </div>
    </template>

    <div v-if="!items || items.length === 0" class="py-12 my-auto text-center flex flex-col items-center gap-2.5">
      <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center">
        <UIcon name="i-heroicons-check-circle" class="w-6.5 h-6.5" />
      </div>
      <span class="text-sm font-bold text-slate-700 dark:text-slate-300">{{ $t('dashboard.all_stock_healthy') }}</span>
    </div>

    <!-- Refined, Harmonized Stock Alert Cards (No Inner Scrollbar) -->
    <div v-else class="space-y-3 flex-1">
      <NuxtLink
        v-for="item in items"
        :key="item.id"
        :to="getItemRoute(item)"
        class="group block p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800/80 border-l-[3px] bg-slate-50/60 dark:bg-slate-900/40 hover:border-indigo-500/35 hover:bg-white dark:hover:bg-slate-800/60 transition-all duration-150"
        :class="item.stock <= 0 ? 'border-l-rose-500' : 'border-l-amber-500'"
      >
        <!-- Top Row: Icon + Name + Status Pill -->
        <div class="flex items-center justify-between gap-2.5 mb-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div
              class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
              :class="item.stock <= 0
                ? 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:text-rose-400 dark:border-rose-400/20'
                : 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400 dark:border-amber-400/20'"
            >
              <UIcon :name="item.stock <= 0 ? 'i-heroicons-x-circle' : 'i-heroicons-exclamation-triangle'" class="w-4.5 h-4.5" />
            </div>

            <div class="min-w-0">
              <div class="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {{ item.name }}
              </div>
              <div class="text-[11px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                {{ item.entity_type.replace('_', ' ') }}
              </div>
            </div>
          </div>

          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0"
            :class="item.stock <= 0
              ? 'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300 dark:border-rose-400/30'
              : 'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300 dark:border-amber-400/30'"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="item.stock <= 0 ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'" />
            {{ item.stock <= 0 ? $t('dashboard.out_of_stock') : $t('dashboard.low_stock') }}
          </span>
        </div>

        <!-- Stock Level Bar -->
        <div class="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full overflow-hidden mb-2">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="item.stock <= 0
              ? 'bg-gradient-to-r from-rose-500 to-rose-400'
              : 'bg-gradient-to-r from-amber-500 to-orange-400'"
            :style="{ width: `${getStockRatio(item)}%` }"
          />
        </div>

        <!-- Bottom Metrics Row -->
        <div class="flex items-center justify-between gap-2 text-xs tabular-nums">
          <span
            class="font-bold"
            :class="item.stock <= 0 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'"
          >
            {{ $t('dashboard.stock_label') }} {{ item.stock }} {{ item.unit }}
          </span>

          <div class="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
            <span>{{ $t('dashboard.reserved_label') }} {{ item.reserve_stock }} {{ item.unit }}</span>
            <UIcon name="i-heroicons-chevron-right" class="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </NuxtLink>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { useLocalePath } from '#imports'
import type { LowStockItem } from '../types'

defineProps<{
  items: LowStockItem[]
}>()

const localePath = useLocalePath()

const getItemRoute = (item: LowStockItem): string => {
  if (item.entity_type === 'bom_item') {
    return localePath('/boms')
  }
  return localePath(`/products/${item.id}`)
}

const getStockRatio = (item: LowStockItem): number => {
  const stock = Math.max(0, Number(item.stock ?? 0))
  const reserve = Math.max(1, Number(item.reserve_stock ?? 1))
  if (stock <= 0) return 4
  return Math.min(100, Math.max(10, Math.round((stock / reserve) * 100)))
}
</script>
