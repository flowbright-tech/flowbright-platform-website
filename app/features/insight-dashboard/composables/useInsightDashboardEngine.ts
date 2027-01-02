import { computed, ref, watch } from 'vue'
import { useState } from '#imports'
import type {
  DashboardInsight,
  DashboardInsightQuery,
  InsightExecutiveHighlight,
  InsightGroupBy,
  InsightMetricLens,
  InsightSortBy,
  TopSalesPeriodRange
} from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'
import { useBranchFilter } from '../../../composables/useBranchFilter'
import { getClientTimezone } from '../../order/composables/useOrderEngine'

export const MAX_INSIGHT_YEAR_SPAN = 10

export const INSIGHT_MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
] as const

/**
 * Formats a month index (1..12), numeric string ("01".."12"), or YYYY-MM string
 * into a readable 3-letter MMM label (Jan-Dec).
 */
export const formatInsightMonthShort = (monthOrLabel: number | string | null | undefined): string => {
  if (monthOrLabel === null || monthOrLabel === undefined) return ''

  if (typeof monthOrLabel === 'number' && Number.isInteger(monthOrLabel)) {
    if (monthOrLabel >= 1 && monthOrLabel <= 12) {
      return INSIGHT_MONTH_SHORT_NAMES[monthOrLabel - 1]!
    }
    return String(monthOrLabel)
  }

  const raw = String(monthOrLabel).trim()
  if (!raw) return ''

  // Direct numeric month ("1".."12" or "01".."12")
  if (/^\d{1,2}$/.test(raw)) {
    const num = parseInt(raw, 10)
    if (num >= 1 && num <= 12) {
      return INSIGHT_MONTH_SHORT_NAMES[num - 1]!
    }
  }

  // YYYY-MM or YYYY-MM-DD
  const ymMatch = raw.match(/^\d{4}-(\d{2})(?:-\d{2})?/)
  if (ymMatch && ymMatch[1]) {
    const num = parseInt(ymMatch[1], 10)
    if (num >= 1 && num <= 12) {
      return INSIGHT_MONTH_SHORT_NAMES[num - 1]!
    }
  }

  // Already a 3-letter or full English month name
  const lower = raw.toLowerCase().slice(0, 3)
  const matched = INSIGHT_MONTH_SHORT_NAMES.find(m => m.toLowerCase() === lower)
  if (matched) return matched

  return raw
}

/**
 * Formats an ISO date string (YYYY-MM-DD or timestamp) as "dd MMM yyyy" (e.g. "01 Jan 2026").
 */
export const formatInsightDateMMM = (dateStr: string | null | undefined): string => {
  if (!dateStr) return ''
  const clean = String(dateStr).trim().split('T')[0] || ''
  const parts = clean.split('-')
  if (parts.length === 3) {
    const year = parseInt(parts[0] || '', 10)
    const month = parseInt(parts[1] || '', 10)
    const day = parseInt(parts[2] || '', 10)
    if (
      Number.isInteger(year) &&
      Number.isInteger(month) &&
      month >= 1 &&
      month <= 12 &&
      Number.isInteger(day) &&
      day >= 1 &&
      day <= 31
    ) {
      const dd = String(day).padStart(2, '0')
      const mmm = INSIGHT_MONTH_SHORT_NAMES[month - 1]!
      return `${dd} ${mmm} ${year}`
    }
  }
  const d = new Date(dateStr)
  if (!isNaN(d.getTime())) {
    const dd = String(d.getDate()).padStart(2, '0')
    const mmm = INSIGHT_MONTH_SHORT_NAMES[d.getMonth()]!
    return `${dd} ${mmm} ${d.getFullYear()}`
  }
  return String(dateStr)
}

/**
 * Formats period labels like "2026-01" into "Jan 2026", "01" into "Jan", or "2026" into "2026".
 */
export const formatInsightPeriodTag = (label: string | null | undefined): string => {
  if (!label) return ''
  const raw = String(label).trim()
  const ymMatch = raw.match(/^(\d{4})-(\d{2})$/)
  if (ymMatch && ymMatch[1] && ymMatch[2]) {
    const mIdx = parseInt(ymMatch[2], 10)
    if (mIdx >= 1 && mIdx <= 12) {
      return `${INSIGHT_MONTH_SHORT_NAMES[mIdx - 1]} ${ymMatch[1]}`
    }
  }
  if (/^\d{1,2}$/.test(raw)) {
    return formatInsightMonthShort(raw)
  }
  return raw
}

/**
 * Formats a TopSalesPeriodRange into a human-readable MMM date span (e.g. "01 Jan 2026 – 31 Jan 2026").
 */
export const formatInsightDateRange = (range: TopSalesPeriodRange | null | undefined): string => {
  if (!range) return ''
  const start = formatInsightDateMMM(range.start_date)
  const end = formatInsightDateMMM(range.end_date)
  if (start && end) {
    return `${start} – ${end}`
  }
  return formatInsightPeriodTag(range.label)
}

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

  if (query.month && Number.isInteger(query.month) && query.month >= 1 && query.month <= 12) {
    params.set('month', String(query.month))
  }
  if (
    query.compare_month &&
    Number.isInteger(query.compare_month) &&
    query.compare_month >= 1 &&
    query.compare_month <= 12
  ) {
    params.set('compare_month', String(query.compare_month))
  }

  if (query.limit && Number.isInteger(query.limit) && query.limit >= 1 && query.limit <= 100) {
    params.set('limit', String(query.limit))
  }

  if (query.sort_by) {
    params.set('sort_by', query.sort_by)
  }

  const branchId = (query.branch_id || '').trim()
  if (branchId) {
    params.set('branch_id', branchId)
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
      bestIncomeLabel: formatInsightMonthShort(bestIncome.month || bestIncome.month_label),
      bestIncomeValue: bestIncome.current?.income ?? 0,
      bestProfitLabel: formatInsightMonthShort(bestProfit.month || bestProfit.month_label),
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
  const { effectiveBranchId } = useBranchFilter()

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
  const selectedMonth = ref<number>(0) // 0 = All Months (Full Year), 1..12 = Jan..Dec
  const compareMonth = ref<number>(0)
  const topSalesLimit = ref<number>(10)
  const topSalesSortBy = ref<InsightSortBy>('income')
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
      const activeMonth = overrides?.month !== undefined ? overrides.month : selectedMonth.value
      const activeCompareMonth =
        overrides?.compare_month !== undefined
          ? overrides.compare_month
          : activeMonth > 0
            ? (compareMonth.value || activeMonth)
            : 0
      const activeBranchId =
        overrides?.branch_id !== undefined ? overrides.branch_id : effectiveBranchId.value

      const params = buildInsightQueryParams({
        group_by: activeGroupBy,
        year: overrides?.year ?? selectedYear.value,
        compare_year: overrides?.compare_year ?? compareYear.value,
        start_year: overrides?.start_year ?? startYear.value,
        end_year: overrides?.end_year ?? endYear.value,
        month: activeMonth > 0 ? activeMonth : undefined,
        compare_month: activeCompareMonth > 0 ? activeCompareMonth : undefined,
        limit: overrides?.limit ?? topSalesLimit.value,
        sort_by: overrides?.sort_by ?? topSalesSortBy.value,
        branch_id: activeBranchId || undefined,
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
    applyYearRangePreset,
    clearInsight
  }
}
