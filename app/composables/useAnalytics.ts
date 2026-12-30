declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] }
  }
}

export const GA_SCRIPT_ID = 'srp-ga4-script'
export const CLARITY_SCRIPT_ID = 'srp-clarity-script'

export const isValidGaMeasurementId = (id?: string | null): boolean => {
  const trimmed = (id || '').trim()
  return /^(G|GT|AW)-[A-Z0-9]+$/i.test(trimmed)
}

export const isValidClarityProjectId = (id?: string | null): boolean => {
  const trimmed = (id || '').trim()
  return /^[a-zA-Z0-9_-]{4,32}$/.test(trimmed)
}

/**
 * Initializes Google Analytics 4 (gtag.js) asynchronously and idempotently on the client.
 * Sets `send_page_view: false` so SPA route tracking can report page views without duplicates.
 */
export const initGoogleAnalytics = (measurementId?: string | null): boolean => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const id = (measurementId || '').trim()
  if (!isValidGaMeasurementId(id)) return false

  window.dataLayer = window.dataLayer || []
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args)
    }
  }

  if (!document.getElementById(GA_SCRIPT_ID)) {
    const script = document.createElement('script')
    script.id = GA_SCRIPT_ID
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
    document.head.appendChild(script)

    window.gtag('js', new Date())
    window.gtag('config', id, { send_page_view: false })
  }

  return true
}

/**
 * Sends a SPA page_view event to Google Analytics 4.
 */
export const trackPageView = (
  measurementId: string,
  pagePath: string,
  pageTitle?: string
): void => {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  const id = (measurementId || '').trim()
  if (!isValidGaMeasurementId(id)) return

  window.gtag('event', 'page_view', {
    send_to: id,
    page_path: pagePath,
    page_title: pageTitle || (typeof document !== 'undefined' ? document.title : ''),
    page_location: window.location?.href || pagePath
  })
}

/**
 * Initializes Microsoft Clarity asynchronously and idempotently on the client.
 */
export const initMicrosoftClarity = (projectId?: string | null): boolean => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  const id = (projectId || '').trim()
  if (!isValidClarityProjectId(id)) return false

  if (typeof window.clarity !== 'function') {
    const clarityStub = ((...args: unknown[]) => {
      clarityStub.q = clarityStub.q || []
      clarityStub.q.push(args)
    }) as ((...args: unknown[]) => void) & { q?: unknown[][] }
    clarityStub.q = []
    window.clarity = clarityStub
  }

  if (!document.getElementById(CLARITY_SCRIPT_ID)) {
    const script = document.createElement('script')
    script.id = CLARITY_SCRIPT_ID
    script.async = true
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`
    document.head.appendChild(script)
  }

  return true
}

/**
 * Composable for recording custom GA4 events and Microsoft Clarity tags safely.
 */
export const useAnalytics = () => {
  const trackEvent = (eventName: string, params?: Record<string, unknown>) => {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
    if (!eventName.trim()) return
    window.gtag('event', eventName.trim(), params || {})
  }

  const setClarityTag = (key: string, value: string | string[]) => {
    if (typeof window === 'undefined' || typeof window.clarity !== 'function') return
    if (!key.trim()) return
    window.clarity('set', key.trim(), value)
  }

  return {
    trackEvent,
    setClarityTag
  }
}
