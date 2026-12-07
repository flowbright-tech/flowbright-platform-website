import { ref } from 'vue'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import {
  buildAiStockConsultParams,
  calculateInsightSummary,
  DEFAULT_STOCK_ITEM_TOTAL,
  normalizePriorityLevel,
  useAiInsightEngine
} from './useAiInsightEngine'
import type { AiStockConsultItem } from '../types'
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

const sampleItems: AiStockConsultItem[] = [
  {
    category_name: 'Beverages',
    cost: 40,
    gross_margin_pct: 60,
    lead_time: '3 days',
    name_en: 'Matcha Powder',
    name_th: 'ผงมัทฉะ',
    order_count: 25,
    priority_level: 'HIGH',
    priority_rank: 1,
    priority_score: 94.5,
    product_id: 'prod-1',
    product_name: 'Matcha Powder',
    recommended_action: 'Restock 50 units immediately',
    remaining_stock: 2,
    reserve_stock: 5,
    sell_count: 80,
    selling_price: 100,
    sku: 'MAT-001',
    stock: 7,
    unit: 'pack',
    why: 'High sales velocity with remaining stock below safety reserve.'
  },
  {
    category_name: 'Packaging',
    cost: 10,
    gross_margin_pct: 50,
    lead_time: '7 days',
    name_en: 'Paper Cup 16oz',
    name_th: 'แก้วกระดาษ 16 ออนซ์',
    order_count: 10,
    priority_level: 'MEDIUM',
    priority_rank: 2,
    priority_score: 62,
    product_id: 'prod-2',
    product_name: 'Paper Cup 16oz',
    recommended_action: 'Monitor stock over next 2 weeks',
    remaining_stock: 120,
    reserve_stock: 20,
    sell_count: 30,
    selling_price: 20,
    sku: 'CUP-016',
    stock: 140,
    unit: 'box',
    why: 'Healthy buffer relative to recent demand.'
  }
]

describe('AI Business Insight Engine', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const { login } = useAuthEngine()
    login('admin@flowbright.co', 'mock-auth-token-123', 'tenant-bkk-01')
  })

  describe('buildAiStockConsultParams', () => {
    it('builds defaults with lang and stockitemtotal=10, omitting days when 0 or omitted', () => {
      const p1 = buildAiStockConsultParams({ lang: 'en' })
      expect(p1.get('lang')).toBe('en')
      expect(p1.get('stockitemtotal')).toBe(String(DEFAULT_STOCK_ITEM_TOTAL))
      expect(p1.has('days')).toBe(false)

      const p2 = buildAiStockConsultParams({ lang: 'th', stockitemtotal: 25, days: 0 })
      expect(p2.get('lang')).toBe('th')
      expect(p2.get('stockitemtotal')).toBe('25')
      expect(p2.has('days')).toBe(false)
    })

    it('includes days when positive integer and falls back stockitemtotal to 10 if invalid', () => {
      const params = buildAiStockConsultParams({ lang: 'en', stockitemtotal: 0, days: 30 })
      expect(params.get('lang')).toBe('en')
      expect(params.get('stockitemtotal')).toBe('10')
      expect(params.get('days')).toBe('30')
    })
  })

  describe('normalizePriorityLevel & calculateInsightSummary', () => {
    it('maps priority strings across EN and TH labels into canonical tiers', () => {
      expect(normalizePriorityLevel('CRITICAL')).toBe('critical')
      expect(normalizePriorityLevel('Urgent')).toBe('critical')
      expect(normalizePriorityLevel('HIGH')).toBe('high')
      expect(normalizePriorityLevel('สูง')).toBe('high')
      expect(normalizePriorityLevel('Medium')).toBe('medium')
      expect(normalizePriorityLevel('LOW')).toBe('low')
    })

    it('computes accurate KPI summary metrics from insight records', () => {
      const summary = calculateInsightSummary(sampleItems)
      expect(summary.totalItems).toBe(2)
      expect(summary.urgentCount).toBe(1)
      expect(summary.lowOrOutStockCount).toBe(1)
      expect(summary.avgGrossMarginPct).toBe(55)
      expect(summary.totalUnitsSold).toBe(110)
      expect(summary.totalOrders).toBe(35)
    })

    it('returns zeroed metrics when item list is empty', () => {
      expect(calculateInsightSummary([])).toEqual({
        totalItems: 0,
        urgentCount: 0,
        lowOrOutStockCount: 0,
        avgGrossMarginPct: 0,
        totalUnitsSold: 0,
        totalOrders: 0
      })
    })
  })

  describe('fetchInsights API integration', () => {
    it('does not call API on initialization until fetchInsights is explicitly invoked', () => {
      const engine = useAiInsightEngine('th')
      engine.clearInsights()

      expect(mockFetch).not.toHaveBeenCalled()
      expect(engine.hasAnalyzed.value).toBe(false)
      expect(engine.items.value).toHaveLength(0)
    })

    it('fetches AI stock consultation with lang, stockitemtotal, and optional days', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          statusCode: 200,
          data: sampleItems,
          pagination: { hasMore: false, limit: 15, page: 1, total: 2 }
        })
      })

      const engine = useAiInsightEngine('th')
      engine.stockItemTotal.value = 15
      engine.days.value = 30
      await engine.fetchInsights()

      expect(mockFetch).toHaveBeenCalledWith(
        'https://flowbright-platform-api.onrender.com/api/v1/products/ai-stock-consult?lang=th&stockitemtotal=15&days=30',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            Authorization: 'Bearer mock-auth-token-123'
          })
        })
      )
      expect(engine.hasAnalyzed.value).toBe(true)
      expect(engine.analyzedDays.value).toBe(30)
      expect(engine.items.value).toHaveLength(2)
      expect(engine.priorityCounts.value).toEqual({
        all: 2,
        critical: 0,
        high: 1,
        medium: 1,
        low: 0
      })
      expect(engine.pagination.value?.total).toBe(2)
      expect(engine.errorMsg.value).toBeNull()
    })

    it('handles 400 Bad Request error response cleanly', async () => {
      const errBody = {
        success: false,
        statusCode: 400,
        error: 'Invalid stockitemtotal parameter',
        data: 'Bad Request',
        pagination: { hasMore: false, limit: 0, page: 0, total: 0 }
      }
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        clone: () => ({ json: async () => errBody }),
        json: async () => errBody
      })

      const engine = useAiInsightEngine('en')
      await engine.fetchInsights()

      expect(engine.errorStatusCode.value).toBe(400)
      expect(engine.errorMsg.value).toBe('Invalid stockitemtotal parameter')
      expect(engine.items.value).toHaveLength(0)
    })

    it('handles 500 Internal Server Error response cleanly', async () => {
      const errBody = {
        success: false,
        statusCode: 500,
        error: 'AI service unavailable',
        data: 'Internal Server Error'
      }
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        clone: () => ({ json: async () => errBody }),
        json: async () => errBody
      })

      const engine = useAiInsightEngine('en')
      await engine.fetchInsights()

      expect(engine.errorStatusCode.value).toBe(500)
      expect(engine.errorMsg.value).toBe('AI service unavailable')
      expect(engine.items.value).toHaveLength(0)
    })
  })
})
