import { getCurrentScope, onScopeDispose, ref, watch, type Ref } from 'vue'

export const DEFAULT_SEARCH_DEBOUNCE_MS = 1000

export function useDebounce<T>(value: Ref<T>, delay = DEFAULT_SEARCH_DEBOUNCE_MS) {
  const debouncedValue = ref(value.value) as Ref<T>
  let timeout: ReturnType<typeof setTimeout> | null = null

  watch(value, (newVal) => {
    if (timeout !== null) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(() => {
      timeout = null
      debouncedValue.value = newVal
    }, delay)
  })

  if (getCurrentScope()) {
    onScopeDispose(() => {
      if (timeout !== null) {
        clearTimeout(timeout)
        timeout = null
      }
    })
  }

  return debouncedValue
}

export function useDebounceFn<T extends (...args: any[]) => any>(
  fn: T,
  delay = DEFAULT_SEARCH_DEBOUNCE_MS
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timeoutId: ReturnType<typeof setTimeout> | null = null

  const debounced = (...args: Parameters<T>) => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
    }
    timeoutId = setTimeout(() => {
      timeoutId = null
      fn(...args)
    }, delay)
  }

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
      timeoutId = null
    }
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      debounced.cancel()
    })
  }

  return debounced
}
