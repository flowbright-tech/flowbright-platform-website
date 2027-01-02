export type InsightGroupBy = 'month' | 'year'

export type InsightMetricLens = 'both' | 'income' | 'profit'

export type InsightSortBy = 'income' | 'total_sales' | 'quantity' | 'profit' | 'orders'

export interface InsightMetric {
  total_sales: number
  income: number
  total_cost: number
  profit: number
  profit_margin_pct: number
  total_orders: number
  total_units_sold: number
}

export interface InsightComparisonDelta {
  total_sales_diff: number
  total_sales_growth_pct: number
  income_diff: number
  income_growth_pct: number
  profit_diff: number
  profit_growth_pct: number
  total_orders_diff: number
  total_orders_growth_pct: number
}

export interface InsightMonthlyComparison {
  month: number
  month_label: string
  current: InsightMetric
  compare: InsightMetric
  delta: InsightComparisonDelta
}

export interface InsightYearlyComparison {
  year: number
  metrics: InsightMetric
  yoy_delta?: InsightComparisonDelta | null
}

export interface TopSalesPeriodRange {
  start_date: string
  end_date: string
  label: string
}

export interface TopSalesComparison {
  current: InsightMetric
  compare: InsightMetric
  delta: InsightComparisonDelta
}

export interface TopSalesEntityMetric {
  total_sales: number
  income: number
  total_cost: number
  profit: number
  profit_margin_pct: number
  quantity_sold: number
  total_orders: number
  share_pct: number
}

export interface TopSalesItemDelta {
  total_sales_diff: number
  total_sales_growth_pct: number
  income_diff: number
  income_growth_pct: number
  profit_diff: number
  profit_growth_pct: number
  quantity_diff: number
  quantity_growth_pct: number
  orders_diff: number
  orders_growth_pct: number
}

export interface TopSalesProductItem {
  rank: number
  product_id: string
  name_en: string
  name_th?: string | null
  sku?: string | null
  unit?: string | null
  category_id?: string | null
  category_name_en?: string | null
  category_name_th?: string | null
  current: TopSalesEntityMetric
  compare: TopSalesEntityMetric
  delta: TopSalesItemDelta
}

export interface TopSalesCategoryItem {
  rank: number
  category_id: string
  name_en: string
  name_th?: string | null
  parent_category_id?: string | null
  parent_category_name_en?: string | null
  parent_category_name_th?: string | null
  product_count: number
  current: TopSalesEntityMetric
  compare: TopSalesEntityMetric
  delta: TopSalesItemDelta
}

export interface TopSalesPaymentChannelItem {
  rank: number
  payment_channel: string
  current: TopSalesEntityMetric
  compare: TopSalesEntityMetric
  delta: TopSalesItemDelta
}

export interface InsightTopSalesSummary {
  sort_by: InsightSortBy | string
  limit: number
  current_range: TopSalesPeriodRange
  compare_range: TopSalesPeriodRange
  compare: TopSalesComparison
  by_product: TopSalesProductItem[]
  by_category: TopSalesCategoryItem[]
  by_payment_channel: TopSalesPaymentChannelItem[]
}

export interface DashboardInsight {
  group_by: InsightGroupBy
  year: number
  compare_year: number
  timezone: string
  current_year: InsightMetric
  previous_year: InsightMetric
  year_comparison: InsightComparisonDelta
  by_month?: InsightMonthlyComparison[]
  by_year?: InsightYearlyComparison[]
  top_sales?: InsightTopSalesSummary
}

export interface DashboardInsightQuery {
  group_by: InsightGroupBy
  year?: number
  compare_year?: number
  start_year?: number
  end_year?: number
  month?: number
  compare_month?: number
  limit?: number
  sort_by?: InsightSortBy
  timezone?: string
  branch_id?: string
}

export interface InsightExecutiveHighlight {
  bestIncomeLabel: string
  bestIncomeValue: number
  bestProfitLabel: string
  bestProfitValue: number
  marginShiftPts: number
}
