import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type EditorChromeTheme = 'light-toolbar' | 'dark-unified'

const STORAGE_KEY = 'editorChromeTheme'

function isEditorChromeTheme(value: string | null): value is EditorChromeTheme {
  return value === 'light-toolbar' || value === 'dark-unified'
}

/** Gắn preset lên <html> để CSS variables cascade. */
export function applyEditorThemeToDom(theme: EditorChromeTheme): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.editorTheme = theme
}

export const useThemeStore = defineStore('theme', () => {
  const chromeTheme = ref<EditorChromeTheme>('light-toolbar')

  const isDarkUnified = computed(() => chromeTheme.value === 'dark-unified')

  function setChromeTheme(value: EditorChromeTheme): void {
    chromeTheme.value = value
    applyEditorThemeToDom(value)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, value)
    }
  }

  function toggleChromeTheme(): void {
    setChromeTheme(chromeTheme.value === 'light-toolbar' ? 'dark-unified' : 'light-toolbar')
  }

  function initFromStorage(): void {
    const stored =
      typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (isEditorChromeTheme(stored)) {
      chromeTheme.value = stored
    }
    applyEditorThemeToDom(chromeTheme.value)
  }

  return {
    chromeTheme,
    isDarkUnified,
    setChromeTheme,
    toggleChromeTheme,
    initFromStorage,
  }
})
