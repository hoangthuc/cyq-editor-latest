import { useSessionStore } from '@/shared/stores/session'
import { fontService, mediaService, userService } from '@/core/api/services'
import type { FontItem } from '@/shared/types/editor'
import { setLocale } from '@/shared/i18n'

/**
 * Bootstrap phiên làm việc — port các bước trong App.vue cũ (onBeforeMount/onMounted):
 * checkUser, checkIdentification, loadFontCSS. Fail mềm khi backend không phản hồi.
 */
export function useAppBootstrap(): { run: () => Promise<void> } {
  const session = useSessionStore()

  async function checkUser(): Promise<void> {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('accessToken') : null
    session.setToken(token)
    if (!token) return
    const res = await userService.profile()
    if (!res.result || res.message) {
      if (typeof localStorage !== 'undefined') localStorage.removeItem('accessToken')
      session.setToken(null)
      return
    }
    const user = res.data as
      | { _id?: string; apikey?: string; role?: { name?: string } }
      | undefined
    if (!user) return
    session.setAuth({
      userId: user._id ?? null,
      apiKey: user.apikey ?? null,
      isAdmin: user.role?.name === 'admin',
    })
  }

  async function checkIdentification(): Promise<void> {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('mediaID') : null
    const res = await mediaService.identification(stored ? { mediaID: stored } : {})
    const id = (res as { _id?: string })._id
    if (id) {
      if (typeof localStorage !== 'undefined') localStorage.setItem('mediaID', id)
      session.setMediaID(id)
    } else {
      session.setToken(null)
    }
  }

  function loadFontCss(): void {
    if (typeof document === 'undefined') return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = fontService.cssUrl()
    document.head.appendChild(link)
  }

  async function loadFontList(): Promise<void> {
    const res = await fontService.list(1000)
    if (!res.result || !Array.isArray(res.data)) return
    const fonts: FontItem[] = (res.data as Array<Record<string, unknown>>)
      .map((item) => ({
        name: String(item.name ?? ''),
        value: String(item.fontFamily ?? item.name ?? ''),
        url: item.url as string | undefined,
        files: item.files as unknown[] | undefined,
        language: (item.language as string[]) ?? ['en'],
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
    session.setFonts(fonts)
  }

  async function run(): Promise<void> {
    const storedLang =
      (typeof localStorage !== 'undefined' && localStorage.getItem('lang')) || 'zh'
    await setLocale(storedLang)
    session.lang = storedLang
    loadFontCss()
    await Promise.allSettled([checkUser().then(checkIdentification), loadFontList()])
  }

  return { run }
}
