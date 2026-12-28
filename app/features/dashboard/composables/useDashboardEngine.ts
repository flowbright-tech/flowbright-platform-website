import { computed, ref, watch } from 'vue'
import { useState } from '#imports'
import type { DashboardData, DashboardMetric, DashboardPeriod, FinancialPeriodMetrics, FinancialByDate } from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'

/**
 * Safely computes profit margin percentage rounded to 1 decimal place
 */
export const calculateProfitMarginPct = (revenue: number, profit: number): number => {
  if (!revenue || revenue <= 0) return 0
  const pct = (profit / revenue) * 100
  return Number.isFinite(pct) ? Number(pct.toFixed(1)) : 0
}

/**
 * Formats THB currency with 2 decimal places (e.g. ฿23,700.00)
 */
export const formatDashboardCurrency = (val: number): string => {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(val || 0)
}

/**
 * Formats numeric values with thousands separators and 2 decimal places (e.g. 23,700.00)
 */
export const formatDecimalNumber = (val: number): string => {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(val || 0)
}

/**
 * Formats numeric chart data values compactly for always-visible SVG labels (e.g. 23.7k, 1.2M)
 */
export const formatCompactChartValue = (val: number): string => {
  if (!Number.isFinite(val) || val === 0) return '0'
  const sign = val < 0 ? '-' : ''
  const absVal = Math.abs(val)
  if (absVal >= 1000000) return `${sign}${(absVal / 1000000).toFixed(1)}M`
  if (absVal >= 1000) return `${sign}${(absVal / 1000).toFixed(1)}k`
  return `${sign}${Math.round(absVal)}`
}

/**
 * Computes non-overlapping Y coordinates for paired Income & Profit bar labels.
 * Lifts the taller bar's label when the two bars are close both horizontally and vertically.
 */
export const resolveBarPairLabelPositions = (
  yIncome: number,
  yProfit: number,
  hasIncome: boolean,
  hasProfit: boolean,
  centerGap: number,
  options?: {
    minTopY?: number
    minVerticalGap?: number
    minHorizontalClearance?: number
  }
): { incomeLabelY: number; profitLabelY: number } => {
  const minTopY = options?.minTopY ?? 22
  const minVerticalGap = options?.minVerticalGap ?? 13
  const minHorizontalClearance = options?.minHorizontalClearance ?? 38

  let incomeLabelY = Math.max(yIncome - 6, minTopY)
  let profitLabelY = Math.max(yProfit - 6, minTopY)

  if (
    hasIncome &&
    hasProfit &&
    centerGap < minHorizontalClearance &&
    Math.abs(incomeLabelY - profitLabelY) < minVerticalGap
  ) {
    if (yIncome <= yProfit) {
      incomeLabelY = Math.max(profitLabelY - minVerticalGap, minTopY)
      if (profitLabelY - incomeLabelY < minVerticalGap) {
        profitLabelY = incomeLabelY + minVerticalGap
      }
    } else {
      profitLabelY = Math.max(incomeLabelY - minVerticalGap, minTopY)
      if (incomeLabelY - profitLabelY < minVerticalGap) {
        incomeLabelY = profitLabelY + minVerticalGap
      }
    }
  }

  return { incomeLabelY, profitLabelY }
}

/**
 * Computes non-overlapping Y coordinates for Actual & Forecast line labels at the same X coordinate.
 * Keeps the higher value label above its point and places the lower value label below its point when close.
 */
export const resolveDualLineLabelPositions = (
  yActual: number,
  yForecast: number,
  hasActual: boolean,
  hasForecast: boolean,
  options?: {
    minTopY?: number
    maxBottomY?: number
    minVerticalGap?: number
  }
): { actualLabelY: number; forecastLabelY: number } => {
  const minTopY = options?.minTopY ?? 24
  const maxBottomY = options?.maxBottomY ?? 212
  const minVerticalGap = options?.minVerticalGap ?? 15

  let actualLabelY = Math.max(yActual - 11, minTopY)
  let forecastLabelY = Math.max(yForecast - 10, minTopY)

  if (hasActual && hasForecast && Math.abs(actualLabelY - forecastLabelY) < minVerticalGap) {
    if (yActual <= yForecast) {
      actualLabelY = Math.max(yActual - 12, minTopY)
      const belowForecastY = yForecast + 18
      if (belowForecastY <= maxBottomY) {
        forecastLabelY = belowForecastY
      } else {
        forecastLabelY = Math.max(yForecast - 10, minTopY + minVerticalGap)
        actualLabelY = Math.max(forecastLabelY - minVerticalGap, minTopY)
      }
    } else {
      forecastLabelY = Math.max(yForecast - 12, minTopY)
      const belowActualY = yActual + 18
      if (belowActualY <= maxBottomY) {
        actualLabelY = belowActualY
      } else {
        actualLabelY = Math.max(yActual - 10, minTopY + minVerticalGap)
        forecastLabelY = Math.max(actualLabelY - minVerticalGap, minTopY)
      }
    }
  }

  return { actualLabelY, forecastLabelY }
}

/**
 * Computes responsive SVG width and whether horizontal scrolling is truly needed.
 * Expands the SVG coordinate width to fill large screens cleanly (zero dead whitespace,
 * zero distortion, zero unnecessary scrollbar) and only enables horizontal scrolling
 * when the viewport is narrower than the minimum readable width for the dataset.
 */
export const computeResponsiveChartDimensions = (
  containerWidth: number,
  itemCount: number,
  options: {
    minItemWidth: number
    horizontalChrome: number
    fallbackWidth?: number
    minSvgWidth?: number
  }
): {
  svgWidth: number
  needsHorizontalScroll: boolean
} => {
  const fallbackWidth = options.fallbackWidth ?? 960
  const minSvgWidth = options.minSvgWidth ?? 320
  const safeCount = Math.max(0, itemCount)
  const minRequiredWidth = Math.max(minSvgWidth, safeCount * options.minItemWidth + options.horizontalChrome)
  const effectiveContainerWidth = containerWidth > 0 ? Math.floor(containerWidth) : fallbackWidth

  if (effectiveContainerWidth >= minRequiredWidth) {
    return {
      svgWidth: effectiveContainerWidth,
      needsHorizontalScroll: false
    }
  }

  return {
    svgWidth: Math.ceil(minRequiredWidth),
    needsHorizontalScroll: true
  }
}

/**
 * Formats a date string (YYYY-MM-DD or ISO) to show only the day of month (e.g. "29")
 */
export const formatDailyChartDayLabel = (dateStr: string): string => {
  if (!dateStr) return ''
  const cleanStr = dateStr.split('T')[0] || ''
  const parts = cleanStr.split('-')
  if (parts.length === 3) {
    const day = parseInt(parts[2] || '', 10)
    if (!isNaN(day) && day >= 1 && day <= 31) {
      return String(day)
    }
  }
  const dateObj = new Date(dateStr)
  if (!isNaN(dateObj.getTime())) {
    return String(dateObj.getDate())
  }
  return dateStr
}

/**
 * Resolves the month label shown on the Daily Revenue & Net Profit Breakdown chart title
 */
export const formatDailyChartMonthTitle = (
  dates: string[],
  locale: string = 'en',
  fallbackDate: Date = new Date()
): string => {
  const parseYearMonth = (raw: string): { year: number; monthIdx: number } | null => {
    if (!raw) return null
    const cleanStr = raw.split('T')[0] || ''
    const parts = cleanStr.split('-')
    if (parts.length >= 2) {
      const year = parseInt(parts[0] || '', 10)
      const monthIdx = parseInt(parts[1] || '', 10) - 1
      if (!isNaN(year) && !isNaN(monthIdx) && monthIdx >= 0 && monthIdx <= 11) {
        return { year, monthIdx }
      }
    }
    const d = new Date(raw)
    if (!isNaN(d.getTime())) {
      return { year: d.getFullYear(), monthIdx: d.getMonth() }
    }
    return null
  }

  const parsed = (dates || [])
    .map(parseYearMonth)
    .filter((item): item is { year: number; monthIdx: number } => item !== null)

  const intlLocale = locale === 'th' ? 'th-TH-u-ca-gregory' : 'en-US'

  if (parsed.length === 0) {
    return new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(fallbackDate)
  }

  const first = parsed[0]!
  const last = parsed[parsed.length - 1]!

  if (first.year === last.year && first.monthIdx === last.monthIdx) {
    return new Intl.DateTimeFormat(intlLocale, { month: 'long', year: 'numeric' }).format(
      new Date(first.year, first.monthIdx, 1)
    )
  }

  const shortFmt = new Intl.DateTimeFormat(intlLocale, { month: 'short', year: 'numeric' })
  return `${shortFmt.format(new Date(first.year, first.monthIdx, 1))} - ${shortFmt.format(new Date(last.year, last.monthIdx, 1))}`
}

export const useDashboardEngine = () => {
  const { session } = useAuthEngine()
  const { apiFetch } = useApiFetch()

  const dashboardData = useState<DashboardData | null>('srp_dashboard_data', () => null)
  const isLoading = useState<boolean>('srp_dashboard_loading', () => false)
  const errorMsg = useState<string | null>('srp_dashboard_error', () => null)
  const lastUpdatedAt = useState<string | null>('srp_dashboard_updated_at', () => null)
  const selectedPeriod = ref<DashboardPeriod>('monthly')

  const fetchDashboard = async () => {
    const token = session.value?.token
    if (!token) {
      dashboardData.value = null
      return
    }

    isLoading.value = true
    errorMsg.value = null

    try {
      const res = await apiFetch('/api/v1/dashboard')
      if (!res.ok) {
        throw new Error(`Failed to fetch dashboard metrics: ${res.status} ${res.statusText}`)
      }

      const json = await res.json()
      if (json.success && json.data) {
        dashboardData.value = json.data
        lastUpdatedAt.value = new Date().toISOString()
      } else {
        throw new Error(json.message || 'API returned unexpected payload structure')
      }
    } catch (err: any) {
      console.error('Error fetching dashboard:', err)
      errorMsg.value = err.message || 'An error occurred while loading executive dashboard'
    } finally {
      isLoading.value = false
    }
  }

  // Financial metrics getter based on active period (default: monthly)
  const currentFinancial = computed<FinancialPeriodMetrics>(() => {
    const empty: FinancialPeriodMetrics = { net_revenue: 0, total_cost: 0, total_profit: 0, total_orders: 0 }
    if (!dashboardData.value?.financial) {
      return empty
    }
    const fin = dashboardData.value.financial
    if (selectedPeriod.value === 'daily') {
      return fin.daily || empty
    }
    if (selectedPeriod.value === 'yearly') {
      return fin.yearly || fin.monthly || empty
    }
    return fin.monthly || fin.yearly || empty
  })

  // Customer growth for selected period
  const currentPeriodCustomers = computed<number>(() => {
    const cust = dashboardData.value?.customers
    if (!cust) return 0
    if (selectedPeriod.value === 'daily') return cust.daily ?? 0
    if (selectedPeriod.value === 'yearly') return cust.yearly ?? 0
    return cust.monthly ?? 0
  })

  // Active profit margin percentage
  const profitMarginPct = computed<number>(() => {
    return calculateProfitMarginPct(currentFinancial.value.net_revenue, currentFinancial.value.total_profit)
  })

  // Daily by_date records
  const dailyFinancialRecords = computed<FinancialByDate[]>(() => {
    return dashboardData.value?.financial?.by_date || []
  })

  // Format THB currency with 2 decimal places
  const formatCurrency = (val: number): string => {
    return formatDashboardCurrency(val)
  }

  // Key metrics for top metric cards
  const metrics = computed<DashboardMetric[]>(() => {
    const fin = currentFinancial.value
    const cust = dashboardData.value?.customers
    const ord = dashboardData.value?.orders
    const margin = profitMarginPct.value

    const customerSubKey =
      selectedPeriod.value === 'daily'
        ? 'today_label'
        : selectedPeriod.value === 'yearly'
          ? 'this_year_label'
          : 'this_month_label'

    return [
      {
        id: 'net_revenue',
        key: 'net_revenue',
        value: formatCurrency(fin.net_revenue),
        subTextKey: 'cost_prefix',
        subTextVal: formatCurrency(fin.total_cost),
        icon: 'i-heroicons-banknotes',
        color: 'emerald'
      },
      {
        id: 'total_profit',
        key: 'total_profit',
        value: formatCurrency(fin.total_profit),
        subTextVal: `${fin.total_orders}`,
        subTextKey: 'completed_orders',
        badgeText: fin.net_revenue > 0 ? `${margin.toFixed(1)}%` : undefined,
        badgeTone: margin >= 30 ? 'success' : margin > 0 ? 'warning' : 'error',
        icon: 'i-heroicons-chart-bar',
        color: 'indigo'
      },
      {
        id: 'orders_summary',
        key: 'orders_summary',
        value: new Intl.NumberFormat('en-US').format(ord?.total_orders ?? 0),
        subTextVal: `${ord?.pending_orders ?? 0}`,
        subTextKey: 'pending_label',
        badgeText: ord?.daily_orders ? `+${ord.daily_orders}` : undefined,
        badgeTone: 'info',
        icon: 'i-heroicons-shopping-bag',
        color: 'amber'
      },
      {
        id: 'customer_total',
        key: 'customer_total',
        value: new Intl.NumberFormat('en-US').format(cust?.total ?? 0),
        subTextVal: `+${currentPeriodCustomers.value}`,
        subTextKey: customerSubKey,
        icon: 'i-heroicons-user-group',
        color: 'sky'
      }
    ]
  })

  // Watch session token changes only (page mount triggers explicit single fetch)
  if (import.meta.client) {
    watch(() => session.value?.token, (newToken) => {
      if (newToken) {
        fetchDashboard()
      } else {
        dashboardData.value = null
      }
    })
  }

  return {
    dashboardData,
    isLoading,
    errorMsg,
    lastUpdatedAt,
    selectedPeriod,
    currentFinancial,
    profitMarginPct,
    dailyFinancialRecords,
    metrics,
    fetchDashboard,
    formatCurrency
  }
}
