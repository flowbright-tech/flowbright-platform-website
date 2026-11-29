export type OrderStatus = 'pending' | 'processing' | 'completed' | 'cancelled'
export type PaymentChannel = 'cash' | 'credit_card' | 'internet_banking'

export interface OrderItem {
  id?: string
  package_id: string
  quantity: number
  unit_price: number
  subtotal: number
  notes: string
  // Display metadata resolved from backend or package lookup
  package_name_en?: string
  package_name_th?: string
  package_price?: number
  package_image?: string
  package_barcode?: string
}

export interface Order {
  id: string
  company_id?: string
  order_number?: string
  code?: string
  customer_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  delivery_date: string // YYYY-MM-DD
  transaction_date?: string
  payment_channel: PaymentChannel | string
  status: OrderStatus | string
  discount?: number
  credit_card_charge_percent?: number
  credit_card_percent_charge?: number
  total_amount: number
  notes: string
  items: OrderItem[]
  created_at?: string
  updated_at?: string
}

export interface OrderFormData {
  customer_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  delivery_date: string // YYYY-MM-DD
  transaction_date?: string
  payment_channel: string
  status: string
  discount?: number
  credit_card_charge_percent?: number
  credit_card_percent_charge?: number
  notes: string
  total_amount: number
  items: Array<{
    package_id: string
    quantity: number
    unit_price: number
    subtotal: number
    notes: string
    // Display metadata for local component rendering
    package_name_en?: string
    package_name_th?: string
  }>
}

export interface OrderFilterState {
  search: string
  status: string
  payment_channel: string
  start_date?: string
  end_date?: string
  timezone?: string
  page: number
  limit: number
}
