import { describe, it, expect } from 'vitest'
import { parseApiUtcDate, useFormatter } from './useFormatter'

describe('useFormatter Utility', () => {
  const { formatDateTime, formatDate } = useFormatter()

  it('should format ISO date-time string into dd-mmm-yy hh:mm format', () => {
    const isoString = '2026-07-27T12:24:45.000Z'
    const result = formatDateTime(isoString)
    expect(result).toMatch(/^\d{2}-[A-Z][a-z]{2}-\d{2} \d{2}:\d{2}$/)
  })

  it('should parse API UTC timestamps without Z and convert to client timezone', () => {
    expect(formatDateTime('2026-12-28T04:06:15', 'Asia/Bangkok')).toBe('28-Dec-26 11:06')
    expect(formatDateTime('2026-12-28 04:06:15.123456', 'Asia/Bangkok')).toBe('28-Dec-26 11:06')
    expect(formatDateTime('2026-12-28 04:06:15+00', 'Asia/Bangkok')).toBe('28-Dec-26 11:06')
    expect(parseApiUtcDate('2026-12-28 04:06:15')?.toISOString()).toBe('2026-12-28T04:06:15.000Z')
  })

  it('should return "-" for empty or invalid date strings', () => {
    expect(formatDateTime('')).toBe('-')
    expect(formatDateTime(null)).toBe('-')
    expect(formatDateTime('invalid-date')).toBe('-')
    expect(formatDate('')).toBe('-')
    expect(formatDate(null)).toBe('-')
    expect(formatDate('invalid-date')).toBe('-')
  })

  it('should format date string into dd-mmm-yy format', () => {
    const result = formatDate('2026-01-05T00:00:00.000Z')
    expect(result).toMatch(/^\d{2}-[A-Z][a-z]{2}-\d{2}$/)
  })
})
