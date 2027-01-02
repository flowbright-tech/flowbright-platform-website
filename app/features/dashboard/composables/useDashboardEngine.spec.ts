import { ref } from 'vue'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import {
  useDashboardEngine,
  buildPaymentPieSlices,
  calculateProfitMarginPct,
  computeResponsiveChartDimensions,
  formatCompactChartValue,
  formatDashboardCurrency,
  formatDecimalNumber,
  formatDailyChartDayLabel,
  formatDailyChartMonthTitle,
  resolveBarPairLabelPositions,
  resolveDualLineLabelPositions
} from './useDashboardEngine'
import type { DashboardData } from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'

vi.mock('#imports', async (importOriginal) => {
  const actual = await importOriginal() as any
  const activeRefs = new Map()
  return {
    ...actual,
    useState: (key: string, init: () => any) => {
      if (!activeRefs.has(key)) {
        activeRefs.set(key, ref(init()))
      }
      return activeRefs.get(key)
    },
    useRuntimeConfig: () => ({
      public: {
        apiDomain: 'https://flowbright-platform-api.onrender.com'
      }
    }),
    useToast: () => ({
      add: vi.fn()
    }),
    useI18n: () => ({
      t: (key: string) => key,
      te: () => false
    })
  }
})

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('Dashboard Analytics Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should provide 4 default executive metrics', () => {
    const { metrics } = useDashboardEngine()
    expect(metrics.value.length).toBe(4)
  })

  it('should correctly format currency values with 2 decimal places', () => {
    const { formatCurrency } = useDashboardEngine()
    expect(formatCurrency(23700)).toContain('23,700.00')
    expect(formatDashboardCurrency(1250.5)).toContain('1,250.50')
    expect(formatDashboardCurrency(0)).toContain('0.00')
  })

  it('should format Net Revenue, Total Net Profit, and Cost metrics with 2 decimal places', () => {
    const { dashboardData, metrics } = useDashboardEngine()
    dashboardData.value = {
      financial: {
        daily: { net_revenue: 100, total_cost: 20, total_profit: 80, total_orders: 1 },
        monthly: { net_revenue: 23700.5, total_cost: 800.25, total_profit: 22900.25, total_orders: 5 },
        yearly: { net_revenue: 23700.5, total_cost: 800.25, total_profit: 22900.25, total_orders: 5 },
        by_date: [],
        by_month: []
      },
      customers: { total: 6, daily: 0, monthly: 3, yearly: 6, by_date: [], by_month: [] },
      orders: { pending_orders: 4, daily_orders: 0, total_orders: 5 },
      forecast_trend: [],
      top_sales_packages: [],
      low_stock_items: []
    }

    const netRevenueMetric = metrics.value.find(m => m.id === 'net_revenue')
    const totalProfitMetric = metrics.value.find(m => m.id === 'total_profit')

    expect(String(netRevenueMetric?.value)).toContain('23,700.50')
    expect(String(netRevenueMetric?.subTextVal)).toContain('800.25')
    expect(String(totalProfitMetric?.value)).toContain('22,900.25')
  })

  it('should format chart numbers with 2 decimal places and day-only X-axis labels', () => {
    expect(formatDecimalNumber(15420)).toBe('15,420.00')
    expect(formatDecimalNumber(980.4)).toBe('980.40')
    expect(formatDailyChartDayLabel('2026-11-05')).toBe('5')
    expect(formatDailyChartDayLabel('2026-11-29T10:30:00Z')).toBe('29')
  })

  it('should resolve month name for Daily Revenue & Net Profit Breakdown chart title', () => {
    expect(formatDailyChartMonthTitle(['2026-11-01', '2026-11-29'], 'en')).toBe('November 2026')
    expect(formatDailyChartMonthTitle(['2026-11-01', '2026-11-29'], 'th')).toContain('2026')
    expect(formatDailyChartMonthTitle(['2026-10-28', '2026-11-03'], 'en')).toBe('Oct 2026 - Nov 2026')
    expect(formatDailyChartMonthTitle([], 'en', new Date(2026, 10, 15))).toBe('November 2026')
  })

  it('should calculate current financial metrics for dashboard', () => {
    const { dashboardData, currentFinancial } = useDashboardEngine()
    const mockData: DashboardData = {
      financial: {
        daily: { net_revenue: 100, total_cost: 20, total_profit: 80, total_orders: 1 },
        monthly: { net_revenue: 23700, total_cost: 800, total_profit: 22900, total_orders: 5 },
        yearly: { net_revenue: 23700, total_cost: 800, total_profit: 22900, total_orders: 5 },
        by_date: [],
        by_month: []
      },
      customers: { total: 6, daily: 0, monthly: 3, yearly: 6, by_date: [], by_month: [] },
      orders: { pending_orders: 4, daily_orders: 0, total_orders: 5 },
      forecast_trend: [],
      top_sales_packages: [],
      low_stock_items: []
    }

    dashboardData.value = mockData
    expect(currentFinancial.value.net_revenue).toBe(23700)
    expect(currentFinancial.value.total_profit).toBe(22900)
  })

  it('should switch financial and customer metrics cleanly across daily, monthly, and yearly periods', () => {
    const { dashboardData, selectedPeriod, currentFinancial, metrics, profitMarginPct } = useDashboardEngine()
    dashboardData.value = {
      financial: {
        daily: { net_revenue: 1000, total_cost: 400, total_profit: 600, total_orders: 2 },
        monthly: { net_revenue: 25000, total_cost: 10000, total_profit: 15000, total_orders: 40 },
        yearly: { net_revenue: 300000, total_cost: 120000, total_profit: 180000, total_orders: 480 },
        by_date: [],
        by_month: []
      },
      customers: { total: 120, daily: 2, monthly: 18, yearly: 95, by_date: [], by_month: [] },
      orders: { pending_orders: 4, daily_orders: 2, total_orders: 480 },
      forecast_trend: [],
      top_sales_packages: [],
      low_stock_items: []
    }

    selectedPeriod.value = 'daily'
    expect(currentFinancial.value.net_revenue).toBe(1000)
    expect(profitMarginPct.value).toBe(60)
    expect(metrics.value.find(m => m.id === 'customer_total')?.subTextVal).toBe('+2')
    expect(metrics.value.find(m => m.id === 'customer_total')?.subTextKey).toBe('today_label')

    selectedPeriod.value = 'yearly'
    expect(currentFinancial.value.net_revenue).toBe(300000)
    expect(metrics.value.find(m => m.id === 'customer_total')?.subTextVal).toBe('+95')
    expect(metrics.value.find(m => m.id === 'customer_total')?.subTextKey).toBe('this_year_label')

    expect(calculateProfitMarginPct(0, 0)).toBe(0)
    expect(calculateProfitMarginPct(500, 125)).toBe(25)
  })

  it('should format compact chart values cleanly for always-visible labels', () => {
    expect(formatCompactChartValue(0)).toBe('0')
    expect(formatCompactChartValue(850)).toBe('850')
    expect(formatCompactChartValue(23700)).toBe('23.7k')
    expect(formatCompactChartValue(1500000)).toBe('1.5M')
    expect(formatCompactChartValue(-2500)).toBe('-2.5k')
  })

  it('should prevent overlapping bar chart number labels when income and profit are close', () => {
    // Close heights and narrow horizontal center gap -> stagger higher bar label upward
    const staggered = resolveBarPairLabelPositions(100, 104, true, true, 22)
    expect(Math.abs(staggered.incomeLabelY - staggered.profitLabelY)).toBeGreaterThanOrEqual(13)
    expect(staggered.incomeLabelY).toBeLessThan(staggered.profitLabelY)

    // Well-separated heights -> keep both right above their bars
    const separated = resolveBarPairLabelPositions(80, 160, true, true, 22)
    expect(separated.incomeLabelY).toBe(74)
    expect(separated.profitLabelY).toBe(154)

    // Wide horizontal clearance -> no vertical stagger needed
    const wideGap = resolveBarPairLabelPositions(100, 102, true, true, 44)
    expect(wideGap.incomeLabelY).toBe(94)
    expect(wideGap.profitLabelY).toBe(96)
  })

  it('should prevent overlapping line chart number labels when actual and forecast are close', () => {
    // Close values in middle of chart -> higher above, lower below
    const closeMid = resolveDualLineLabelPositions(110, 114, true, true)
    expect(closeMid.actualLabelY).toBe(98)
    expect(closeMid.forecastLabelY).toBe(132)
    expect(Math.abs(closeMid.forecastLabelY - closeMid.actualLabelY)).toBeGreaterThanOrEqual(15)

    // Close values near bottom baseline -> stack above so baseline isn't crossed
    const closeBottom = resolveDualLineLabelPositions(205, 208, true, true)
    expect(closeBottom.forecastLabelY).toBeLessThanOrEqual(212)
    expect(closeBottom.actualLabelY).toBeLessThan(closeBottom.forecastLabelY)
    expect(closeBottom.forecastLabelY - closeBottom.actualLabelY).toBeGreaterThanOrEqual(15)

    // Far apart -> both stay above their own nodes
    const farApart = resolveDualLineLabelPositions(70, 150, true, true)
    expect(farApart.actualLabelY).toBe(59)
    expect(farApart.forecastLabelY).toBe(140)
  })

  it('should expand chart SVG to fill large screens without horizontal scroll, and only scroll on narrow viewports', () => {
    // Large desktop screen (1440px container) with 31 days -> fills full width, no horizontal scroll
    const largeScreen = computeResponsiveChartDimensions(1440, 31, {
      minItemWidth: 28,
      horizontalChrome: 76
    })
    expect(largeScreen.svgWidth).toBe(1440)
    expect(largeScreen.needsHorizontalScroll).toBe(false)

    // Standard desktop (1080px container) with 12 forecast months -> fills full width, no horizontal scroll
    const desktopForecast = computeResponsiveChartDimensions(1080, 12, {
      minItemWidth: 56,
      horizontalChrome: 82
    })
    expect(desktopForecast.svgWidth).toBe(1080)
    expect(desktopForecast.needsHorizontalScroll).toBe(false)

    // Narrow mobile screen (360px container) with 31 days -> enables scroll at minimum readable width
    const mobileScreen = computeResponsiveChartDimensions(360, 31, {
      minItemWidth: 28,
      horizontalChrome: 76
    })
    expect(mobileScreen.svgWidth).toBe(944)
    expect(mobileScreen.needsHorizontalScroll).toBe(true)

    // Narrow mobile screen (360px container) with 5 days -> still fits without scroll
    const mobileFewDays = computeResponsiveChartDimensions(360, 5, {
      minItemWidth: 28,
      horizontalChrome: 76
    })
    expect(mobileFewDays.svgWidth).toBe(360)
    expect(mobileFewDays.needsHorizontalScroll).toBe(false)
  })

  it('should build pie chart slices for income by payment channel and switch by active period', () => {
    const slices = buildPaymentPieSlices([
      {
        payment_method: 'cash',
        total_sales: 60000,
        discount: 0,
        income: 60000,
        total_cost: 20000,
        profit: 40000,
        profit_margin_pct: 66.7,
        total_orders: 40,
        average_order_value: 1500,
        income_share_pct: 60,
        order_share_pct: 50
      },
      {
        payment_method: 'credit_card',
        total_sales: 40000,
        discount: 0,
        income: 40000,
        total_cost: 15000,
        profit: 25000,
        profit_margin_pct: 62.5,
        total_orders: 40,
        average_order_value: 1000,
        income_share_pct: 40,
        order_share_pct: 50
      }
    ])

    expect(slices).toHaveLength(2)
    expect(slices[0]?.paymentMethod).toBe('cash')
    expect(slices[0]?.sharePct).toBe(60)
    expect(slices[0]?.isFullCircle).toBe(false)
    expect(slices[0]?.path).toContain('A 100 100')
    expect(slices[1]?.paymentMethod).toBe('credit_card')

    // Single payment method renders full circle
    const single = buildPaymentPieSlices([
      {
        payment_method: 'internet_banking',
        total_sales: 10000,
        discount: 0,
        income: 10000,
        total_cost: 4000,
        profit: 6000,
        profit_margin_pct: 60,
        total_orders: 5,
        average_order_value: 2000,
        income_share_pct: 100,
        order_share_pct: 100
      }
    ])
    expect(single).toHaveLength(1)
    expect(single[0]?.isFullCircle).toBe(true)
  })

  it('should pass branch_id when filtering by branch and omit it for all-branches summary', async () => {
    const { login } = useAuthEngine()
    login('admin@flowbright.co', 'jwt-admin-token', 'tenant-bkk-01')

    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        statusCode: 200,
        data: {
          financial: {
            daily: { net_revenue: 100, total_cost: 20, total_profit: 80, total_orders: 1 },
            monthly: { net_revenue: 1000, total_cost: 200, total_profit: 800, total_orders: 10 },
            yearly: { net_revenue: 10000, total_cost: 2000, total_profit: 8000, total_orders: 100 },
            by_date: [],
            by_month: []
          },
          customers: { total: 5, daily: 1, monthly: 3, yearly: 5, by_date: [], by_month: [] },
          orders: { pending_orders: 1, daily_orders: 1, total_orders: 10 },
          forecast_trend: [],
          top_sales_packages: [],
          low_stock_items: [],
          income_by_payment_method: { daily: [], monthly: [], yearly: [] }
        }
      })
    })

    const { fetchDashboard } = useDashboardEngine()

    await fetchDashboard('')
    expect(mockFetch).toHaveBeenLastCalledWith(
      'https://flowbright-platform-api.onrender.com/api/v1/dashboard',
      expect.any(Object)
    )

    await fetchDashboard('branch-uuid-01')
    expect(mockFetch).toHaveBeenLastCalledWith(
      'https://flowbright-platform-api.onrender.com/api/v1/dashboard?branch_id=branch-uuid-01',
      expect.any(Object)
    )
  })
})
