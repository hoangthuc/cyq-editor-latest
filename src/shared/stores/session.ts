import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { EditorType, FontItem } from '@/shared/types/editor'
import { setApiCredentials } from '@/core/api/credentials'
import { setLocale } from '@/shared/i18n'

/**
 * State phiên làm việc (app/session) — tách từ globalData phẳng của source cũ.
 * Giữ token/apiKey/mediaID/userId + fonts/lang (App.vue cũ: checkUser,
 * checkIdentification, loadFontCSS).
 */
export const useSessionStore = defineStore('session', () => {
  const type = ref<EditorType>('createTemplate')
  const isAdmin = ref(false)
  const owner = ref(false)
  const isUser = ref(false)

  const token = ref<string | null>(null)
  const apiKey = ref<string | null>(null)
  const mediaID = ref<string | null>(null)
  const userId = ref<string | null>(null)

  const lang = ref('zh')
  const fonts = ref<FontItem[]>([])
  const design = ref(false)
  const pageId = ref<string | null>(null)

  function syncCredentials(): void {
    setApiCredentials({ token: token.value, apiKey: apiKey.value, mediaID: mediaID.value })
  }

  function setType(value: EditorType): void {
    type.value = value
  }

  function setToken(value: string | null): void {
    token.value = value
    syncCredentials()
  }

  function setAuth(payload: { userId?: string | null; apiKey?: string | null; isAdmin?: boolean }): void {
    if (payload.userId !== undefined) userId.value = payload.userId
    if (payload.apiKey !== undefined) apiKey.value = payload.apiKey
    if (payload.isAdmin !== undefined) isAdmin.value = payload.isAdmin
    isUser.value = Boolean(userId.value)
    syncCredentials()
  }

  function setMediaID(value: string | null): void {
    mediaID.value = value
    syncCredentials()
  }

  function setLang(value: string): void {
    lang.value = value
    void setLocale(value)
  }

  function setFonts(value: FontItem[]): void {
    fonts.value = value
  }

  function setOwner(value: boolean): void {
    owner.value = value
  }

  function setDesign(value: boolean): void {
    design.value = value
  }

  function setPageId(value: string | null): void {
    pageId.value = value
  }

  return {
    type,
    isAdmin,
    owner,
    isUser,
    design,
    pageId,
    token,
    apiKey,
    mediaID,
    userId,
    lang,
    fonts,
    setType,
    setToken,
    setAuth,
    setMediaID,
    setLang,
    setFonts,
    setOwner,
    setDesign,
    setPageId,
    syncCredentials,
  }
})
