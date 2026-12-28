import { describe, it, expect } from 'vitest'
import {
  calculateItemSubtotal,
  calculateOrderTotal,
  calculateOrderSummary,
  getTodayDateString,
  getClientTimezone,
  formatUtcOffset,
  normalizeOrderDateParam,
  buildOrderSearchQueryParams,
  formatDeliveryDate,
  formatTransactionDate,
  formatTransactionDateTime,
  resolveDefaultOrderStatus
} from './useOrderEngine'

describe('Order Calculation & Utility Engine', () => {
  describe('calculateItemSubtotal', () => {
    it('should accurately calculate item subtotal given quantity and unit price', () => {
      expect(calculateItemSubtotal(2, 150)).toBe(300)
      expect(calculateItemSubtotal(3, 49.99)).toBe(149.97)
    })

    it('should safely return 0 when quantity or unit price are 0 or negative', () => {
      expect(calculateItemSubtotal(0, 500)).toBe(0)
      expect(calculateItemSubtotal(5, 0)).toBe(0)
      expect(calculateItemSubtotal(-1, 100)).toBe(0)
      expect(calculateItemSubtotal(5, -20)).toBe(0)
    })

    it('should handle floating point rounding correctly to 2 decimal places', () => {
      expect(calculateItemSubtotal(3, 10.333333)).toBe(31.00)
    })
  })

  describe('calculateOrderTotal', () => {
    it('should accurately sum subtotals of all order items', () => {
      const items = [
        { quantity: 2, unit_price: 100, subtotal: 200 },
        { quantity: 1, unit_price: 350.50, subtotal: 350.50 },
        { quantity: 3, unit_price: 10, subtotal: 30 }
      ]
      expect(calculateOrderTotal(items)).toBe(580.50)
    })

    it('should dynamically calculate subtotal if item subtotal is omitted', () => {
      const items = [
        { quantity: 2, unit_price: 100 },
        { quantity: 4, unit_price: 25 }
      ]
      expect(calculateOrderTotal(items)).toBe(300)
    })

    it('should deduct discount when discount parameter is specified', () => {
      const items = [
        { quantity: 2, unit_price: 500 } // Total 1000
      ]
      expect(calculateOrderTotal(items, 100)).toBe(900)
    })

    it('should apply credit card fee percentage after discount when payment channel is credit_card', () => {
      const items = [
        { quantity: 2, unit_price: 500 } // Subtotal: 1000
      ]
      // 1000 - 100 discount = 900. 3% of 900 = 27. Total = 927
      expect(calculateOrderTotal(items, 100, 'credit_card', 3)).toBe(927)
    })

    it('should return 0 when items array is empty or invalid', () => {
      expect(calculateOrderTotal([])).toBe(0)
      expect(calculateOrderTotal(null as any)).toBe(0)
    })
  })

  describe('getTodayDateString', () => {
    it('should return date in YYYY-MM-DD format', () => {
      const mockDate = new Date(2026, 6, 19) // July 19, 2026
      expect(getTodayDateString(mockDate)).toBe('2026-07-19')
    })

    it('should format single digit months and days with leading zeros', () => {
      const mockDate = new Date(2026, 0, 5) // Jan 5, 2026
      expect(getTodayDateString(mockDate)).toBe('2026-01-05')
    })
  })

  describe('formatTransactionDate & formatDeliveryDate', () => {
    it('should format YYYY-MM-DD date into DD-MMM-YYYY format', () => {
      expect(formatTransactionDate('2026-07-19')).toBe('19-Jul-2026')
      expect(formatTransactionDate('2026-01-05')).toBe('05-Jan-2026')
      expect(formatTransactionDate('2026-12-31')).toBe('31-Dec-2026')
      expect(formatDeliveryDate('2026-07-19')).toBe('19-Jul-2026')
    })

    it('should handle ISO date strings with timestamps', () => {
      expect(formatTransactionDate('2026-07-19T10:30:00.000Z')).toBe('19-Jul-2026')
      expect(formatDeliveryDate('2026-07-19T10:30:00.000Z')).toBe('19-Jul-2026')
    })

    it('should return fallback dash when date string is null or empty', () => {
      expect(formatTransactionDate(null)).toBe('-')
      expect(formatTransactionDate('')).toBe('-')
      expect(formatDeliveryDate(null)).toBe('-')
      expect(formatDeliveryDate('')).toBe('-')
    })
  })

  describe('formatTransactionDateTime', () => {
    it('should convert UTC API timestamps (with or without Z) into client timezone dd-MMM-yyyy HH:mm', () => {
      expect(formatTransactionDateTime('2026-12-28T04:06:15Z', 'Asia/Bangkok')).toBe('28-Dec-2026 11:06')
      expect(formatTransactionDateTime('2026-12-28T04:06:15', 'Asia/Bangkok')).toBe('28-Dec-2026 11:06')
      expect(formatTransactionDateTime('2026-12-28 04:06:15.123456', 'Asia/Bangkok')).toBe('28-Dec-2026 11:06')
      expect(formatTransactionDateTime('2026-12-28 04:06:15+00', 'Asia/Bangkok')).toBe('28-Dec-2026 11:06')
      expect(formatTransactionDateTime('2026-12-28T04:06:15Z', 'America/New_York')).toBe('27-Dec-2026 23:06')
      expect(formatTransactionDateTime('2026-12-28T17:00:00Z', 'Asia/Bangkok')).toBe('29-Dec-2026 00:00')
    })

    it('should format date-only YYYY-MM-DD into dd-MMM-yyyy 00:00 without timezone shift', () => {
      expect(formatTransactionDateTime('2026-01-05')).toBe('05-Jan-2026 00:00')
      expect(formatTransactionDateTime('2026-12-31')).toBe('31-Dec-2026 00:00')
    })

    it('should return fallback dash when date string is null or empty', () => {
      expect(formatTransactionDateTime(null)).toBe('-')
      expect(formatTransactionDateTime('')).toBe('-')
    })
  })

  describe('resolveDefaultOrderStatus', () => {
    it('should always return completed when isLogisticOrPos is true', () => {
      expect(resolveDefaultOrderStatus(true)).toBe('completed')
      expect(resolveDefaultOrderStatus(true, 'pending')).toBe('completed')
      expect(resolveDefaultOrderStatus(true, 'cancelled')).toBe('completed')
      expect(resolveDefaultOrderStatus(true, 'processing')).toBe('completed')
    })

    it('should return currentStatus or fallback to pending when isLogisticOrPos is false', () => {
      expect(resolveDefaultOrderStatus(false)).toBe('pending')
      expect(resolveDefaultOrderStatus(false, 'processing')).toBe('processing')
      expect(resolveDefaultOrderStatus(false, 'completed')).toBe('completed')
      expect(resolveDefaultOrderStatus(false, 'Cancelled')).toBe('cancelled')
    })
  })

  describe('calculateOrderSummary', () => {
    it('should compute complete breakdown with items including package_barcode metadata', () => {
      const items = [
        { package_id: 'pkg-1', package_barcode: '8850123456789', quantity: 2, unit_price: 150, subtotal: 300 },
        { package_id: 'pkg-2', package_barcode: '8850987654321', quantity: 1, unit_price: 200, subtotal: 200 }
      ]
      const summary = calculateOrderSummary(items, 50, 'credit_card', 3)
      expect(summary.itemsSubtotal).toBe(500)
      expect(summary.discountAmount).toBe(50)
      expect(summary.subtotalAfterDiscount).toBe(450)
      expect(summary.creditCardFee).toBe(13.50)
      expect(summary.totalAmount).toBe(463.50)
    })

    it('should handle zero-item empty lists cleanly', () => {
      const summary = calculateOrderSummary([])
      expect(summary.itemsSubtotal).toBe(0)
      expect(summary.totalAmount).toBe(0)
    })
  })

  describe('Order Date Range & Client Timezone Search Parameters', () => {
    it('should format UTC offsets cleanly into +HH:MM or -HH:MM', () => {
      expect(formatUtcOffset(420)).toBe('+07:00')
      expect(formatUtcOffset(-300)).toBe('-05:00')
      expect(formatUtcOffset(0)).toBe('+00:00')
      expect(formatUtcOffset(330)).toBe('+05:30')
    })

    it('should return Client IANA timezone when available or fallback to UTC offset', () => {
      const sampleDate = new Date('2026-11-29T12:00:00Z')
      expect(getClientTimezone(sampleDate, 'Asia/Bangkok')).toBe('Asia/Bangkok')
      expect(getClientTimezone(sampleDate, 'America/New_York')).toBe('America/New_York')
      expect(getClientTimezone(sampleDate, 'UTC')).toBe('UTC')

      const fakeDateBangkok = { getTimezoneOffset: () => -420 } as unknown as Date
      expect(getClientTimezone(fakeDateBangkok, '')).toBe('+07:00')

      const fakeDateNewYork = { getTimezoneOffset: () => 300 } as unknown as Date
      expect(getClientTimezone(fakeDateNewYork, null)).toBe('-05:00')

      const detected = getClientTimezone()
      expect(detected.length).toBeGreaterThan(0)
    })

    it('should normalize date filter parameters to yyyy-mm-dd', () => {
      expect(normalizeOrderDateParam('2026-11-01')).toBe('2026-11-01')
      expect(normalizeOrderDateParam('2026-11-29T15:30:00.000Z')).toBe('2026-11-29')
      expect(normalizeOrderDateParam('')).toBe('')
      expect(normalizeOrderDateParam(null)).toBe('')
    })

    it('should build order search query parameters with start_date, end_date, and timezone', () => {
      const params = buildOrderSearchQueryParams({
        page: 1,
        limit: 10,
        search: 'ORD-001',
        startDate: '2026-11-01',
        endDate: '2026-11-29',
        timezone: 'Asia/Bangkok'
      })

      expect(params.get('page')).toBe('1')
      expect(params.get('limit')).toBe('10')
      expect(params.get('search')).toBe('ord-001')
      expect(params.get('start_date')).toBe('2026-11-01')
      expect(params.get('end_date')).toBe('2026-11-29')
      expect(params.get('timezone')).toBe('Asia/Bangkok')
    })

    it('should omit start_date and end_date when empty while preserving timezone', () => {
      const params = buildOrderSearchQueryParams({
        page: 2,
        limit: 10,
        search: '',
        startDate: '',
        endDate: '',
        timezone: '+07:00'
      })

      expect(params.get('page')).toBe('2')
      expect(params.has('start_date')).toBe(false)
      expect(params.has('end_date')).toBe(false)
      expect(params.get('timezone')).toBe('+07:00')
    })
  })
})
