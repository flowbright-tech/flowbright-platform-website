<template>
  <div class="space-y-6 max-w-7xl mx-auto">
    <!-- Non-Admin Permission Restriction Banner -->
    <div
      v-if="!isAdmin"
      class="p-8 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center space-y-4 shadow-sm"
    >
      <UIcon name="i-heroicons-lock-closed" class="w-12 h-12 text-amber-500 mx-auto" />
      <h2 class="text-xl font-bold text-slate-900 dark:text-white">
        {{ $t('ai_insights.access_restricted_title') }}
      </h2>
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
        {{ $t('ai_insights.access_restricted_desc') }}
      </p>
      <UButton color="neutral" variant="outline" :to="localePath('/')" class="font-bold">
        {{ locale === 'th' ? 'กลับไปยังหน้าแรก' : 'Return to Dashboard' }}
      </UButton>
    </div>

    <!-- Admin Content -->
    <template v-else>
      <!-- Page Title Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/80">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <UIcon name="i-heroicons-sparkles" class="w-5 h-5" />
            </div>
            <span>{{ $t('ai_insights.title') }}</span>
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {{ $t('ai_insights.subtitle') }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <span
            v-if="formattedUpdatedAt"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
          >
            <UIcon name="i-heroicons-clock" class="w-4 h-4 text-slate-400" />
            <span>{{ $t('ai_insights.last_updated') }}: {{ formattedUpdatedAt }}</span>
          </span>
        </div>
      </div>

      <!-- Query Configuration Card (Manual Trigger Only) -->
      <AiInsightFilterBar
        :lang="lang"
        :stock-item-total="stockItemTotal"
        :days="days"
        :is-loading="isLoading"
        @update:lang="(val) => (lang = val)"
        @update:stock-item-total="(val) => (stockItemTotal = val)"
        @update:days="(val) => (days = val)"
        @analyze="fetchInsights()"
      />

      <!-- Error State Banner (400 / 401 / 500) -->
      <div
        v-if="errorMsg && !isLoading"
        class="p-5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="flex items-start gap-3">
          <UIcon name="i-heroicons-exclamation-circle" class="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-bold text-rose-900 dark:text-rose-200">
                {{ $t('ai_insights.error_title') }}
              </h3>
              <span
                v-if="errorStatusCode"
                class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300"
              >
                HTTP {{ errorStatusCode }}
              </span>
            </div>
            <p class="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
              {{ errorMsg }}
            </p>
          </div>
        </div>

        <UButton
          color="error"
          variant="soft"
          size="sm"
          icon="i-heroicons-arrow-path"
          class="shrink-0 font-semibold"
          @click="fetchInsights()"
        >
          {{ $t('ai_insights.retry_btn') }}
        </UButton>
      </div>

      <!-- Loading Skeletons -->
      <div v-if="isLoading" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div
            v-for="n in 4"
            :key="`kpi-skel-${n}`"
            class="glass-panel rounded-2xl p-5 space-y-3 animate-pulse"
          >
            <div class="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-7 w-16 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        <div
          v-for="n in 3"
          :key="`card-skel-${n}`"
          class="glass-panel rounded-2xl p-6 space-y-4 animate-pulse"
        >
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div class="space-y-2">
                <div class="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                <div class="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <div class="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div v-for="m in 4" :key="m" class="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div class="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            <div class="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
      </div>

      <!-- Results View -->
      <template v-else-if="items.length > 0">
        <AiInsightSummaryCards
          :summary="summary"
          :pagination-total="pagination?.total"
          :days="analyzedDays"
        />

        <!-- Dedicated Results Filter & View Switcher Toolbar -->
        <AiInsightResultsToolbar
          :search-query="searchQuery"
          :selected-priority="selectedPriority"
          :view-mode="viewMode"
          :priority-counts="priorityCounts"
          :filtered-count="filteredItems.length"
          :total-count="items.length"
          @update:search-query="(val) => (searchQuery = val)"
          @update:selected-priority="(val) => (selectedPriority = val)"
          @update:view-mode="(val) => (viewMode = val)"
        />

        <AiInsightCardList
          v-if="filteredItems.length > 0"
          :items="filteredItems"
          :lang="lang"
          :view-mode="viewMode"
        />

        <!-- No Match After Client Filter -->
        <div
          v-else
          class="glass-panel rounded-2xl p-10 text-center space-y-3"
        >
          <UIcon name="i-heroicons-funnel" class="w-10 h-10 text-slate-400 mx-auto" />
          <h3 class="text-base font-bold text-slate-900 dark:text-white">
            {{ $t('ai_insights.no_filter_match_title') }}
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {{ $t('ai_insights.no_filter_match_desc') }}
          </p>
          <UButton
            color="neutral"
            variant="soft"
            size="sm"
            @click="resetClientFilters"
          >
            {{ $t('ai_insights.clear_filters') }}
          </UButton>
        </div>
      </template>

      <!-- Ready State Before First Manual Analysis -->
      <div
        v-else-if="!hasAnalyzed && !errorMsg"
        class="glass-panel rounded-2xl p-10 sm:p-14 text-center space-y-4"
      >
        <div class="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center mx-auto">
          <UIcon name="i-heroicons-sparkles" class="w-7 h-7" />
        </div>
        <div class="space-y-1.5 max-w-lg mx-auto">
          <h3 class="text-lg font-extrabold text-slate-900 dark:text-white">
            {{ $t('ai_insights.ready_title') }}
          </h3>
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {{ $t('ai_insights.ready_desc') }}
          </p>
        </div>
        <div class="pt-1">
          <UButton
            color="primary"
            size="md"
            icon="i-heroicons-sparkles"
            class="px-6 rounded-xl font-bold shadow-md shadow-indigo-500/20"
            @click="fetchInsights()"
          >
            {{ $t('ai_insights.analyze_btn') }}
          </UButton>
        </div>
      </div>

      <!-- Empty State (Analyzed Successfully with 0 Items) -->
      <div
        v-else-if="!errorMsg"
        class="glass-panel rounded-2xl p-12 text-center space-y-3"
      >
        <div class="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
          <UIcon name="i-heroicons-sparkles" class="w-6 h-6" />
        </div>
        <h3 class="text-base font-bold text-slate-900 dark:text-white">
          {{ $t('ai_insights.empty_title') }}
        </h3>
        <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {{ $t('ai_insights.empty_desc') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#imports'
import { useAuthEngine } from '../../features/auth/composables/useAuthEngine'
import { useAiInsightEngine } from '../../features/ai-insight/composables/useAiInsightEngine'
import type { AiConsultLang } from '../../features/ai-insight/types'
import AiInsightFilterBar from '../../features/ai-insight/components/AiInsightFilterBar.vue'
import AiInsightSummaryCards from '../../features/ai-insight/components/AiInsightSummaryCards.vue'
import AiInsightResultsToolbar from '../../features/ai-insight/components/AiInsightResultsToolbar.vue'
import AiInsightCardList from '../../features/ai-insight/components/AiInsightCardList.vue'

const { locale } = useI18n()
const localePath = useLocalePath()
const { isAdmin } = useAuthEngine()

const initialLang: AiConsultLang = locale.value === 'en' ? 'en' : 'th'

const {
  items,
  filteredItems,
  pagination,
  summary,
  priorityCounts,
  isLoading,
  hasAnalyzed,
  analyzedDays,
  errorMsg,
  errorStatusCode,
  lastUpdatedAt,
  lang,
  stockItemTotal,
  days,
  searchQuery,
  selectedPriority,
  viewMode,
  fetchInsights
} = useAiInsightEngine(initialLang)

const formattedUpdatedAt = computed(() => {
  if (!lastUpdatedAt.value) return ''
  try {
    const d = new Date(lastUpdatedAt.value)
    if (isNaN(d.getTime())) return ''
    return d.toLocaleTimeString(locale.value === 'th' ? 'th-TH' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  } catch {
    return ''
  }
})

const resetClientFilters = () => {
  searchQuery.value = ''
  selectedPriority.value = 'all'
}

// Sync default consultation language when site locale changes (without auto-calling API)
watch(locale, (newLocale) => {
  const mapped: AiConsultLang = newLocale === 'en' ? 'en' : 'th'
  lang.value = mapped
})
</script>
