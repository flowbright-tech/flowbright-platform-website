<template>
  <UCard class="glass-panel" :ui="{ body: { padding: 'p-4 sm:p-5' } }">
    <div class="space-y-4">
      <!-- Primary API Query Controls -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
        <!-- Stock Item Total Input -->
        <div class="lg:col-span-3">
          <UFormField
            :label="$t('ai_insights.stock_item_total_label')"
            :hint="$t('ai_insights.stock_item_total_hint')"
          >
            <UInput
              :model-value="stockItemTotal"
              type="number"
              :min="1"
              :max="100"
              icon="i-heroicons-list-bullet"
              size="md"
              class="w-full"
              @update:model-value="onUpdateStockTotal"
              @keyup.enter="$emit('analyze')"
            />
          </UFormField>
        </div>

        <!-- Lookback Days Input + Presets -->
        <div class="lg:col-span-4 space-y-1.5">
          <UFormField
            :label="$t('ai_insights.days_label')"
            :hint="days === 0 ? $t('ai_insights.all_time') : `${days} ${$t('ai_insights.days_unit')}`"
          >
            <UInput
              :model-value="days"
              type="number"
              :min="0"
              :max="3650"
              icon="i-heroicons-calendar-days"
              size="md"
              class="w-full"
              :placeholder="$t('ai_insights.days_placeholder')"
              @update:model-value="onUpdateDays"
              @keyup.enter="$emit('analyze')"
            />
          </UFormField>
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="preset in dayPresets"
              :key="preset.value"
              type="button"
              class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all border cursor-pointer"
              :class="days === preset.value
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'"
              @click="selectDayPreset(preset.value)"
            >
              {{ preset.label }}
            </button>
          </div>
        </div>

        <!-- Language Selector -->
        <div class="lg:col-span-2">
          <UFormField :label="$t('ai_insights.lang_label')">
            <div class="grid grid-cols-2 rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
              <button
                type="button"
                class="py-1.5 px-2 rounded-md text-xs font-bold transition-all cursor-pointer"
                :class="lang === 'th'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
                @click="$emit('update:lang', 'th')"
              >
                ไทย (TH)
              </button>
              <button
                type="button"
                class="py-1.5 px-2 rounded-md text-xs font-bold transition-all cursor-pointer"
                :class="lang === 'en'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'"
                @click="$emit('update:lang', 'en')"
              >
                EN
              </button>
            </div>
          </UFormField>
        </div>

        <!-- Run Analysis CTA -->
        <div class="lg:col-span-3 flex items-center justify-end">
          <UButton
            color="primary"
            size="md"
            block
            icon="i-heroicons-sparkles"
            class="font-bold shadow-md shadow-indigo-500/20"
            :loading="isLoading"
            @click="$emit('analyze')"
          >
            {{ isLoading ? $t('ai_insights.analyzing_btn') : $t('ai_insights.analyze_btn') }}
          </UButton>
        </div>
      </div>

      <!-- Secondary Client-Side Filter & View Mode Strip -->
      <div
        v-if="hasResults"
        class="pt-3.5 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <div class="flex flex-wrap items-center gap-2">
          <UInput
            :model-value="searchQuery"
            icon="i-heroicons-magnifying-glass"
            size="sm"
            class="w-full sm:w-64"
            :placeholder="$t('ai_insights.search_placeholder')"
            @update:model-value="(val) => $emit('update:searchQuery', String(val ?? ''))"
          />

          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="pill in priorityPills"
              :key="pill.value"
              type="button"
              class="px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer"
              :class="selectedPriority === pill.value
                ? pill.activeClass
                : 'bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'"
              @click="$emit('update:selectedPriority', pill.value)"
            >
              {{ pill.label }}
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2 self-end md:self-auto">
          <span class="text-xs text-slate-500 dark:text-slate-400">
            {{ $t('ai_insights.showing_count', { shown: filteredCount, total: totalCount }) }}
          </span>
          <div class="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
            <button
              type="button"
              class="p-1.5 rounded-md transition-all cursor-pointer"
              :class="viewMode === 'cards'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
              :title="$t('ai_insights.view_cards')"
              @click="$emit('update:viewMode', 'cards')"
            >
              <UIcon name="i-heroicons-squares-2x2" class="w-4 h-4" />
            </button>
            <button
              type="button"
              class="p-1.5 rounded-md transition-all cursor-pointer"
              :class="viewMode === 'table'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
              :title="$t('ai_insights.view_table')"
              @click="$emit('update:viewMode', 'table')"
            >
              <UIcon name="i-heroicons-table-cells" class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AiConsultLang, InsightViewMode, PriorityFilter } from '../types'

const { t } = useI18n()

defineProps<{
  lang: AiConsultLang
  stockItemTotal: number
  days: number
  searchQuery: string
  selectedPriority: PriorityFilter
  viewMode: InsightViewMode
  isLoading: boolean
  hasResults: boolean
  filteredCount: number
  totalCount: number
}>()

const emit = defineEmits<{
  (e: 'update:lang', val: AiConsultLang): void
  (e: 'update:stockItemTotal', val: number): void
  (e: 'update:days', val: number): void
  (e: 'update:searchQuery', val: string): void
  (e: 'update:selectedPriority', val: PriorityFilter): void
  (e: 'update:viewMode', val: InsightViewMode): void
  (e: 'analyze'): void
}>()

const dayPresets = computed(() => [
  { label: t('ai_insights.preset_all_time'), value: 0 },
  { label: t('ai_insights.preset_7d'), value: 7 },
  { label: t('ai_insights.preset_30d'), value: 30 },
  { label: t('ai_insights.preset_90d'), value: 90 }
])

const priorityPills = computed<Array<{ value: PriorityFilter; label: string; activeClass: string }>>(() => [
  {
    value: 'all',
    label: t('ai_insights.filter_all'),
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
  },
  {
    value: 'critical',
    label: t('ai_insights.priority_critical'),
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs'
  },
  {
    value: 'high',
    label: t('ai_insights.priority_high'),
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-xs'
  },
  {
    value: 'medium',
    label: t('ai_insights.priority_medium'),
    activeClass: 'bg-sky-600 text-white border-sky-600 shadow-xs'
  },
  {
    value: 'low',
    label: t('ai_insights.priority_low'),
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
  }
])

const onUpdateStockTotal = (val: string | number) => {
  const parsed = Number(val)
  emit('update:stockItemTotal', Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 10)
}

const onUpdateDays = (val: string | number) => {
  if (val === '' || val === null || val === undefined) {
    emit('update:days', 0)
    return
  }
  const parsed = Number(val)
  emit('update:days', Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0)
}

const selectDayPreset = (val: number) => {
  emit('update:days', val)
  emit('analyze')
}
</script>
