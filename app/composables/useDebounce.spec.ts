import { nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SEARCH_DEBOUNCE_MS, useDebounce, useDebounceFn } from './useDebounce'

describe('useDebounce & useDebounceFn', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses 1000ms as default search debounce delay', () => {
    expect(DEFAULT_SEARCH_DEBOUNCE_MS).toBe(1000)
  })

  it('delays reactive ref updates until default 1000ms elapses', async () => {
    const source = ref('')
    const debounced = useDebounce(source)

    source.value = 'co'
    await nextTick()
    vi.advanceTimersByTime(500)
    expect(debounced.value).toBe('')

    source.value = 'coffee'
    await nextTick()
    vi.advanceTimersByTime(999)
    expect(debounced.value).toBe('')

    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe('coffee')
  })

  it('debounces function calls and supports cancel()', () => {
    const callback = vi.fn()
    const debouncedFn = useDebounceFn(callback)

    debouncedFn('a')
    vi.advanceTimersByTime(500)
    debouncedFn('ab')
    vi.advanceTimersByTime(999)
    expect(callback).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith('ab')

    debouncedFn('cancelled')
    debouncedFn.cancel()
    vi.advanceTimersByTime(2000)
    expect(callback).toHaveBeenCalledTimes(1)
  })
})
