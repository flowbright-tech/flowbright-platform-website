import { computed, ref, watch } from 'vue'
import { useState } from '#imports'
import type {
  DashboardInsight,
  DashboardInsightQuery,
  InsightExecutiveHighlight,
  InsightGroupBy,
  InsightMetricLens
} from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'
import { getClientTimezone } from '../../order/composables/useOrderEngine'

export const MAX_INSIGHT_YEAR_SPAN = 10

export const buildInsightQueryParams = (query: DashboardInsightQuery): URLSearchParams => {
  const params = new URLSearchParams()
  const groupBy: InsightGroupBy = query.group_by === 'year' ? 'year' : 'month'
  params.set('group_by', groupBy)

  if (groupBy === 'month') {
    if (query.year && Number.isInteger(query.year) && query.year >= 1970 && query.year <= 2100) {
      params.set('year', String(query.year))
    }
    if (
      query.compare_year &&
      Number.isInteger(query.compare_year) &&
      query.compare_year >= 1970 &&
      query.compare_year <= 2100
    ) {
      params.set('compare_year', String(query.compare_year))
    }
  } else {
    const endYear = query.end_year && Number.isInteger(query.end_year) ? query.end_year : undefined
    let startYear = query.start_year && Number.isInteger(query.start_year) ? query.start_year : undefined

    if (startYear && endYear) {
      if (startYear > endYear) {
        startYear = endYear
      }
      if (endYear - startYear > MAX_INSIGHT_YEAR_SPAN) {
        startYear = endYear - MAX_INSIGHT_YEAR_SPAN
      }
    }

    if (startYear && startYear >= 1970 && startYear <= 2100) {
      params.set('start_year', String(startYear))
    }
    if (endYear && endYear >= 1970 && endYear <= 2100) {
      params.set('end_year', String(endYear))
    }
  }

  const tz = (query.timezone || '').trim() || getClientTimezone()
  if (tz) {
    params.set('timezone', tz)
  }

  return params
}

export const formatInsightCurrency = (val: number | null | undefined): string => {
  const num = Number(val ?? 0)
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(num) ? num : 0)
}

export const formatInsightNumber = (val: number | null | undefined): string => {
  const num = Number(val ?? 0)
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(num) ? num : 0)
}

export const formatInsightSignedCurrency = (val: number | null | undefined): string => {
  const num = Number(val ?? 0)
  if (!Number.isFinite(num) || num === 0) return '฿0.00'
  const sign = num > 0 ? '+' : '-'
  return `${sign}฿${formatInsightNumber(Math.abs(num))}`
}

export const formatInsightGrowth = (pct: number | null | undefined): string => {
  const num = Number(pct ?? 0)
  if (!Number.isFinite(num) || num === 0) return '0.0%'
  const sign = num > 0 ? '+' : ''
  return `${sign}${num.toFixed(1)}%`
}

export const formatInsightCompact = (val: number | null | undefined): string => {
  const num = Number(val ?? 0)
  if (!Number.isFinite(num) || num === 0) return '0'
  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(1)}k`
  return `${sign}${Math.round(abs)}`
}

export const computeExecutiveHighlight = (
  insight: DashboardInsight | null
): InsightExecutiveHighlight | null => {
  if (!insight) return null

  const marginShiftPts = Number(
    ((insight.current_year?.profit_margin_pct ?? 0) - (insight.previous_year?.profit_margin_pct ?? 0)).toFixed(1)
  )

  if (insight.group_by === 'year' && Array.isArray(insight.by_year) && insight.by_year.length > 0) {
    let bestIncome = insight.by_year[0]!
    let bestProfit = insight.by_year[0]!
    for (const row of insight.by_year) {
      if ((row.metrics?.income ?? 0) > (bestIncome.metrics?.income ?? 0)) {
        bestIncome = row
      }
      if ((row.metrics?.profit ?? 0) > (bestProfit.metrics?.profit ?? 0)) {
        bestProfit = row
      }
    }
    return {
      bestIncomeLabel: String(bestIncome.year),
      bestIncomeValue: bestIncome.metrics?.income ?? 0,
      bestProfitLabel: String(bestProfit.year),
      bestProfitValue: bestProfit.metrics?.profit ?? 0,
      marginShiftPts
    }
  }

  if (Array.isArray(insight.by_month) && insight.by_month.length > 0) {
    let bestIncome = insight.by_month[0]!
    let bestProfit = insight.by_month[0]!
    for (const row of insight.by_month) {
      if ((row.current?.income ?? 0) > (bestIncome.current?.income ?? 0)) {
        bestIncome = row
      }
      if ((row.current?.profit ?? 0) > (bestProfit.current?.profit ?? 0)) {
        bestProfit = row
      }
    }
    return {
      bestIncomeLabel: bestIncome.month_label || String(bestIncome.month),
      bestIncomeValue: bestIncome.current?.income ?? 0,
      bestProfitLabel: bestProfit.month_label || String(bestProfit.month),
      bestProfitValue: bestProfit.current?.profit ?? 0,
      marginShiftPts
    }
  }

  return {
    bestIncomeLabel: '-',
    bestIncomeValue: 0,
    bestProfitLabel: '-',
    bestProfitValue: 0,
    marginShiftPts
  }
}

export const getAvailableYears = (currentYear: number = new Date().getFullYear(), count = 8): number[] => {
  const years: number[] = []
  for (let i = 0; i < count; i++) {
    years.push(currentYear - i)
  }
  return years
}

export const useInsightDashboardEngine = () => {
  const { session } = useAuthEngine()
  const { apiFetch } = useApiFetch()

  const nowYear = new Date().getFullYear()

  const insightData = useState<DashboardInsight | null>('srp_insight_dashboard_data', () => null)
  const isLoading = useState<boolean>('srp_insight_dashboard_loading', () => false)
  const errorMsg = useState<string | null>('srp_insight_dashboard_error', () => null)
  const lastUpdatedAt = useState<string | null>('srp_insight_dashboard_updated_at', () => null)

  const groupBy = ref<InsightGroupBy>('month')
  const selectedYear = ref<number>(nowYear)
  const compareYear = ref<number>(nowYear - 1)
  const startYear = ref<number>(nowYear - 2)
  const endYear = ref<number>(nowYear)
  const metricLens = ref<InsightMetricLens>('both')
  const hideEmptyMonths = ref<boolean>(false)

  const clientTimezone = computed(() => getClientTimezone())
  const availableYears = computed(() => getAvailableYears(nowYear, 10))
  const highlight = computed(() => computeExecutiveHighlight(insightData.value))

  const clearInsight = () => {
    insightData.value = null
    errorMsg.value = null
    lastUpdatedAt.value = null
  }

  const fetchInsight = async (overrides?: Partial<DashboardInsightQuery>) => {
    const token = session.value?.token
    if (!token) {
      clearInsight()
      return
    }

    isLoading.value = true
    errorMsg.value = null

    try {
      const activeGroupBy = overrides?.group_by ?? groupBy.value
      const params = buildInsightQueryParams({
        group_by: activeGroupBy,
        year: overrides?.year ?? selectedYear.value,
        compare_year: overrides?.compare_year ?? compareYear.value,
        start_year: overrides?.start_year ?? startYear.value,
        end_year: overrides?.end_year ?? endYear.value,
        timezone: overrides?.timezone ?? clientTimezone.value
      })

      const res = await apiFetch(`/api/v1/dashboard/insight?${params.toString()}`)
      const json = await res.json().catch(() => null)

      if (!res.ok) {
        const msg =
          (json && typeof json.error === 'string' && json.error.trim()) ||
          (json && typeof json.message === 'string' && json.message.trim()) ||
          `Failed to fetch insight dashboard: ${res.status}`
        errorMsg.value = msg
        return
      }

      if (!json || json.success === false || !json.data) {
        errorMsg.value =
          (json && typeof json.error === 'string' && json.error.trim()) ||
          'Unexpected response format from Insight Dashboard API'
        return
      }

      insightData.value = json.data as DashboardInsight
      lastUpdatedAt.value = new Date().toISOString()
    } catch (err: any) {
      errorMsg.value = err?.message || 'Unable to load insight dashboard data'
    } finally {
      isLoading.value = false
    }
  }

  const setGroupBy = (mode: InsightGroupBy) => {
    if (groupBy.value === mode) return
    groupBy.value = mode
    fetchInsight({ group_by: mode })
  }

  const applyYearRangePreset = (spanYears: number) => {
    endYear.value = nowYear
    startYear.value = Math.max(1970, nowYear - Math.min(spanYears - 1, MAX_INSIGHT_YEAR_SPAN))
    if (groupBy.value !== 'year') {
      groupBy.value = 'year'
    }
    fetchInsight({
      group_by: 'year',
      start_year: startYear.value,
      end_year: endYear.value
    })
  }

  if (import.meta.client) {
    watch(() => session.value?.token, (newToken) => {
      if (!newToken) {
        clearInsight()
      }
    })
  }

  return {
    insightData,
    isLoading,
    errorMsg,
    lastUpdatedAt,
    groupBy,
    selectedYear,
    compareYear,
    startYear,
    endYear,
    metricLens,
    hideEmptyMonths,
    clientTimezone,
    availableYears,
    highlight,
    fetchInsight,
    setGroupBy,
    applyYearRangePreset,
    clearInsight
  }
}
