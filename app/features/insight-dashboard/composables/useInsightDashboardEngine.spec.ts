import { ref } from 'vue'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import {
  buildInsightQueryParams,
  computeExecutiveHighlight,
  formatInsightCurrency,
  formatInsightDateMMM,
  formatInsightDateRange,
  formatInsightGrowth,
  formatInsightMonthShort,
  formatInsightPeriodTag,
  formatInsightSignedCurrency,
  useInsightDashboardEngine
} from './useInsightDashboardEngine'
import type { DashboardInsight } from '../types'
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

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'location', {
    value: { href: '' },
    writable: true
  })
}

const sampleMonthlyInsight: DashboardInsight = {
  group_by: 'month',
  year: 2026,
  compare_year: 2025,
  timezone: 'Asia/Bangkok',
  current_year: {
    total_sales: 520000,
    income: 500000,
    total_cost: 200000,
    profit: 300000,
    profit_margin_pct: 60,
    total_orders: 120,
    total_units_sold: 410
  },
  previous_year: {
    total_sales: 420000,
    income: 400000,
    total_cost: 180000,
    profit: 220000,
    profit_margin_pct: 55,
    total_orders: 100,
    total_units_sold: 350
  },
  year_comparison: {
    total_sales_diff: 100000,
    total_sales_growth_pct: 23.81,
    income_diff: 100000,
    income_growth_pct: 25,
    profit_diff: 80000,
    profit_growth_pct: 36.36,
    total_orders_diff: 20,
    total_orders_growth_pct: 20
  },
  by_month: [
    {
      month: 1,
      month_label: 'Jan',
      current: { total_sales: 85000, income: 80000, total_cost: 30000, profit: 50000, profit_margin_pct: 62.5, total_orders: 20, total_units_sold: 70 },
      compare: { total_sales: 70000, income: 68000, total_cost: 28000, profit: 40000, profit_margin_pct: 58.8, total_orders: 18, total_units_sold: 60 },
      delta: { total_sales_diff: 15000, total_sales_growth_pct: 21.4, income_diff: 12000, income_growth_pct: 17.6, profit_diff: 10000, profit_growth_pct: 25, total_orders_diff: 2, total_orders_growth_pct: 11.1 }
    },
    {
      month: 2,
      month_label: 'Feb',
      current: { total_sales: 130000, income: 125000, total_cost: 45000, profit: 80000, profit_margin_pct: 64, total_orders: 32, total_units_sold: 105 },
      compare: { total_sales: 90000, income: 88000, total_cost: 40000, profit: 48000, profit_margin_pct: 54.5, total_orders: 22, total_units_sold: 75 },
      delta: { total_sales_diff: 40000, total_sales_growth_pct: 44.4, income_diff: 37000, income_growth_pct: 42, profit_diff: 32000, profit_growth_pct: 66.7, total_orders_diff: 10, total_orders_growth_pct: 45.5 }
    }
  ]
}

describe('Insight Dashboard Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const { login } = useAuthEngine()
    login('admin@flowbright.co', 'mock-auth-token-123', 'tenant-bkk-01')
  })

  describe('buildInsightQueryParams', () => {
    it('builds month comparison query params with month, sort_by, limit, branch_id, and timezone', () => {
      const params = buildInsightQueryParams({
        group_by: 'month',
        year: 2026,
        compare_year: 2025,
        month: 3,
        compare_month: 2,
        limit: 20,
        sort_by: 'profit',
        branch_id: 'branch-01',
        timezone: 'Asia/Bangkok'
      })
      expect(params.get('group_by')).toBe('month')
      expect(params.get('year')).toBe('2026')
      expect(params.get('compare_year')).toBe('2025')
      expect(params.get('month')).toBe('3')
      expect(params.get('compare_month')).toBe('2')
      expect(params.get('limit')).toBe('20')
      expect(params.get('sort_by')).toBe('profit')
      expect(params.get('branch_id')).toBe('branch-01')
      expect(params.get('timezone')).toBe('Asia/Bangkok')
      expect(params.has('start_year')).toBe(false)
    })

    it('builds year comparison query params and clamps spans > 10 years', () => {
      const params = buildInsightQueryParams({
        group_by: 'year',
        start_year: 2010,
        end_year: 2026,
        timezone: 'UTC'
      })
      expect(params.get('group_by')).toBe('year')
      expect(params.get('start_year')).toBe('2016')
      expect(params.get('end_year')).toBe('2026')
      expect(params.get('timezone')).toBe('UTC')
    })

    it('clamps start_year <= end_year when inverted', () => {
      const params = buildInsightQueryParams({
        group_by: 'year',
        start_year: 2027,
        end_year: 2025,
        timezone: 'UTC'
      })
      expect(params.get('start_year')).toBe('2025')
      expect(params.get('end_year')).toBe('2025')
    })
  })

  describe('formatting & executive highlight helpers', () => {
    it('formats currency, signed diff, and growth percentages consistently', () => {
      expect(formatInsightCurrency(500000)).toContain('500,000.00')
      expect(formatInsightSignedCurrency(12500.5)).toBe('+฿12,500.50')
      expect(formatInsightSignedCurrency(-3200)).toBe('-฿3,200.00')
      expect(formatInsightSignedCurrency(0)).toBe('฿0.00')
      expect(formatInsightGrowth(25.34)).toBe('+25.3%')
      expect(formatInsightGrowth(-8.12)).toBe('-8.1%')
      expect(formatInsightGrowth(0)).toBe('0.0%')
    })

    it('formats readable MMM (Jan-Dec) months, ISO dates, and period ranges', () => {
      expect(formatInsightMonthShort(1)).toBe('Jan')
      expect(formatInsightMonthShort('02')).toBe('Feb')
      expect(formatInsightMonthShort('12')).toBe('Dec')
      expect(formatInsightMonthShort('2026-07')).toBe('Jul')
      expect(formatInsightDateMMM('2026-01-05')).toBe('05 Jan 2026')
      expect(formatInsightDateMMM('2026-12-31')).toBe('31 Dec 2026')
      expect(formatInsightPeriodTag('2026-04')).toBe('Apr 2026')
      expect(formatInsightDateRange({
        start_date: '2026-01-01',
        end_date: '2026-01-31',
        label: '2026-01'
      })).toBe('01 Jan 2026 – 31 Jan 2026')
    })

    it('computes best income/profit period and margin shift points', () => {
      const hl = computeExecutiveHighlight(sampleMonthlyInsight)
      expect(hl).toEqual({
        bestIncomeLabel: 'Feb',
        bestIncomeValue: 125000,
        bestProfitLabel: 'Feb',
        bestProfitValue: 80000,
        marginShiftPts: 5
      })
    })
  })

  describe('fetchInsight API integration', () => {
    it('fetches /api/v1/dashboard/insight and populates reactive insightData', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          statusCode: 200,
          data: sampleMonthlyInsight
        })
      })

      const engine = useInsightDashboardEngine()
      await engine.fetchInsight({
        group_by: 'month',
        year: 2026,
        compare_year: 2025,
        timezone: 'Asia/Bangkok'
      })

      expect(mockFetch).toHaveBeenCalledWith(
        'https://flowbright-platform-api.onrender.com/api/v1/dashboard/insight?group_by=month&year=2026&compare_year=2025&limit=10&sort_by=income&timezone=Asia%2FBangkok',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            Authorization: 'Bearer mock-auth-token-123'
          })
        })
      )
      expect(engine.insightData.value?.year).toBe(2026)
      expect(engine.insightData.value?.by_month).toHaveLength(2)
      expect(engine.errorMsg.value).toBeNull()
    })

    it('surfaces API validation errors cleanly on 400 responses', async () => {
      const errBody = {
        success: false,
        statusCode: 400,
        error: 'year range cannot exceed 10 years'
      }
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        clone: () => ({ json: async () => errBody }),
        json: async () => errBody
      })

      const engine = useInsightDashboardEngine()
      await engine.fetchInsight({ group_by: 'year', start_year: 2020, end_year: 2026 })

      expect(engine.errorMsg.value).toBe('year range cannot exceed 10 years')
    })
  })
})
