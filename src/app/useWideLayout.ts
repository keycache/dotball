import { useSyncExternalStore } from 'react'

const WIDE_QUERY = '(min-width: 1280px)'

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(WIDE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const getSnapshot = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(WIDE_QUERY).matches

/** True on desktop-width viewports, where the match page can use side columns. */
export function useWideLayout(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
