import { describe, it, expect, vi } from 'vitest'
import {
  activateWaitingServiceWorkers,
  checkAndForceUpdate,
  hasNewBuild,
  RELOADED_BUILD_STORAGE_KEY,
  shouldReloadForBuild
} from './useAppUpdate'

describe('useAppUpdate (Force Reload on New Deploy)', () => {
  it('detects new build IDs accurately', () => {
    expect(hasNewBuild('build-v1', 'build-v2')).toBe(true)
    expect(hasNewBuild('build-v1', 'build-v1')).toBe(false)
    expect(hasNewBuild('', 'build-v2')).toBe(false)
    expect(hasNewBuild('build-v1', '')).toBe(false)
  })

  it('prevents infinite reload loops using last reloaded build ID', () => {
    expect(shouldReloadForBuild('build-v2', null)).toBe(true)
    expect(shouldReloadForBuild('build-v2', 'build-v1')).toBe(true)
    expect(shouldReloadForBuild('build-v2', 'build-v2')).toBe(false)
  })

  it('posts SKIP_WAITING to waiting service workers and triggers update()', async () => {
    const postMessage = vi.fn()
    const update = vi.fn()
    const activated = await activateWaitingServiceWorkers([
      { waiting: { postMessage }, update }
    ])

    expect(activated).toBe(true)
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('clears caches, activates waiting SW, and reloads once when latest.json has a newer buildId', async () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) }
    }
    const postMessage = vi.fn()
    const swUpdate = vi.fn()
    const clearCaches = vi.fn(async () => {})
    const reload = vi.fn()

    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 'build-v2', timestamp: Date.now() })
    })) as unknown as typeof fetch

    const firstRun = await checkAndForceUpdate({
      currentBuildId: 'build-v1',
      baseURL: '/',
      fetchFn,
      storage,
      getRegistrations: async () => [{ waiting: { postMessage }, update: swUpdate }],
      clearCaches,
      reload
    })

    expect(firstRun).toBe(true)
    expect(fetchFn).toHaveBeenCalledWith(
      expect.stringMatching(/^\/_nuxt\/builds\/latest\.json\?t=\d+$/),
      expect.objectContaining({ cache: 'no-store' })
    )
    expect(store.get(RELOADED_BUILD_STORAGE_KEY)).toBe('build-v2')
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(clearCaches).toHaveBeenCalledTimes(1)
    expect(reload).toHaveBeenCalledTimes(1)

    // Second check for the same build ID must NOT trigger another reload (anti-loop guard)
    const secondRun = await checkAndForceUpdate({
      currentBuildId: 'build-v1',
      baseURL: '/',
      fetchFn,
      storage,
      clearCaches,
      reload
    })

    expect(secondRun).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does nothing when deployed build matches current build', async () => {
    const reload = vi.fn()
    const fetchFn = vi.fn(async () => ({
      ok: true,
      json: async () => ({ id: 'build-v1' })
    })) as unknown as typeof fetch

    const updated = await checkAndForceUpdate({
      currentBuildId: 'build-v1',
      fetchFn,
      reload
    })

    expect(updated).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})
