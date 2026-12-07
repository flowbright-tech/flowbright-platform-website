<template>
  <UCard class="glass-panel overflow-hidden" :ui="{ body: { padding: 'p-5 sm:p-6' } }">
    <div class="space-y-5">
      <!-- 3 Equal-Height Parameter Columns -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        <!-- 1. Stock Items to Analyze -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2 min-h-[20px]">
            <label
              for="ai-stock-item-total"
              class="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              {{ $t('ai_insights.stock_item_total_label') }}
            </label>
            <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {{ $t('ai_insights.stock_item_total_hint') }}
            </span>
          </div>

          <div class="flex items-center h-10 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 overflow-hidden transition-all focus-within:ring-2 focus-within:ring-indigo-500/35 focus-within:border-indigo-500">
            <button
              type="button"
              class="w-10 h-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              :disabled="stockItemTotal <= 1"
              :aria-label="$t('ai_insights.decrease_items')"
              @click="stepStockTotal(-1)"
            >
              <UIcon name="i-heroicons-minus" class="w-4 h-4" />
            </button>

            <input
              id="ai-stock-item-total"
              :value="stockItemTotal"
              type="number"
              min="1"
              max="100"
              inputmode="numeric"
              class="ai-no-spinner w-full h-full bg-transparent text-center text-sm font-bold text-slate-900 dark:text-white tabular-nums focus:outline-hidden"
              @input="onStockTotalInput"
              @keyup.enter="$emit('analyze')"
            />

            <button
              type="button"
              class="w-10 h-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              :disabled="stockItemTotal >= 100"
              :aria-label="$t('ai_insights.increase_items')"
              @click="stepStockTotal(1)"
            >
              <UIcon name="i-heroicons-plus" class="w-4 h-4" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 min-h-[26px]">
            <button
              v-for="qty in itemPresets"
              :key="qty"
              type="button"
              class="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all border cursor-pointer tabular-nums"
              :class="stockItemTotal === qty
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500'"
              @click="$emit('update:stockItemTotal', qty)"
            >
              {{ qty }}
            </button>
          </div>
        </div>

        <!-- 2. Lookback Window (Days) -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2 min-h-[20px]">
            <label
              for="ai-lookback-days"
              class="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              {{ $t('ai_insights.days_label') }}
            </label>
            <span
              class="px-2 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0"
              :class="days === 0
                ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'"
            >
              {{ days === 0 ? $t('ai_insights.all_time') : `${days} ${$t('ai_insights.days_unit')}` }}
            </span>
          </div>

          <div class="flex items-center h-10 px-3 gap-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 transition-all focus-within:ring-2 focus-within:ring-indigo-500/35 focus-within:border-indigo-500">
            <UIcon name="i-heroicons-calendar-days" class="w-4 h-4 text-slate-400 shrink-0" />
            <input
              id="ai-lookback-days"
              :value="days > 0 ? days : ''"
              type="number"
              min="0"
              max="3650"
              inputmode="numeric"
              :placeholder="$t('ai_insights.days_placeholder')"
              class="ai-no-spinner w-full h-full bg-transparent text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 tabular-nums focus:outline-hidden"
              @input="onDaysInput"
              @keyup.enter="$emit('analyze')"
            />
            <button
              v-if="days > 0"
              type="button"
              class="p-0.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
              :title="$t('ai_insights.preset_all_time')"
              @click="$emit('update:days', 0)"
            >
              <UIcon name="i-heroicons-x-mark" class="w-3.5 h-3.5" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 min-h-[26px]">
            <button
              v-for="preset in dayPresets"
              :key="preset.value"
              type="button"
              class="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all border cursor-pointer"
              :class="days === preset.value
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500'"
              @click="$emit('update:days', preset.value)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>

        <!-- 3. AI Response Language -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2 min-h-[20px]">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
              {{ $t('ai_insights.lang_label') }}
            </span>
            <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap shrink-0">
              {{ lang }}
            </span>
          </div>

          <div class="grid grid-cols-2 p-1 h-10 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              class="h-full rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :class="lang === 'th'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="$emit('update:lang', 'th')"
            >
              <span>ไทย (TH)</span>
            </button>
            <button
              type="button"
              class="h-full rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :class="lang === 'en'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
              @click="$emit('update:lang', 'en')"
            >
              <span>English (EN)</span>
            </button>
          </div>

          <p class="text-[11px] text-slate-400 dark:text-slate-500 min-h-[26px] flex items-center">
            {{ $t('ai_insights.lang_helper') }}
          </p>
        </div>
      </div>

      <!-- Clean Action Footer Strip -->
      <div class="pt-4 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <UIcon name="i-heroicons-adjustments-horizontal" class="w-4 h-4 text-indigo-500 shrink-0" />
          <span class="font-medium">{{ $t('ai_insights.query_summary_prefix') }}:</span>
          <span class="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 font-semibold tabular-nums">
            {{ $t('ai_insights.summary_items', { count: stockItemTotal }) }}
          </span>
          <span class="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 font-semibold">
            {{ days === 0 ? $t('ai_insights.all_time') : $t('ai_insights.summary_days', { days }) }}
          </span>
          <span class="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 font-semibold">
            {{ lang === 'th' ? 'ไทย (TH)' : 'English (EN)' }}
          </span>
        </div>

        <UButton
          color="primary"
          size="md"
          icon="i-heroicons-sparkles"
          class="px-6 h-10 rounded-xl font-bold shadow-md shadow-indigo-500/20 shrink-0 justify-center"
          :loading="isLoading"
          @click="$emit('analyze')"
        >
          {{ isLoading ? $t('ai_insights.analyzing_btn') : $t('ai_insights.analyze_btn') }}
        </UButton>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AiConsultLang } from '../types'

const { t } = useI18n()

const props = defineProps<{
  lang: AiConsultLang
  stockItemTotal: number
  days: number
  isLoading: boolean
}>()

const emit = defineEmits<{
  (e: 'update:lang', val: AiConsultLang): void
  (e: 'update:stockItemTotal', val: number): void
  (e: 'update:days', val: number): void
  (e: 'analyze'): void
}>()

const itemPresets = [5, 10, 20, 50]

const dayPresets = computed(() => [
  { label: t('ai_insights.preset_all_time'), value: 0 },
  { label: t('ai_insights.preset_7d'), value: 7 },
  { label: t('ai_insights.preset_30d'), value: 30 },
  { label: t('ai_insights.preset_90d'), value: 90 }
])

const stepStockTotal = (delta: number) => {
  const next = Math.min(100, Math.max(1, (props.stockItemTotal || 10) + delta))
  emit('update:stockItemTotal', next)
}

const onStockTotalInput = (event: Event) => {
  const raw = (event.target as HTMLInputElement).value
  if (raw === '') return
  const parsed = Number(raw)
  if (Number.isFinite(parsed) && parsed >= 1) {
    emit('update:stockItemTotal', Math.min(100, Math.floor(parsed)))
  }
}

const onDaysInput = (event: Event) => {
  const raw = (event.target as HTMLInputElement).value
  if (raw === '') {
    emit('update:days', 0)
    return
  }
  const parsed = Number(raw)
  if (Number.isFinite(parsed) && parsed >= 0) {
    emit('update:days', Math.min(3650, Math.floor(parsed)))
  }
}
</script>

<style scoped>
.ai-no-spinner::-webkit-outer-spin-button,
.ai-no-spinner::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.ai-no-spinner {
  -moz-appearance: textfield;
  appearance: textfield;
}
</style>
