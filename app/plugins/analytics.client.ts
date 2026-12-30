import { defineNuxtPlugin, useRouter, useRuntimeConfig } from '#imports'
import {
  initGoogleAnalytics,
  initMicrosoftClarity,
  trackPageView
} from '../composables/useAnalytics'

export default defineNuxtPlugin(() => {
  if (!import.meta.client) return

  const config = useRuntimeConfig()
  const gaId = String(config?.public?.gaMeasurementId || '').trim()
  const clarityId = String(config?.public?.clarityProjectId || '').trim()

  if (initGoogleAnalytics(gaId)) {
    const router = useRouter()

    // Track initial route load
    const initialRoute = router.currentRoute.value
    trackPageView(gaId, initialRoute.fullPath || window.location.pathname, document.title)

    // Track SPA client-side route transitions
    router.afterEach((to) => {
      // Allow Nuxt head/title to settle on next tick before logging page_view
      setTimeout(() => {
        trackPageView(gaId, to.fullPath, document.title)
      }, 0)
    })
  }

  if (clarityId) {
    initMicrosoftClarity(clarityId)
  }
})
