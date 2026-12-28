import { ref } from 'vue'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import {
  useDashboardEngine,
  calculateProfitMarginPct,
  formatDashboardCurrency,
  formatDecimalNumber,
  formatDailyChartDayLabel,
  formatDailyChartMonthTitle
} from './useDashboardEngine'
import type { DashboardData } from '../types'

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
})
