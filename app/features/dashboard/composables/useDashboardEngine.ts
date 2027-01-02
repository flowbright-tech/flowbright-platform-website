import { computed, ref, watch } from 'vue'
import { useState } from '#imports'
import type {
  DashboardData,
  DashboardMetric,
  DashboardPeriod,
  FinancialPeriodMetrics,
  FinancialByDate,
  PaymentMethodIncomeItem
} from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'
import { useBranchFilter } from '../../../composables/useBranchFilter'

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

export interface PaymentPieSlice {
  key: string
  paymentMethod: string
  income: number
  profit: number
  profitMarginPct: number
  totalOrders: number
  averageOrderValue: number
  sharePct: number
  orderSharePct: number
  color: string
  bgClass: string
  startAngle: number
  endAngle: number
  midAngle: number
  labelX: number
  labelY: number
  path: string
  isFullCircle: boolean
}

const PAYMENT_CHANNEL_PALETTE: Record<string, { color: string; bgClass: string }> = {
  cash: { color: '#10b981', bgClass: 'bg-emerald-500' },
  credit_card: { color: '#6366f1', bgClass: 'bg-indigo-500' },
  internet_banking: { color: '#0ea5e9', bgClass: 'bg-sky-500' },
  bank_transfer: { color: '#0ea5e9', bgClass: 'bg-sky-500' },
  promptpay: { color: '#8b5cf6', bgClass: 'bg-violet-500' },
  qr: { color: '#8b5cf6', bgClass: 'bg-violet-500' },
  transfer: { color: '#0ea5e9', bgClass: 'bg-sky-500' },
  unknown: { color: '#94a3b8', bgClass: 'bg-slate-400' }
}

const FALLBACK_PIE_PALETTE: Array<{ color: string; bgClass: string }> = [
  { color: '#f59e0b', bgClass: 'bg-amber-500' },
  { color: '#ec4899', bgClass: 'bg-pink-500' },
  { color: '#14b8a6', bgClass: 'bg-teal-500' },
  { color: '#f97316', bgClass: 'bg-orange-500' },
  { color: '#a855f7', bgClass: 'bg-purple-500' }
]

export const getPaymentChannelColor = (method: string, index: number): { color: string; bgClass: string } => {
  const normalized = (method || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (PAYMENT_CHANNEL_PALETTE[normalized]) {
    return PAYMENT_CHANNEL_PALETTE[normalized]!
  }
  return FALLBACK_PIE_PALETTE[index % FALLBACK_PIE_PALETTE.length]!
}

const polarToCartesian = (cx: number, cy: number, radius: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad)
  }
}

const describeDonutArc = (
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
): string => {
  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle)
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle)
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle)
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle)
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z'
  ].join(' ')
}

/**
 * Builds SVG donut/pie chart slices for income by payment channel.
 */
export const buildPaymentPieSlices = (
  items: PaymentMethodIncomeItem[],
  options?: { cx?: number; cy?: number; outerRadius?: number; innerRadius?: number }
): PaymentPieSlice[] => {
  const cx = options?.cx ?? 120
  const cy = options?.cy ?? 120
  const outerRadius = options?.outerRadius ?? 100
  const innerRadius = options?.innerRadius ?? 58
  const labelRadius = (outerRadius + innerRadius) / 2

  const valid = (items || [])
    .filter(item => Number(item.income ?? 0) > 0)
    .sort((a, b) => Number(b.income ?? 0) - Number(a.income ?? 0))

  const totalIncome = valid.reduce((sum, item) => sum + Number(item.income ?? 0), 0)
  if (valid.length === 0 || totalIncome <= 0) return []

  let currentAngle = 0
  return valid.map((item, idx) => {
    const income = Number(item.income ?? 0)
    const sharePct =
      item.income_share_pct && item.income_share_pct > 0
        ? Number(item.income_share_pct)
        : Number(((income / totalIncome) * 100).toFixed(1))

    const sweepAngle = (income / totalIncome) * 360
    const isFullCircle = valid.length === 1 || sweepAngle >= 359.9
    const startAngle = currentAngle
    const endAngle = isFullCircle ? 359.99 : currentAngle + sweepAngle
    const midAngle = isFullCircle ? 0 : startAngle + sweepAngle / 2
    currentAngle += sweepAngle

    const labelPt = polarToCartesian(cx, cy, labelRadius, midAngle)
    const palette = getPaymentChannelColor(item.payment_method, idx)

    return {
      key: `${item.payment_method}-${idx}`,
      paymentMethod: item.payment_method || 'Unknown',
      income,
      profit: Number(item.profit ?? 0),
      profitMarginPct: Number(item.profit_margin_pct ?? 0),
      totalOrders: Number(item.total_orders ?? 0),
      averageOrderValue: Number(item.average_order_value ?? 0),
      sharePct,
      orderSharePct: Number(item.order_share_pct ?? 0),
      color: palette.color,
      bgClass: palette.bgClass,
      startAngle,
      endAngle,
      midAngle,
      labelX: labelPt.x,
      labelY: labelPt.y,
      path: isFullCircle
        ? ''
        : describeDonutArc(cx, cy, outerRadius, innerRadius, startAngle, endAngle),
      isFullCircle
    }
  })
}

export const formatPaymentChannelLabel = (
  method: string,
  t: (key: string) => string
): string => {
  const normalized = (method || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
  switch (normalized) {
    case 'cash':
      return t('orders.payment_cash') || 'Cash'
    case 'credit_card':
      return t('orders.payment_credit_card') || 'Credit Card'
    case 'internet_banking':
    case 'bank_transfer':
    case 'transfer':
      return t('orders.payment_internet_banking') || 'Internet Banking'
    case 'promptpay':
    case 'qr':
      return t('dashboard.payment_promptpay') || 'PromptPay / QR'
    case 'unknown':
    case '':
      return t('dashboard.payment_unknown') || 'Other / Unspecified'
    default:
      return method
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase())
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
  const { effectiveBranchId } = useBranchFilter()

  const dashboardData = useState<DashboardData | null>('srp_dashboard_data', () => null)
  const isLoading = useState<boolean>('srp_dashboard_loading', () => false)
  const errorMsg = useState<string | null>('srp_dashboard_error', () => null)
  const lastUpdatedAt = useState<string | null>('srp_dashboard_updated_at', () => null)
  const selectedPeriod = ref<DashboardPeriod>('monthly')

  const fetchDashboard = async (branchIdOverride?: string) => {
    const token = session.value?.token
    if (!token) {
      dashboardData.value = null
      return
    }

    isLoading.value = true
    errorMsg.value = null

    try {
      const targetBranchId =
        branchIdOverride !== undefined ? branchIdOverride.trim() : effectiveBranchId.value
      const url = targetBranchId
        ? `/api/v1/dashboard?branch_id=${encodeURIComponent(targetBranchId)}`
        : '/api/v1/dashboard'

      const res = await apiFetch(url)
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

  // Payment channel income breakdown for active period
  const currentPaymentMethods = computed<PaymentMethodIncomeItem[]>(() => {
    const pm = dashboardData.value?.income_by_payment_method
    if (!pm) return []
    if (selectedPeriod.value === 'daily') return pm.daily || []
    if (selectedPeriod.value === 'yearly') return pm.yearly || []
    return pm.monthly || []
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
    currentPaymentMethods,
    metrics,
    fetchDashboard,
    formatCurrency
  }
}
