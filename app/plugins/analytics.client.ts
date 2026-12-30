import { defineNuxtPlugin, useRouter, useRuntimeConfig } from '#imports'
import {
  initGoogleTag,
  initMicrosoftClarity,
  trackPageView
} from '../composables/useAnalytics'

export default defineNuxtPlugin(() => {
  if (!import.meta.client) return

  const config = useRuntimeConfig()
  const googleTagId = String(
    config?.public?.googleTagId || config?.public?.gaMeasurementId || ''
  ).trim()
  const clarityId = String(config?.public?.clarityProjectId || '').trim()

  if (initGoogleTag(googleTagId)) {
    const router = useRouter()

    // Track initial route load
    const initialRoute = router.currentRoute.value
    trackPageView(googleTagId, initialRoute.fullPath || window.location.pathname, document.title)

    // Track SPA client-side route transitions
    router.afterEach((to) => {
      setTimeout(() => {
        trackPageView(googleTagId, to.fullPath, document.title)
      }, 0)
    })
  }

  if (clarityId) {
    initMicrosoftClarity(clarityId)
  }
})
