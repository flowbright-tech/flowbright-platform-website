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

    <!-- Clean, Actionable, Scroll-Bounded Alert Rows -->
    <div v-else class="flex flex-col justify-between gap-4 flex-1">
      <div class="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
        <NuxtLink
          v-for="item in items"
          :key="item.id"
          :to="getItemRoute(item)"
          class="group p-3.5 rounded-xl border transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 block"
          :class="item.stock <= 0
            ? 'bg-rose-50/60 dark:bg-rose-950/25 border-rose-200/80 dark:border-rose-900/50 hover:border-rose-400/70'
            : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/50 hover:border-amber-400/70'"
        >
          <!-- Item Info (Left) -->
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              :class="item.stock <= 0
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'"
            >
              <UIcon :name="item.stock <= 0 ? 'i-heroicons-x-circle' : 'i-heroicons-exclamation-triangle'" class="w-5 h-5" />
            </div>

            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2 min-w-0">
                <span class="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {{ item.name }}
                </span>
                <span
                  class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider shrink-0"
                  :class="item.entity_type === 'bom_item'
                    ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'"
                >
                  {{ item.entity_type.replace('_', ' ') }}
                </span>
              </div>

              <!-- Mini Stock vs Reserve Bar -->
              <div class="flex items-center gap-2">
                <div class="w-24 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="item.stock <= 0 ? 'bg-rose-500' : 'bg-amber-500'"
                    :style="{ width: `${getStockRatio(item)}%` }"
                  />
                </div>
                <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {{ $t('dashboard.reserved_label') }} {{ item.reserve_stock }} {{ item.unit }}
                </span>
              </div>
            </div>
          </div>

          <!-- Stock Status & Figures (Right) -->
          <div class="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 dark:border-slate-800/60">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
              :class="item.stock <= 0
                ? 'bg-rose-100/90 text-rose-800 border-rose-300/80 dark:bg-rose-900/60 dark:text-rose-200 dark:border-rose-700/70'
                : 'bg-amber-100/90 text-amber-900 border-amber-300/80 dark:bg-amber-900/60 dark:text-amber-200 dark:border-amber-700/70'"
            >
              <span class="w-1.5 h-1.5 rounded-full" :class="item.stock <= 0 ? 'bg-rose-500 animate-pulse' : 'bg-amber-500'" />
              {{ item.stock <= 0 ? $t('dashboard.out_of_stock') : $t('dashboard.low_stock') }}
            </span>

            <div class="flex items-center gap-1.5">
              <span
                class="text-sm font-extrabold tabular-nums"
                :class="item.stock <= 0 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'"
              >
                {{ $t('dashboard.stock_label') }} {{ item.stock }} {{ item.unit }}
              </span>
              <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform hidden sm:inline" />
            </div>
          </div>
        </NuxtLink>
      </div>

      <!-- Actionable AI Restock Shortcut Footer -->
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <span class="text-xs text-slate-500 dark:text-slate-400">
          {{ $t('dashboard.ai_restock_hint') }}
        </span>
        <UButton
          color="primary"
          variant="soft"
          size="xs"
          icon="i-heroicons-sparkles"
          :to="localePath('/ai-insights')"
          class="font-bold shrink-0"
        >
          {{ $t('nav.ai_insights') }}
        </UButton>
      </div>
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
