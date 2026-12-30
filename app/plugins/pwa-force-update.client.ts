import { defineNuxtPlugin, useRuntimeConfig } from '#imports'
import {
  activateWaitingServiceWorkers,
  checkAndForceUpdate,
  clearBrowserCaches
} from '../composables/useAppUpdate'

const MIN_CHECK_INTERVAL_MS = 15_000

export default defineNuxtPlugin((nuxtApp) => {
  if (!import.meta.client || import.meta.dev) return

  const config = useRuntimeConfig()
  const currentBuildId = String(config?.app?.buildId || '')
  const baseURL = String(config?.app?.baseURL || '/')

  let isReloading = false
  let lastCheckAt = 0

  const triggerSingleReload = () => {
    if (isReloading) return
    isReloading = true
    window.location.reload()
  }

  const runUpdateCheck = async (force = false) => {
    const now = Date.now()
    if (!force && now - lastCheckAt < MIN_CHECK_INTERVAL_MS) {
      return
    }
    lastCheckAt = now

    // 1. Wake any waiting Service Worker and check for a newer sw.js
    if ('serviceWorker' in navigator) {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await activateWaitingServiceWorkers(registrations)
      } catch {
        // Ignore SW errors in restricted browsers
      }
    }

    // 2. Compare deployed build ID against /_nuxt/builds/latest.json (no-store)
    await checkAndForceUpdate({
      currentBuildId,
      baseURL,
      storage: typeof window !== 'undefined' ? window.sessionStorage : null,
      getRegistrations: 'serviceWorker' in navigator
        ? () => navigator.serviceWorker.getRegistrations()
        : undefined,
      clearCaches: clearBrowserCaches,
      reload: triggerSingleReload
    })
  }

  // Reload immediately when a newly activated Service Worker takes control of an existing page
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) {
        triggerSingleReload()
      }
    })
  }

  // React to Nuxt's built-in manifest update detection
  nuxtApp.hook('app:manifest:update', async () => {
    await clearBrowserCaches()
    triggerSingleReload()
  })

  // Check immediately on page load / reload
  void runUpdateCheck(true)

  // Re-check whenever user switches back to an already-open tab
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void runUpdateCheck(false)
    }
  })

  window.addEventListener('focus', () => {
    void runUpdateCheck(false)
  })
})
