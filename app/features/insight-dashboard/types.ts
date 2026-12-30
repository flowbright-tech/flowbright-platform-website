export type InsightGroupBy = 'month' | 'year'

export type InsightMetricLens = 'both' | 'income' | 'profit'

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
}

export interface DashboardInsightQuery {
  group_by: InsightGroupBy
  year?: number
  compare_year?: number
  start_year?: number
  end_year?: number
  timezone?: string
}

export interface InsightExecutiveHighlight {
  bestIncomeLabel: string
  bestIncomeValue: number
  bestProfitLabel: string
  bestProfitValue: number
  marginShiftPts: number
}
