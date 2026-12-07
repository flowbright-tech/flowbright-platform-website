export type AiConsultLang = 'en' | 'th'

export type PriorityTier = 'critical' | 'high' | 'medium' | 'low'

export type PriorityFilter = 'all' | PriorityTier

export type InsightViewMode = 'cards' | 'table'

export interface AiStockConsultQuery {
  lang: AiConsultLang
  stockitemtotal?: number | null
  days?: number | null
}

export interface AiStockConsultItem {
  category_name: string
  cost: number
  gross_margin_pct: number
  lead_time: string
  name_en: string
  name_th: string
  order_count: number
  priority_level: string
  priority_rank: number
  priority_score: number
  product_id: string
  product_name: string
  recommended_action: string
  remaining_stock: number
  reserve_stock: number
  sell_count: number
  selling_price: number
  sku: string
  stock: number
  unit: string
  why: string
}

export interface AiStockConsultPagination {
  hasMore: boolean
  limit: number
  page: number
  total: number
}

export interface AiStockConsultResponse {
  data: AiStockConsultItem[] | string
  error?: string
  pagination?: AiStockConsultPagination
  statusCode?: number
  success: boolean
}

export interface AiInsightSummary {
  totalItems: number
  urgentCount: number
  lowOrOutStockCount: number
  avgGrossMarginPct: number
  totalUnitsSold: number
  totalOrders: number
}
