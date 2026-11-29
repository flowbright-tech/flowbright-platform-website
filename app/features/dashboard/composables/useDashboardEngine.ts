import { computed, watch } from 'vue'
import { useState } from '#imports'
import type { DashboardData, DashboardMetric, FinancialPeriodMetrics, FinancialByDate } from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'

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

  // Financial metrics getter (default monthly / overall)
  const currentFinancial = computed<FinancialPeriodMetrics>(() => {
    if (!dashboardData.value?.financial) {
      return { net_revenue: 0, total_cost: 0, total_profit: 0, total_orders: 0 }
    }
    return dashboardData.value.financial.monthly || dashboardData.value.financial.yearly || { net_revenue: 0, total_cost: 0, total_profit: 0, total_orders: 0 }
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
        icon: 'i-heroicons-chart-bar',
        color: 'indigo'
      },
      {
        id: 'orders_summary',
        key: 'orders_summary',
        value: String(ord?.total_orders ?? 0),
        subTextVal: `${ord?.pending_orders ?? 0}`,
        subTextKey: 'pending_label',
        icon: 'i-heroicons-shopping-bag',
        color: 'amber'
      },
      {
        id: 'customer_total',
        key: 'customer_total',
        value: String(cust?.total ?? 0),
        subTextVal: `+${cust?.monthly ?? 0}`,
        subTextKey: 'this_month_label',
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
    currentFinancial,
    dailyFinancialRecords,
    metrics,
    fetchDashboard,
    formatCurrency
  }
}
