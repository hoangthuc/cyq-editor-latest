import { createI18n } from 'vue-i18n'
import type { I18n } from 'vue-i18n'
import './types'

export const SUPPORTED_LOCALES = [
  { code: 'zh', name: '中文' },
  { code: 'en', name: 'English' },
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
] as const

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]['code']

const loadedLocales = new Set<string>()

function resolveLocale(code: string): LocaleCode {
  const found = SUPPORTED_LOCALES.find((l) => l.code === code)
  return found?.code ?? 'en'
}

function readStoredLocale(): LocaleCode {
  if (typeof localStorage === 'undefined') return 'zh'
  return resolveLocale(localStorage.getItem('lang') ?? 'zh')
}

export const i18n: I18n = createI18n({
  legacy: false,
  locale: readStoredLocale(),
  fallbackLocale: 'en',
  messages: {},
})

function applyGlobalLocale(locale: LocaleCode): void {
  if (typeof i18n.global.locale === 'string') {
    ;(i18n.global as { locale: string }).locale = locale
  } else {
    i18n.global.locale.value = locale
  }
}

function readGlobalLocale(): string {
  return typeof i18n.global.locale === 'string'
    ? i18n.global.locale
    : i18n.global.locale.value
}

export async function loadLocale(code: string): Promise<void> {
  const locale = resolveLocale(code)
  if (loadedLocales.has(locale)) return

  const messages = (await import(`./locales/${locale}.json`)).default
  i18n.global.setLocaleMessage(locale, messages)
  loadedLocales.add(locale)
}

export async function setLocale(code: string): Promise<void> {
  const locale = resolveLocale(code)
  await loadLocale(locale)
  if (readGlobalLocale() !== locale) {
    applyGlobalLocale(locale)
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('lang', locale)
  }
}

export async function setupI18n(): Promise<void> {
  const initial = readStoredLocale()
  await loadLocale('en')
  if (initial !== 'en') await loadLocale(initial)
  applyGlobalLocale(initial)
}
