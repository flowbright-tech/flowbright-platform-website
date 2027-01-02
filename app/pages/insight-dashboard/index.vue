<template>
  <div class="space-y-5 sm:space-y-6 w-full max-w-[1600px] mx-auto pb-10">
    <!-- Non-Admin Permission Restriction Banner -->
    <div
      v-if="!isAdmin"
      class="p-8 sm:p-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center space-y-4 shadow-sm"
    >
      <UIcon name="i-heroicons-lock-closed" class="w-12 h-12 text-amber-500 mx-auto" />
      <h2 class="text-xl font-bold text-slate-900 dark:text-white">
        {{ $t('insight_dashboard.access_restricted_title') }}
      </h2>
      <p class="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
        {{ $t('insight_dashboard.access_restricted_desc') }}
      </p>
      <UButton color="neutral" variant="outline" :to="localePath('/')" class="font-bold">
        {{ locale === 'th' ? 'กลับไปยังหน้าแรก' : 'Return to Dashboard' }}
      </UButton>
    </div>

    <!-- Admin Content -->
    <template v-else>
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-slate-800/80">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <UIcon name="i-heroicons-presentation-chart-bar" class="w-5 h-5" />
            </div>
            <span>{{ $t('insight_dashboard.title') }}</span>
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {{ $t('insight_dashboard.subtitle') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-500/25">
            <UIcon name="i-heroicons-building-storefront" class="w-4 h-4 text-violet-500" />
            <span>{{ activeBranchScopeLabel }}</span>
          </span>
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
            <UIcon name="i-heroicons-globe-asia-australia" class="w-4 h-4 text-indigo-500" />
            <span>{{ insightData?.timezone || clientTimezone }}</span>
          </span>
          <span
            v-if="formattedUpdatedAt"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 tabular-nums"
          >
            <UIcon name="i-heroicons-clock" class="w-4 h-4 text-slate-400" />
            <span>{{ $t('dashboard.last_updated') }} {{ formattedUpdatedAt }}</span>
          </span>
        </div>
      </div>

      <!-- Comparison Control Studio -->
      <InsightControlBar
        :group-by="groupBy"
        :selected-year="selectedYear"
        :compare-year="compareYear"
        :start-year="startYear"
        :end-year="endYear"
        :selected-month="selectedMonth"
        :compare-month="compareMonth"
        :available-years="availableYears"
        :metric-lens="metricLens"
        :is-loading="isLoading"
        :show-branch-filter="canFilterBranches && branches.length > 0"
        :selected-branch-id="selectedBranchId"
        :branch-options="branchFilterOptions"
        @change-group-by="setGroupBy"
        @update:selected-year="handleSelectedYearChange"
        @update:compare-year="handleCompareYearChange"
        @update:start-year="handleStartYearChange"
        @update:end-year="handleEndYearChange"
        @update:selected-month="handleSelectedMonthChange"
        @update:compare-month="handleCompareMonthChange"
        @update:selected-branch-id="handleBranchChange"
        @update:metric-lens="(val) => (metricLens = val)"
        @apply-range="applyYearRangePreset"
        @refresh="fetchInsight()"
      />

      <!-- Error Banner -->
      <div
        v-if="errorMsg && !isLoading"
        class="p-5 rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div class="flex items-start gap-3">
          <UIcon name="i-heroicons-exclamation-circle" class="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-rose-900 dark:text-rose-200">
              {{ $t('insight_dashboard.error_title') }}
            </h3>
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
          @click="fetchInsight()"
        >
          {{ $t('ai_insights.retry_btn') }}
        </UButton>
      </div>

      <!-- Loading Skeletons -->
      <div v-if="isLoading && !insightData" class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div
            v-for="n in 4"
            :key="`ins-kpi-${n}`"
            class="glass-panel rounded-2xl p-5 space-y-3 animate-pulse"
          >
            <div class="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-7 w-36 rounded bg-slate-200 dark:bg-slate-800" />
            <div class="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
        <div class="glass-panel rounded-2xl p-6 space-y-4 animate-pulse">
          <div class="h-5 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          <div class="h-72 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
        </div>
        <div class="glass-panel rounded-2xl p-6 space-y-3 animate-pulse">
          <div class="h-5 w-56 rounded bg-slate-200 dark:bg-slate-800" />
          <div v-for="r in 5" :key="r" class="h-10 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>

      <!-- Live Insight Visualization -->
      <template v-else-if="insightData">
        <InsightKpiCards
          :insight="insightData"
          :highlight="highlight"
        />

        <InsightComparisonChart
          :insight="insightData"
          :metric-lens="metricLens"
          :selected-month="selectedMonth"
          @select-month="handleSelectedMonthChange"
        />

        <!-- Top Sales Detail & Period Comparison (Products, Categories, Payment Channels) -->
        <InsightTopSalesSection
          v-if="insightData.top_sales"
          :top-sales="insightData.top_sales"
          :sort-by="topSalesSortBy"
          :limit="topSalesLimit"
          :selected-month="selectedMonth"
          @update:sort-by="handleSortByChange"
          @update:limit="handleLimitChange"
          @clear-month="handleSelectedMonthChange(0)"
        />

        <InsightComparisonTable
          :insight="insightData"
          :hide-empty-months="hideEmptyMonths"
          :selected-month="selectedMonth"
          @update:hide-empty-months="(val) => (hideEmptyMonths = val)"
          @select-month="handleSelectedMonthChange"
        />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLocalePath } from '#imports'
import { useAuthEngine } from '../../features/auth/composables/useAuthEngine'
import { useBranchFilter, formatBranchLabel } from '../../composables/useBranchFilter'
import {
  formatInsightDateMMM,
  useInsightDashboardEngine
} from '../../features/insight-dashboard/composables/useInsightDashboardEngine'
import type { InsightSortBy } from '../../features/insight-dashboard/types'
import InsightControlBar from '../../features/insight-dashboard/components/InsightControlBar.vue'
import InsightKpiCards from '../../features/insight-dashboard/components/InsightKpiCards.vue'
import InsightComparisonChart from '../../features/insight-dashboard/components/InsightComparisonChart.vue'
import InsightTopSalesSection from '../../features/insight-dashboard/components/InsightTopSalesSection.vue'
import InsightComparisonTable from '../../features/insight-dashboard/components/InsightComparisonTable.vue'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { isAdmin } = useAuthEngine()
const {
  branches,
  selectedBranchId,
  selectedBranch,
  canFilterBranches,
  isBranchAdmin,
  fetchBranches,
  setSelectedBranchId
} = useBranchFilter()

const {
  insightData,
  isLoading,
  errorMsg,
  lastUpdatedAt,
  groupBy,
  selectedYear,
  compareYear,
  startYear,
  endYear,
  selectedMonth,
  compareMonth,
  topSalesLimit,
  topSalesSortBy,
  metricLens,
  hideEmptyMonths,
  clientTimezone,
  availableYears,
  highlight,
  fetchInsight,
  setGroupBy,
  applyYearRangePreset
} = useInsightDashboardEngine()

const branchFilterOptions = computed(() => {
  const allLabel = branches.value.length > 0
    ? t('dashboard.all_branches_summary_count', { count: branches.value.length })
    : t('dashboard.all_branches_summary')

  return [
    { value: '', label: allLabel },
    ...branches.value.map(branch => ({
      value: branch.id,
      label: formatBranchLabel(branch, locale.value) + (branch.is_main ? ` (${t('dashboard.main_branch_tag')})` : '')
    }))
  ]
})

const activeBranchScopeLabel = computed(() => {
  if (selectedBranch.value) {
    return formatBranchLabel(selectedBranch.value, locale.value)
  }
  if (isBranchAdmin.value) {
    return t('dashboard.assigned_branch_scope')
  }
  return branches.value.length > 0
    ? t('dashboard.all_branches_summary_count', { count: branches.value.length })
    : t('dashboard.all_branches_summary')
})

const formattedUpdatedAt = computed(() => {
  if (!lastUpdatedAt.value) return ''
  try {
    const d = new Date(lastUpdatedAt.value)
    if (isNaN(d.getTime())) return ''
    const datePart = formatInsightDateMMM(lastUpdatedAt.value)
    const timePart = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    return `${datePart} ${timePart}`
  } catch {
    return ''
  }
})

const handleSelectedYearChange = (year: number) => {
  selectedYear.value = year
  if (compareYear.value === year) {
    compareYear.value = year - 1
  }
  fetchInsight({ group_by: 'month', year, compare_year: compareYear.value })
}

const handleCompareYearChange = (year: number) => {
  compareYear.value = year
  fetchInsight({ group_by: 'month', year: selectedYear.value, compare_year: year })
}

const handleStartYearChange = (year: number) => {
  startYear.value = year
  if (year > endYear.value) {
    endYear.value = year
  }
  fetchInsight({ group_by: 'year', start_year: startYear.value, end_year: endYear.value })
}

const handleEndYearChange = (year: number) => {
  endYear.value = year
  if (year < startYear.value) {
    startYear.value = year
  }
  fetchInsight({ group_by: 'year', start_year: startYear.value, end_year: endYear.value })
}

const handleSelectedMonthChange = (month: number) => {
  selectedMonth.value = month
  compareMonth.value = month
  fetchInsight({
    month,
    compare_month: month
  })
}

const handleCompareMonthChange = (month: number) => {
  compareMonth.value = month
  fetchInsight({
    month: selectedMonth.value,
    compare_month: month
  })
}

const handleSortByChange = (sort: InsightSortBy) => {
  topSalesSortBy.value = sort
  fetchInsight({ sort_by: sort })
}

const handleLimitChange = (limit: number) => {
  topSalesLimit.value = limit
  fetchInsight({ limit })
}

const handleBranchChange = (branchId: string) => {
  setSelectedBranchId(branchId)
  fetchInsight({ branch_id: branchId })
}

onMounted(() => {
  if (isAdmin.value) {
    fetchBranches()
    fetchInsight()
  }
})
</script>
