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
