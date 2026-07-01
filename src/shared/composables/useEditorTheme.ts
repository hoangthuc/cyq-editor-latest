import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { getEnvironmentConfig } from '@/core/api/environment'
import { useThemeStore, type EditorChromeTheme } from '@/shared/stores/theme'

export function useEditorTheme() {
  const theme = useThemeStore()
  const { chromeTheme, isDarkUnified } = storeToRefs(theme)

  const logoSrc = computed(() =>
    isDarkUnified.value ? '/assets/logo.svg' : '/assets/logo-light.svg',
  )
  const logoHref = getEnvironmentConfig().domain || '/'

  return {
    chromeTheme,
    isDarkUnified,
    logoSrc,
    logoHref,
    setChromeTheme: (value: EditorChromeTheme) => theme.setChromeTheme(value),
    toggleChromeTheme: () => theme.toggleChromeTheme(),
  }
}
