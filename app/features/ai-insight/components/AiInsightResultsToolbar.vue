<template>
  <div class="glass-panel rounded-2xl p-3.5 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
    <!-- Left: Search + Priority Filter Pills -->
    <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
      <UInput
        :model-value="searchQuery"
        icon="i-heroicons-magnifying-glass"
        size="sm"
        class="w-full sm:w-64 shrink-0"
        :placeholder="$t('ai_insights.search_placeholder')"
        @update:model-value="(val) => $emit('update:searchQuery', String(val ?? ''))"
      />

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-for="pill in priorityPills"
          :key="pill.value"
          type="button"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer"
          :class="selectedPriority === pill.value
            ? pill.activeClass
            : 'bg-white/80 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'"
          @click="$emit('update:selectedPriority', pill.value)"
        >
          <span>{{ pill.label }}</span>
          <span
            class="px-1.5 py-0.2 rounded-md text-[10px] font-bold tabular-nums"
            :class="selectedPriority === pill.value
              ? 'bg-white/20 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'"
          >
            {{ priorityCounts[pill.value] ?? 0 }}
          </span>
        </button>
      </div>
    </div>

    <!-- Right: Count + View Switcher -->
    <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
      <span class="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
        {{ $t('ai_insights.showing_count', { shown: filteredCount, total: totalCount }) }}
      </span>

      <div class="inline-flex rounded-xl p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          :class="viewMode === 'cards'
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
          :title="$t('ai_insights.view_cards')"
          @click="$emit('update:viewMode', 'cards')"
        >
          <UIcon name="i-heroicons-squares-2x2" class="w-4 h-4" />
          <span class="hidden sm:inline">{{ $t('ai_insights.view_cards') }}</span>
        </button>
        <button
          type="button"
          class="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          :class="viewMode === 'table'
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'"
          :title="$t('ai_insights.view_table')"
          @click="$emit('update:viewMode', 'table')"
        >
          <UIcon name="i-heroicons-table-cells" class="w-4 h-4" />
          <span class="hidden sm:inline">{{ $t('ai_insights.view_table') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { InsightViewMode, PriorityFilter } from '../types'

const { t } = useI18n()

defineProps<{
  searchQuery: string
  selectedPriority: PriorityFilter
  viewMode: InsightViewMode
  priorityCounts: Record<PriorityFilter, number>
  filteredCount: number
  totalCount: number
}>()

defineEmits<{
  (e: 'update:searchQuery', val: string): void
  (e: 'update:selectedPriority', val: PriorityFilter): void
  (e: 'update:viewMode', val: InsightViewMode): void
}>()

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
</script>
