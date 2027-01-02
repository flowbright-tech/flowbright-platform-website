export interface FinancialPeriodMetrics {
  net_revenue: number
  total_cost: number
  total_profit: number
  total_orders: number
}

export interface FinancialByDate extends FinancialPeriodMetrics {
  date: string
}

export interface FinancialByMonth extends FinancialPeriodMetrics {
  month: string
}

export interface FinancialSummary {
  daily: FinancialPeriodMetrics
  monthly: FinancialPeriodMetrics
  yearly: FinancialPeriodMetrics
  by_date: FinancialByDate[]
  by_month: FinancialByMonth[]
}

export interface CustomerByDate {
  date: string
  total_customers: number
}

export interface CustomerByMonth {
  month: string
  total_customers: number
}

export interface CustomerSummary {
  total: number
  daily: number
  monthly: number
  yearly: number
  by_date: CustomerByDate[]
  by_month: CustomerByMonth[]
}

export interface OrderSummary {
  pending_orders: number
  daily_orders: number
  total_orders: number
}

export interface ForecastTrendItem {
  period: string
  actual_revenue: number
  forecast_revenue: number
}

export interface TopSalesPackage {
  package_id: string
  package_name: string
  quantity_sold: number
  total_revenue: number
}

export interface LowStockItem {
  id: string
  name: string
  entity_type: 'product' | 'bom_item' | string
  stock: number
  reserve_stock: number
  unit: string
}

export interface PaymentMethodIncomeItem {
  payment_method: string
  total_sales: number
  discount: number
  income: number
  total_cost: number
  profit: number
  profit_margin_pct: number
  total_orders: number
  average_order_value: number
  income_share_pct: number
  order_share_pct: number
}

export interface PaymentMethodSummary {
  daily: PaymentMethodIncomeItem[]
  monthly: PaymentMethodIncomeItem[]
  yearly: PaymentMethodIncomeItem[]
}

export interface DashboardData {
  financial: FinancialSummary
  customers: CustomerSummary
  orders: OrderSummary
  forecast_trend: ForecastTrendItem[]
  top_sales_packages: TopSalesPackage[]
  low_stock_items: LowStockItem[]
  income_by_payment_method?: PaymentMethodSummary
}

export interface DashboardApiResponse {
  success: boolean
  statusCode: number
  data: DashboardData
  error?: Record<string, any>
}

export type DashboardPeriod = 'daily' | 'monthly' | 'yearly'

export interface DashboardMetric {
  id: string
  key: string
  value: string | number
  subTextKey?: string
  subTextVal?: string
  subText?: string
  badgeText?: string
  badgeTone?: 'success' | 'warning' | 'error' | 'info' | 'primary'
  change?: string
  isPositive?: boolean
  icon: string
  color?: string
}
