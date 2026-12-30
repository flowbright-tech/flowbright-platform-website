import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLARITY_SCRIPT_ID,
  GA_SCRIPT_ID,
  initGoogleAnalytics,
  initMicrosoftClarity,
  isValidClarityProjectId,
  isValidGaMeasurementId,
  trackPageView,
  useAnalytics
} from './useAnalytics'

describe('useAnalytics (Google Analytics 4 & Microsoft Clarity)', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    delete window.dataLayer
    delete window.gtag
    delete window.clarity
  })

  it('validates GA4 measurement IDs and Microsoft Clarity project IDs', () => {
    expect(isValidGaMeasurementId('G-ABCD123456')).toBe(true)
    expect(isValidGaMeasurementId('GT-12345')).toBe(true)
    expect(isValidGaMeasurementId('')).toBe(false)
    expect(isValidGaMeasurementId('invalid-id')).toBe(false)
    expect(isValidGaMeasurementId('G-123" onload="alert(1)')).toBe(false)

    expect(isValidClarityProjectId('k9x8abc123')).toBe(true)
    expect(isValidClarityProjectId('')).toBe(false)
    expect(isValidClarityProjectId('ab')).toBe(false)
    expect(isValidClarityProjectId('bad/id?x=1')).toBe(false)
  })

  it('injects Google Analytics 4 script idempotently and tracks SPA page views', () => {
    expect(initGoogleAnalytics('G-TEST12345')).toBe(true)
    expect(initGoogleAnalytics('G-TEST12345')).toBe(true)

    const scripts = document.querySelectorAll(`#${GA_SCRIPT_ID}`)
    expect(scripts).toHaveLength(1)
    expect((scripts[0] as HTMLScriptElement).src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST12345')
    expect((scripts[0] as HTMLScriptElement).async).toBe(true)
    expect(typeof window.gtag).toBe('function')
    expect(window.dataLayer?.length).toBeGreaterThanOrEqual(2)

    const gtagSpy = vi.spyOn(window, 'gtag')
    trackPageView('G-TEST12345', '/insight-dashboard', 'Insight Dashboard')
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'page_view',
      expect.objectContaining({
        send_to: 'G-TEST12345',
        page_path: '/insight-dashboard',
        page_title: 'Insight Dashboard'
      })
    )
  })

  it('injects Microsoft Clarity script idempotently and queues custom tags', () => {
    expect(initMicrosoftClarity('clarity1234')).toBe(true)
    expect(initMicrosoftClarity('clarity1234')).toBe(true)

    const scripts = document.querySelectorAll(`#${CLARITY_SCRIPT_ID}`)
    expect(scripts).toHaveLength(1)
    expect((scripts[0] as HTMLScriptElement).src).toBe('https://www.clarity.ms/tag/clarity1234')
    expect((scripts[0] as HTMLScriptElement).async).toBe(true)
    expect(typeof window.clarity).toBe('function')

    const { setClarityTag, trackEvent } = useAnalytics()
    setClarityTag('plan', 'enterprise')
    expect(window.clarity?.q).toContainEqual(['set', 'plan', 'enterprise'])

    initGoogleAnalytics('G-TEST12345')
    const gtagSpy = vi.spyOn(window, 'gtag')
    trackEvent('analyze_ai_stock', { items: 10 })
    expect(gtagSpy).toHaveBeenCalledWith('event', 'analyze_ai_stock', { items: 10 })
  })

  it('safely no-ops when IDs are empty or invalid', () => {
    expect(initGoogleAnalytics('')).toBe(false)
    expect(initMicrosoftClarity('')).toBe(false)
    expect(document.head.querySelectorAll('script')).toHaveLength(0)
  })
})
