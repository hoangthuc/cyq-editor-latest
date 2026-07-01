import { onBeforeUnmount, onMounted, ref } from 'vue'

const MOBILE_QUERY = '(max-width: 767px)'
const TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)'

function listen(query: string, callback: (matches: boolean) => void): () => void {
  const mql = window.matchMedia(query)
  callback(mql.matches)
  const handler = (event: MediaQueryListEvent): void => callback(event.matches)
  mql.addEventListener('change', handler)
  return () => mql.removeEventListener('change', handler)
}

/** Reactive breakpoint helpers for responsive editor layout. */
export function useBreakpoint() {
  const isMobile = ref(
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false,
  )
  const isTablet = ref(
    typeof window !== 'undefined' ? window.matchMedia(TABLET_QUERY).matches : false,
  )

  let stopMobile: (() => void) | null = null
  let stopTablet: (() => void) | null = null

  onMounted(() => {
    stopMobile = listen(MOBILE_QUERY, (matches) => {
      isMobile.value = matches
    })
    stopTablet = listen(TABLET_QUERY, (matches) => {
      isTablet.value = matches
    })
  })

  onBeforeUnmount(() => {
    stopMobile?.()
    stopTablet?.()
  })

  return { isMobile, isTablet }
}
