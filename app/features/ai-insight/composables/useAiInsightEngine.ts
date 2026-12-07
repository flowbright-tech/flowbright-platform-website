import { computed, ref, watch } from 'vue'
import { useState } from '#imports'
import type {
  AiConsultLang,
  AiInsightSummary,
  AiStockConsultItem,
  AiStockConsultPagination,
  AiStockConsultQuery,
  InsightViewMode,
  PriorityFilter,
  PriorityTier
} from '../types'
import { useAuthEngine } from '../../auth/composables/useAuthEngine'
import { useApiFetch } from '../../../composables/useApiFetch'

export const DEFAULT_STOCK_ITEM_TOTAL = 10

export const buildAiStockConsultParams = (query: AiStockConsultQuery): URLSearchParams => {
  const params = new URLSearchParams()

  const normalizedLang: AiConsultLang = query.lang === 'th' ? 'th' : 'en'
  params.set('lang', normalizedLang)

  const rawTotal = Number(query.stockitemtotal)
  const stockItemTotal = Number.isFinite(rawTotal) && rawTotal >= 1
    ? Math.floor(rawTotal)
    : DEFAULT_STOCK_ITEM_TOTAL
  params.set('stockitemtotal', String(stockItemTotal))

  if (query.days !== undefined && query.days !== null) {
    const rawDays = Number(query.days)
    if (Number.isFinite(rawDays) && rawDays > 0) {
      params.set('days', String(Math.floor(rawDays)))
    }
  }

  return params
}

export const normalizePriorityLevel = (level?: string | null): PriorityTier => {
  const normalized = String(level || '').trim().toLowerCase()
  if (
    normalized.includes('critical') ||
    normalized.includes('urgent') ||
    normalized.includes('วิกฤต') ||
    normalized.includes('เร่งด่วนมาก')
  ) {
    return 'critical'
  }
  if (
    normalized.includes('high') ||
    normalized.includes('สูง') ||
    normalized.includes('เร่งด่วน')
  ) {
    return 'high'
  }
  if (
    normalized.includes('medium') ||
    normalized.includes('moderate') ||
    normalized.includes('กลาง') ||
    normalized.includes('ปานกลาง')
  ) {
    return 'medium'
  }
  return 'low'
}

export const calculateInsightSummary = (items: AiStockConsultItem[]): AiInsightSummary => {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      totalItems: 0,
      urgentCount: 0,
      lowOrOutStockCount: 0,
      avgGrossMarginPct: 0,
      totalUnitsSold: 0,
      totalOrders: 0
    }
  }

  let urgentCount = 0
  let lowOrOutStockCount = 0
  let marginSum = 0
  let totalUnitsSold = 0
  let totalOrders = 0

  for (const item of items) {
    const tier = normalizePriorityLevel(item.priority_level)
    if (tier === 'critical' || tier === 'high') {
      urgentCount++
    }

    const remaining = Number(item.remaining_stock ?? 0)
    const reserve = Number(item.reserve_stock ?? 0)
    if (remaining <= 0 || (reserve > 0 && remaining <= reserve)) {
      lowOrOutStockCount++
    }

    marginSum += Number(item.gross_margin_pct ?? 0)
    totalUnitsSold += Number(item.sell_count ?? 0)
    totalOrders += Number(item.order_count ?? 0)
  }

  return {
    totalItems: items.length,
    urgentCount,
    lowOrOutStockCount,
    avgGrossMarginPct: Number((marginSum / items.length).toFixed(2)),
    totalUnitsSold,
    totalOrders
  }
}

export const formatDecimal2 = (value: number | null | undefined): string => {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return '0.00'
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num)
}

export const formatInteger = (value: number | null | undefined): string => {
  const num = Number(value ?? 0)
  if (!Number.isFinite(num)) return '0'
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(num)
}

export const useAiInsightEngine = (initialLang: AiConsultLang = 'th') => {
  const { session } = useAuthEngine()
  const { apiFetch } = useApiFetch()

  const items = useState<AiStockConsultItem[]>('srp_ai_insights_items', () => [])
  const pagination = useState<AiStockConsultPagination | null>('srp_ai_insights_pagination', () => null)
  const isLoading = useState<boolean>('srp_ai_insights_loading', () => false)
  const hasAnalyzed = useState<boolean>('srp_ai_insights_has_analyzed', () => false)
  const analyzedDays = useState<number>('srp_ai_insights_analyzed_days', () => 0)
  const errorMsg = useState<string | null>('srp_ai_insights_error', () => null)
  const errorStatusCode = useState<number | null>('srp_ai_insights_error_status', () => null)
  const lastUpdatedAt = useState<string | null>('srp_ai_insights_updated_at', () => null)

  const lang = ref<AiConsultLang>(initialLang)
  const stockItemTotal = ref<number>(DEFAULT_STOCK_ITEM_TOTAL)
  const days = ref<number>(0)
  const searchQuery = ref<string>('')
  const selectedPriority = ref<PriorityFilter>('all')
  const viewMode = ref<InsightViewMode>('cards')

  const clearInsights = () => {
    items.value = []
    pagination.value = null
    hasAnalyzed.value = false
    analyzedDays.value = 0
    errorMsg.value = null
    errorStatusCode.value = null
    lastUpdatedAt.value = null
  }

  const fetchInsights = async (overrides?: Partial<AiStockConsultQuery>) => {
    const token = session.value?.token
    if (!token) {
      clearInsights()
      return
    }

    const activeLang = overrides?.lang ?? lang.value
    const activeTotal = overrides?.stockitemtotal ?? stockItemTotal.value
    const activeDays = overrides?.days ?? days.value

    isLoading.value = true
    errorMsg.value = null
    errorStatusCode.value = null

    try {
      const params = buildAiStockConsultParams({
        lang: activeLang,
        stockitemtotal: activeTotal,
        days: activeDays
      })

      const res = await apiFetch(`/api/v1/products/ai-stock-consult?${params.toString()}`)
      const json = await res.json().catch(() => null)

      if (!res.ok) {
        const apiError =
          (json && typeof json.error === 'string' && json.error.trim()) ||
          (json && typeof json.data === 'string' && json.data.trim()) ||
          `Request failed with status ${res.status}`
        errorStatusCode.value = json?.statusCode || res.status
        errorMsg.value = apiError
        items.value = []
        pagination.value = json?.pagination ?? null
        return
      }

      if (!json || json.success === false || !Array.isArray(json.data)) {
        const apiError =
          (json && typeof json.error === 'string' && json.error.trim()) ||
          (json && typeof json.data === 'string' && json.data.trim()) ||
          'Unexpected response format from AI Business Insight API'
        errorStatusCode.value = json?.statusCode || res.status
        errorMsg.value = apiError
        items.value = []
        pagination.value = json?.pagination ?? null
        return
      }

      items.value = json.data
      hasAnalyzed.value = true
      analyzedDays.value = Number(params.get('days')) || 0
      pagination.value = json.pagination ?? {
        hasMore: false,
        limit: Number(params.get('stockitemtotal')) || DEFAULT_STOCK_ITEM_TOTAL,
        page: 1,
        total: json.data.length
      }
      lastUpdatedAt.value = new Date().toISOString()
    } catch (err: any) {
      errorStatusCode.value = err?.statusCode || null
      errorMsg.value = err?.message || 'Unable to load AI Business Insights'
      items.value = []
    } finally {
      isLoading.value = false
    }
  }

  const filteredItems = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()
    return [...items.value]
      .sort((a, b) => (a.priority_rank ?? 9999) - (b.priority_rank ?? 9999))
      .filter((item) => {
        if (selectedPriority.value !== 'all') {
          if (normalizePriorityLevel(item.priority_level) !== selectedPriority.value) {
            return false
          }
        }
        if (!query) return true
        const haystack = [
          item.sku,
          item.product_name,
          item.name_en,
          item.name_th,
          item.category_name,
          item.recommended_action,
          item.why,
          item.priority_level
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
  })

  const summary = computed(() => calculateInsightSummary(items.value))

  const priorityCounts = computed<Record<PriorityFilter, number>>(() => {
    const counts: Record<PriorityFilter, number> = {
      all: items.value.length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    }
    for (const item of items.value) {
      const tier = normalizePriorityLevel(item.priority_level)
      counts[tier]++
    }
    return counts
  })

  if (import.meta.client) {
    watch(() => session.value?.token, (newToken) => {
      if (!newToken) {
        clearInsights()
      }
    })
  }

  return {
    items,
    filteredItems,
    pagination,
    summary,
    priorityCounts,
    isLoading,
    hasAnalyzed,
    analyzedDays,
    errorMsg,
    errorStatusCode,
    lastUpdatedAt,
    lang,
    stockItemTotal,
    days,
    searchQuery,
    selectedPriority,
    viewMode,
    fetchInsights,
    clearInsights
  }
}
