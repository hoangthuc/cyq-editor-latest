/**
 * Lưu / tạo product — port createNewProduct, saveTemplateProduct, saveDoneProduct
 * từ Header.vue cũ (longrun-editor).
 */
import { ref, toRaw } from 'vue'
import { setPage, type PageCanvasMeta } from '@/core/canvas/canvasPageOps'
import { buildTemplateDataFromCanvas, type CanvasTemplateJSON } from '@/core/canvas/canvasSerialization'
import { setupProductArea, type TemplatePageRef } from '@/core/canvas/canvasTemplateOps'
import {
  mediaService,
  productService,
  storeService,
  templateService,
} from '@/core/api/services'
import { getEnvironmentConfig } from '@/core/api/environment'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { usePanelsStore } from '@/shared/stores/panels'
import { useProductStore } from '@/shared/stores/product'
import { useSessionStore } from '@/shared/stores/session'
import { useTemplateStore } from '@/shared/stores/template'
import type { ProductDetail, ProductListPosition } from '@/shared/types/product'
import { useTemplateSaver } from '@/shared/composables/useTemplateSaver'
import { useUiStore } from '@/shared/stores/ui'
import { useI18n } from 'vue-i18n'

/** Tiếp tục save/done sau khi đăng nhập — tương đương stepContinue cũ. */
const stepContinue = ref<'save' | 'done' | ''>('')

/** Origin key — dịch qua `t()` khi hiển thị toast (Header.vue cũ: Saved designs). */
export const SAVE_DESIGN_DESCRIPTION_ORIGIN =
  'Your design has been saved in Saved designs'

export interface SaveTemplateProductResult {
  ok: boolean
  description?: string
  needsAuth?: boolean
  cancelled?: boolean
  error?: 'template_save'
  redirectUrl?: string
}

/** Dữ liệu export từ setPage trước khi PUT/POST template — port listCanvas + inFile cũ. */
export interface PrepareSaveResult {
  templateData: CanvasTemplateJSON
  inFile: string | null
  printFile: unknown[]
  canvasId: string | null
  listCanvas: PageCanvasMeta[]
}

function pageRefsFromPages(
  pages: ReturnType<typeof usePagesStore>['pages'],
): TemplatePageRef[] {
  return pages.map((p) => ({
    _id: p._id,
    position: p.position,
    display: p.display,
    thumbnail: p.thumbnail,
    isDefault: p.isDefault,
  }))
}

/** Giữ thumbnail cũ cho page không chụp lại trong lần setPage này. */
function enrichListCanvasThumbnails(
  listCanvas: PageCanvasMeta[],
  storedPages: ReturnType<typeof usePagesStore>['pages'],
): PageCanvasMeta[] {
  return listCanvas.map((meta) => {
    if (meta.thumbnail !== undefined) return meta
    const existing = storedPages.find((p) => p._id === meta._id)
    return { ...meta, thumbnail: existing?.thumbnail ?? null }
  })
}

function normalizeListPositionForUpdate(positions: ProductListPosition[]): unknown[] {
  return toRaw(positions).map((item) => {
    const raw = toRaw(item) as ProductListPosition & { attribute?: { _id?: string } | string }
    const attribute =
      typeof raw.attribute === 'object' && raw.attribute !== null
        ? raw.attribute._id
        : raw.attribute
    return {
      ...raw,
      attribute,
      listOption: raw.listOption?.map((opt) => {
        const o = toRaw(opt)
        const bg = o.backgroundImage as { _id?: string } | string | undefined
        return {
          ...o,
          attributeOption: o.attributeOption?._id ?? o.attributeOption,
          backgroundImage: typeof bg === 'object' && bg !== null ? bg._id : bg,
        }
      }),
    }
  })
}

function storeListFromResponse(res: Record<string, unknown>): Array<{ publicId: string }> {
  const data = res.data
  if (Array.isArray(data)) return data as Array<{ publicId: string }>
  if (data && typeof data === 'object' && Array.isArray((data as { data?: unknown }).data)) {
    return (data as { data: Array<{ publicId: string }> }).data
  }
  return []
}

function templateThumbnail(entity: Record<string, unknown> | null): string {
  if (!entity) return ''
  const top = entity.thumbnail
  if (typeof top === 'string' && top) return top
  const data = entity.data as Record<string, unknown> | undefined
  const nested = data?.thumbnail
  return typeof nested === 'string' ? nested : ''
}

export function useProductSaver() {
  const editor = useEditorStore()
  const session = useSessionStore()
  const templateStore = useTemplateStore()
  const productStore = useProductStore()
  const pagesStore = usePagesStore()
  const panels = usePanelsStore()
  const templateSaver = useTemplateSaver()
  const ui = useUiStore()
  const { t } = useI18n()

  /**
   * Gọi setPage(createExportFiles) — export inFile/printFile mọi page,
   * chỉ chụp thumbnail page đang active (không render lại toàn bộ).
   */
  async function refreshSetPageForSave(): Promise<PrepareSaveResult | null> {
    const canvas = editor.canvas
    const product = productStore.detail
    if (!canvas || !product) return null

    const pageRefs = pageRefsFromPages(pagesStore.pages)
    const activePageId =
      pagesStore.currentId ?? pageRefs.find((p) => p.display)?._id ?? pageRefs[0]?._id
    if (!activePageId) return null

    const listCanvas = await setPage(canvas, product, {
      pages: pageRefs,
      activePageId,
      createExportFiles: true,
      thumbnailScope: 'active',
    })
    const enrichedList = enrichListCanvasThumbnails(listCanvas, pagesStore.pages)
    pagesStore.mergeSetPageResults(enrichedList)

    const defaultPage = enrichedList.find((i) => i.isDefault) ?? enrichedList[0]
    const pageId = defaultPage?._id ?? null
    const templateData = buildTemplateDataFromCanvas(canvas, enrichedList, pageId)
    templateData.thumbnail = defaultPage?.thumbnail ?? templateData.thumbnail

    setupProductArea(canvas)

    const printFiles = enrichedList
      .map((p) => p.printFile)
      .filter((f): f is string => Boolean(f))

    return {
      templateData,
      inFile: defaultPage?.inFile ?? null,
      printFile: printFiles,
      canvasId: defaultPage?.canvas ?? null,
      listCanvas: enrichedList,
    }
  }

  async function prepareSaveData(): Promise<PrepareSaveResult | null> {
    return refreshSetPageForSave()
  }

  async function generateMockup(
    product: ProductDetail,
    inFile: string | null,
    canvasId: string | null,
  ): Promise<void> {
    if (!product.publicId || !inFile || !canvasId) return

    const listMockup = (product.listMockup ?? []).filter((i) => i.canvas === canvasId)
    if (!listMockup.length) return

    const displayPosition = product.listPosition?.find((i) => i.display) ?? product.listPosition?.[0]
    const defaultOption = displayPosition?.listOption?.find((i) => i.default)
    const dataColor = defaultOption?.attributeOption?.description

    const pick = Math.floor(Math.random() * listMockup.length)
    const res = await mediaService.mockup(`imagemagic/${product.publicId}`, {
      mockup: listMockup[pick]._id,
      inFile,
      color: dataColor?.replace('#', '') || 'ffffff',
      name: 'thumbnail',
      type: 'product',
    })
    if (!res.result) return

    const url = String((res as Record<string, unknown>).url ?? '')
    if (!url) return

    await productService.update(product.publicId, {
      thumbnail: url,
      gallery: [url],
      listPosition: normalizeListPositionForUpdate(product.listPosition ?? []),
    })
  }

  /**
   * Port saveTemplateProduct(event) — mode từ data-type="save"|"done" trên nút header.
   * Trả về true khi lưu thành công; false khi huỷ / lỗi / cần đăng nhập.
   */
  async function saveTemplateProduct(
    mode: 'save' | 'done' = 'save',
    existingPrep?: PrepareSaveResult | null,
  ): Promise<SaveTemplateProductResult> {
    stepContinue.value = mode

    const template = templateStore.currentTemplate
    session.setOwner(Boolean(template?.user && (template.user as { _id?: string })._id === session.userId))

    const prep = existingPrep ?? (await prepareSaveData())
    if (!prep) return { ok: false }

    const { templateData, inFile, canvasId } = prep
    const product = productStore.detail
    if (!product) return { ok: false }

    if (!session.token) {
      return { ok: false, needsAuth: true }
    }

    const templatePublicId = templateStore.currentTemplateId
    const attributeOption = productStore.selectAttribute.map((i) => i.attributeOption)
    const currentTemplate = templateStore.currentTemplate

    const isOwnerSameTemplate =
      session.owner &&
      currentTemplate?._id != null &&
      currentTemplate._id === product.template?._id

    // Source cũ: top-level printFile = []; per-page inFile/printFile nằm trong data.pages.
    const apiPayload = { data: templateData, inFile, printFile: [] as unknown[] }

    if (isOwnerSameTemplate) {
      const confirmed = await ui.confirm(
        t('dialog.confirmUpdateProduct'),
        {
          title: t('dialog.updateProductTitle'),
          variant: 'warning',
          confirmText: t('editor.update'),
          cancelText: t('editor.cancel'),
        },
      )
      if (!confirmed) return { ok: false, cancelled: true }
      if (!templatePublicId) return { ok: false }

      const updated = await templateService.update(templatePublicId, apiPayload)
      if (!updated.result) return { ok: false }

      await generateMockup(product, inFile, canvasId)
      panels.closeComponent()
      stepContinue.value = ''
      return { ok: true }
    }

    let description = ''

    if (session.design) {
      const publicId = String(currentTemplate?.publicId ?? templatePublicId ?? '')
      if (!publicId) return { ok: false }

      const check = await templateService.update(publicId, apiPayload)
      if (!check.result) return { ok: false, error: 'template_save' }

      templateStore.setCurrent(publicId, check as Record<string, unknown>)
    } else {
      const created = await templateService.save(apiPayload)
      if (!created.result) return { ok: false }

      const entity = created as Record<string, unknown>
      const data = entity.data as Record<string, unknown> | undefined
      if (data && !data.pages) {
        data.pages = templateData.pages
      }
      const publicId = String(entity.publicId ?? '')
      templateStore.setCurrent(publicId, entity)
      session.setDesign(true)
      description = SAVE_DESIGN_DESCRIPTION_ORIGIN
    }

    const savedTemplate = templateStore.currentTemplate
    const productId = product._id
    const templateDbId = savedTemplate?._id
    if (!productId || !templateDbId) return { ok: false }

    await templateService.saveDesign({
      product: String(productId),
      template: String(templateDbId),
      thumbnail: templateThumbnail(savedTemplate),
      attributeOption,
    })

    stepContinue.value = ''
    return { ok: true, description }
  }

  /** Port saveDoneProduct(event) — lưu rồi trả URL redirect (Header gọi alert + location.href). */
  async function saveDoneProduct(
    mode: 'save' | 'done' = 'done',
    existingPrep?: PrepareSaveResult | null,
  ): Promise<SaveTemplateProductResult> {
    const result = await saveTemplateProduct(mode, existingPrep)
    if (!result.ok) return result

    const env = getEnvironmentConfig()
    const product = productStore.detail
    const template = templateStore.currentTemplate
    if (!product?.publicId) return { ok: false }

    const attrs = productStore.selectAttribute.map((i) => i.attributeOption)
    let url = `${env.domain}/product/${product.slug}/${product.publicId}?lang=${session.lang}`
    if (template?._id !== product.template?._id) {
      url += `&tid=${template?.publicId}&attributes=${attrs.join(',')}`
    }
    return { ...result, redirectUrl: url }
  }

  /** Gọi lại sau đăng nhập — port signIn() stepContinue cũ. */
  async function resumeAfterAuth(): Promise<SaveTemplateProductResult> {
    const action = stepContinue.value
    stepContinue.value = ''
    if (action === 'save') return saveTemplateProduct('save')
    if (action === 'done') return saveDoneProduct('done')
    return { ok: false }
  }

  function setStepContinue(mode: 'save' | 'done' | ''): void {
    stepContinue.value = mode
  }

  async function createProduct(): Promise<boolean> {
    const env = getEnvironmentConfig()
    const storesRes = await storeService.list({ owner: session.userId })
    const stores = storeListFromResponse(storesRes as Record<string, unknown>)
    if (!stores.length) return false

    if (!(await templateSaver.save())) return false

    const templateId = templateStore.currentTemplateId
    if (!templateId) return false

    const storeId = stores[0].publicId
    window.location.href = `${env.productUrl}/${storeId}/create-product/update-art-work?template=${templateId}`
    return true
  }

  return {
    stepContinue,
    refreshSetPageForSave,
    saveTemplateProduct,
    saveDoneProduct,
    saveProduct: saveTemplateProduct,
    doneProduct: saveDoneProduct,
    resumeAfterAuth,
    setStepContinue,
    createProduct,
  }
}
