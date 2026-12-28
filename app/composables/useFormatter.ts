/**
 * Parses an API date/datetime string as UTC when no explicit timezone offset is present.
 * Handles ISO-8601 (`2026-12-28T04:06:15Z`, `2026-12-28T04:06:15`),
 * PostgreSQL timestamps (`2026-12-28 04:06:15`, `2026-12-28 04:06:15.123456+00`),
 * and explicit timezone offsets (`2026-12-28T11:06:15+07:00`).
 */
export const parseApiUtcDate = (dateStr?: string | Date | null): Date | null => {
  if (!dateStr) return null
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : dateStr
  }

  const trimmed = String(dateStr).trim()
  if (!trimmed) return null

  // Match YYYY-MM-DD[T| ]HH:mm(:ss(.fraction)?)?(timezone)?
  const isoDateTimeMatch =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)(?:\.(\d+))?(Z|z|[+-]\d{2}(?::?\d{2})?)?$/.exec(
      trimmed
    )

  if (isoDateTimeMatch) {
    const datePart = isoDateTimeMatch[1]!
    const timePart = isoDateTimeMatch[2]!
    const fracPart = isoDateTimeMatch[3]
    const rawTz = isoDateTimeMatch[4]

    const normalizedFrac = fracPart ? `.${fracPart.slice(0, 3).padEnd(3, '0')}` : ''

    let normalizedTz = 'Z'
    if (rawTz) {
      if (rawTz === 'Z' || rawTz === 'z') {
        normalizedTz = 'Z'
      } else if (/^[+-]\d{2}$/.test(rawTz)) {
        normalizedTz = `${rawTz}:00`
      } else if (/^[+-]\d{4}$/.test(rawTz)) {
        normalizedTz = `${rawTz.slice(0, 3)}:${rawTz.slice(3)}`
      } else {
        normalizedTz = rawTz
      }
    }

    const parsed = new Date(`${datePart}T${timePart}${normalizedFrac}${normalizedTz}`)
    return isNaN(parsed.getTime()) ? null : parsed
  }

  const fallback = new Date(trimmed)
  return isNaN(fallback.getTime()) ? null : fallback
}

/**
 * Reusable formatting utilities for dates, times, and currency numbers across Flow Bright SRP.
 */
export const useFormatter = () => {
  /**
   * Formats a UTC API date string or Date object into client local `dd-mmm-yy hh:mm`
   * Example: "2026-07-27T05:24:45Z" -> "27-Jul-26 12:24" (in Asia/Bangkok +07:00)
   */
  const formatDateTime = (dateStr?: string | Date | null, timeZone?: string): string => {
    if (!dateStr) return '-'
    try {
      const date = parseApiUtcDate(dateStr)
      if (!date) return '-'

      const resolvedTz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: resolvedTz,
        year: '2-digit',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(date)

      const get = (type: string) => parts.find(p => p.type === type)?.value || ''
      const day = get('day')
      const month = get('month')
      const year = get('year')
      const hour = get('hour') === '24' ? '00' : get('hour')
      const minute = get('minute')

      return `${day}-${month}-${year} ${hour}:${minute}`
    } catch {
      return '-'
    }
  }

  /**
   * Formats a date string or Date object into `dd-mmm-yy`
   * Example: "2026-07-27" -> "27-Jul-26"
   */
  const formatDate = (dateStr?: string | Date | null, timeZone?: string): string => {
    if (!dateStr) return '-'
    try {
      const date = parseApiUtcDate(dateStr)
      if (!date) return '-'

      const resolvedTz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: resolvedTz,
        year: '2-digit',
        month: 'short',
        day: '2-digit'
      }).formatToParts(date)

      const get = (type: string) => parts.find(p => p.type === type)?.value || ''
      return `${get('day')}-${get('month')}-${get('year')}`
    } catch {
      return '-'
    }
  }

  return {
    formatDateTime,
    formatDate,
    parseApiUtcDate
  }
}
