import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLARITY_SCRIPT_ID,
  GOOGLE_TAG_SCRIPT_ID,
  initGoogleTag,
  initMicrosoftClarity,
  isValidClarityProjectId,
  isValidGoogleTagId,
  trackPageView,
  useAnalytics
} from './useAnalytics'

describe('useAnalytics (Google Tag & Microsoft Clarity)', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    delete window.dataLayer
    delete window.gtag
    delete window.clarity
  })

  it('validates Google Tag IDs (GTM-, GT-, G-, AW-) and Microsoft Clarity project IDs', () => {
    expect(isValidGoogleTagId('GTM-ABCDEF1')).toBe(true)
    expect(isValidGoogleTagId('G-ABCD123456')).toBe(true)
    expect(isValidGoogleTagId('GT-12345')).toBe(true)
    expect(isValidGoogleTagId('AW-987654')).toBe(true)
    expect(isValidGoogleTagId('')).toBe(false)
    expect(isValidGoogleTagId('invalid-id')).toBe(false)
    expect(isValidGoogleTagId('GTM-123" onload="alert(1)')).toBe(false)

    expect(isValidClarityProjectId('k9x8abc123')).toBe(true)
    expect(isValidClarityProjectId('')).toBe(false)
    expect(isValidClarityProjectId('ab')).toBe(false)
    expect(isValidClarityProjectId('bad/id?x=1')).toBe(false)
  })

  it('injects Google Tag (gtm.js) script idempotently and tracks SPA page views', () => {
    expect(initGoogleTag('GTM-TEST123')).toBe(true)
    expect(initGoogleTag('GTM-TEST123')).toBe(true)

    const scripts = document.querySelectorAll(`#${GOOGLE_TAG_SCRIPT_ID}`)
    expect(scripts).toHaveLength(1)
    expect((scripts[0] as HTMLScriptElement).src).toBe('https://www.googletagmanager.com/gtm.js?id=GTM-TEST123')
    expect((scripts[0] as HTMLScriptElement).async).toBe(true)
    expect(typeof window.gtag).toBe('function')
    expect(window.dataLayer?.length).toBe(1)

    const gtagSpy = vi.spyOn(window, 'gtag')
    trackPageView('GTM-TEST123', '/insight-dashboard', 'Insight Dashboard')
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'page_view',
      expect.objectContaining({
        send_to: 'GTM-TEST123',
        page_path: '/insight-dashboard',
        page_title: 'Insight Dashboard'
      })
    )
  })

  it('does not duplicate gtm.js script if already rendered in head', () => {
    const preRendered = document.createElement('script')
    preRendered.id = GOOGLE_TAG_SCRIPT_ID
    preRendered.src = 'https://www.googletagmanager.com/gtm.js?id=G-PRE123'
    document.head.appendChild(preRendered)

    expect(initGoogleTag('G-PRE123')).toBe(true)
    expect(document.querySelectorAll(`script[src*="googletagmanager.com/gtm.js"]`)).toHaveLength(1)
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

    initGoogleTag('GTM-TEST123')
    const gtagSpy = vi.spyOn(window, 'gtag')
    trackEvent('analyze_ai_stock', { items: 10 })
    expect(gtagSpy).toHaveBeenCalledWith('event', 'analyze_ai_stock', { items: 10 })
  })

  it('safely no-ops when IDs are empty or invalid', () => {
    expect(initGoogleTag('')).toBe(false)
    expect(initMicrosoftClarity('')).toBe(false)
    expect(document.head.querySelectorAll('script')).toHaveLength(0)
  })
})
