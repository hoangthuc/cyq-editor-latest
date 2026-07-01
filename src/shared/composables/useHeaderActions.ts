import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSessionStore } from '@/shared/stores/session'
import { useUiStore } from '@/shared/stores/ui'
import { SUPPORTED_LOCALES } from '@/shared/i18n'
import { translateContent } from '@/shared/i18n/translateContent'
import { useTemplateSaver } from '@/shared/composables/useTemplateSaver'
import { useProductSaver } from '@/shared/composables/useProductSaver'

export function useHeaderActions() {
  const session = useSessionStore()
  const ui = useUiStore()
  const { t } = useI18n()
  const templateSaver = useTemplateSaver()
  const productSaver = useProductSaver()
  const saving = ref(false)

  const btnClass = 'shell-btn'

  const langModel = computed({
    get: () => session.lang,
    set: (value: string) => session.setLang(value),
  })

  async function onSaveTemplate(): Promise<void> {
    if (saving.value) return
    saving.value = true
    ui.showLoading('editor.saving')
    try {
      const ok = await templateSaver.save()
      if (ok) ui.toast(t('editor.saveSuccess'), { variant: 'success', title: t('editor.success') })
      else await ui.alert(t('editor.saveFailed'), { variant: 'danger', title: t('editor.error') })
    } finally {
      ui.hideLoading()
      saving.value = false
    }
  }

  async function onCreateProduct(): Promise<void> {
    if (saving.value) return
    saving.value = true
    ui.showLoading('editor.saving')
    try {
      const ok = await productSaver.createProduct()
      if (!ok) await ui.alert(t('editor.storeInvalid'), { variant: 'danger', title: t('editor.error') })
    } finally {
      ui.hideLoading()
      saving.value = false
    }
  }

  async function onSaveProduct(event: MouseEvent): Promise<void> {
    if (saving.value) return
    const mode =
      (event.currentTarget as HTMLElement).getAttribute('data-type') === 'done' ? 'done' : 'save'

    saving.value = true
    ui.showLoading('editor.saving')
    try {
      const prep = await productSaver.refreshSetPageForSave()
      if (!prep) return

      const result = await productSaver.saveTemplateProduct(mode, prep)
      await handleSaveResult(result)
    } finally {
      ui.hideLoading()
      saving.value = false
    }
  }

  async function onDoneProduct(event: MouseEvent): Promise<void> {
    if (saving.value) return
    const mode =
      (event.currentTarget as HTMLElement).getAttribute('data-type') === 'done' ? 'done' : 'save'

    saving.value = true
    ui.showLoading('editor.saving')
    try {
      const prep = await productSaver.refreshSetPageForSave()
      if (!prep) return

      const result = await productSaver.saveDoneProduct(mode, prep)
      if (!(await handleSaveResult(result))) return
      if (result.redirectUrl) window.location.href = result.redirectUrl
    } finally {
      ui.hideLoading()
      saving.value = false
    }
  }

  async function handleSaveResult(result: {
    ok: boolean
    description?: string
    needsAuth?: boolean
    cancelled?: boolean
    error?: 'template_save'
  }): Promise<boolean> {
    if (result.needsAuth) {
      await ui.alert(t('editor.fillPhoneToSave'), { variant: 'warning', title: t('editor.warning') })
      return false
    }
    if (result.cancelled) return false
    if (result.error === 'template_save') {
      await ui.alert(t('editor.saveTemplateError'), {
        variant: 'danger',
        title: t('editor.error'),
      })
      return false
    }
    if (!result.ok) return false

    const extra = result.description ? translateContent(result.description) : ''
    ui.toast(extra ? `${t('editor.saveDone')}\n${extra}` : t('editor.saveDone'), {
      variant: 'success',
      title: t('editor.success'),
    })
    return true
  }

  return {
    session,
    t,
    saving,
    btnClass,
    languages: SUPPORTED_LOCALES,
    langModel,
    onSaveTemplate,
    onCreateProduct,
    onSaveProduct,
    onDoneProduct,
  }
}
