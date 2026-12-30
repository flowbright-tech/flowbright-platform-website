export const RELOADED_BUILD_STORAGE_KEY = 'srp_reloaded_build_id'

export interface LatestBuildManifest {
  id?: string
  timestamp?: number
}

export interface ServiceWorkerRegistrationLike {
  waiting?: { postMessage: (msg: any) => void } | null
  update: () => Promise<unknown> | void
}

/**
 * Determines whether the server manifest advertises a newer build than the running bundle.
 */
export const hasNewBuild = (
  currentBuildId?: string | null,
  latestBuildId?: string | null
): boolean => {
  const current = (currentBuildId || '').trim()
  const latest = (latestBuildId || '').trim()
  if (!current || !latest) return false
  return current !== latest
}

/**
 * Prevents infinite reload loops by ensuring we reload at most once per newly detected build ID.
 */
export const shouldReloadForBuild = (
  latestBuildId?: string | null,
  lastReloadedBuildId?: string | null
): boolean => {
  const latest = (latestBuildId || '').trim()
  if (!latest) return false
  return latest !== (lastReloadedBuildId || '').trim()
}

/**
 * Wakes any waiting Service Worker (including older 'prompt' workers) and requests an update check.
 */
export const activateWaitingServiceWorkers = async (
  registrations: readonly ServiceWorkerRegistrationLike[]
): Promise<boolean> => {
  let activatedWaiting = false
  for (const reg of registrations) {
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' })
      activatedWaiting = true
    }
    try {
      await reg.update()
    } catch {
      // Ignore transient network errors when offline
    }
  }
  return activatedWaiting
}

/**
 * Clears all Cache Storage entries (Workbox precaches / runtime caches) before a forced reload.
 */
export const clearBrowserCaches = async (): Promise<void> => {
  if (typeof caches === 'undefined') return
  try {
    const keys = await caches.keys()
    await Promise.all(keys.map(key => caches.delete(key)))
  } catch {
    // Ignore CacheStorage access errors in restricted contexts
  }
}

export interface ForceUpdateDeps {
  currentBuildId?: string
  baseURL?: string
  fetchFn?: typeof fetch
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
  getRegistrations?: () => Promise<readonly ServiceWorkerRegistrationLike[]>
  clearCaches?: () => Promise<void>
  reload?: () => void
}

/**
 * Checks `/_nuxt/builds/latest.json` with cache busting (`no-store`) and forces a single clean reload
 * whenever a newer static deployment is live.
 */
export const checkAndForceUpdate = async (deps: ForceUpdateDeps): Promise<boolean> => {
  const currentBuildId = deps.currentBuildId || ''
  const fetchFn = deps.fetchFn || (typeof fetch !== 'undefined' ? fetch : undefined)
  if (!currentBuildId || !fetchFn) return false

  const base = (deps.baseURL || '/').replace(/\/+$/, '')
  const manifestUrl = `${base}/_nuxt/builds/latest.json?t=${Date.now()}`

  try {
    const res = await fetchFn(manifestUrl, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache'
      }
    })

    if (!res.ok) return false

    const manifest = (await res.json().catch(() => null)) as LatestBuildManifest | null
    const latestId = manifest?.id

    if (!hasNewBuild(currentBuildId, latestId)) {
      return false
    }

    const lastReloaded = deps.storage?.getItem(RELOADED_BUILD_STORAGE_KEY)
    if (!shouldReloadForBuild(latestId, lastReloaded)) {
      return false
    }

    deps.storage?.setItem(RELOADED_BUILD_STORAGE_KEY, latestId!)

    if (deps.getRegistrations) {
      const regs = await deps.getRegistrations().catch(() => [])
      await activateWaitingServiceWorkers(regs)
    }

    if (deps.clearCaches) {
      await deps.clearCaches()
    } else {
      await clearBrowserCaches()
    }

    if (deps.reload) {
      deps.reload()
    } else if (typeof window !== 'undefined') {
      window.location.reload()
    }

    return true
  } catch {
    // Ignore offline / network failures so the running app stays usable
    return false
  }
}
