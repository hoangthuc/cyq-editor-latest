/**
 * Nạp template để edit — port runEditTemplate + checkOb(editTemplate/editProduct) từ Editor.vue cũ.
 *
 * URL: ?tid={publicId}  →  GET /template/{tid}?showData=1  →  deserialize canvas
 * + setup product-area, center viewport, set owner nếu user là chủ template.
 *
 * Khi có productDetail (editProduct): ghi đè pages từ listPosition, sync/load mockup.
 */
import { templateService } from '@/core/api/services'
import { deserializeCanvas, type CanvasTemplateJSON } from '@/core/canvas/canvasSerialization'
import {
  ensureProductMockupStack,
  hasSavedProductMockupLayers,
  loadBackgroundProduct,
  syncProductLayersFromGroup,
} from '@/core/canvas/canvasProductOps'
import {
  applyTemplateBackgroundExtras,
  cleanScale,
  fitNonProductDesignToOverlay,
  lockProductMockupLayers,
  normalizeObjectPageIds,
  setupProductArea,
  setObjectsCenter,
  templateHasDesignObjects,
  type TemplatePageRef,
} from '@/core/canvas/canvasTemplateOps'
import { useEditorStore } from '@/shared/stores/editor'
import { useLayersStore } from '@/shared/stores/layers'
import { usePagesStore } from '@/shared/stores/pages'
import { useSessionStore } from '@/shared/stores/session'
import { useTemplateStore } from '@/shared/stores/template'
import type { ProductDetail } from '@/shared/types/product'
import type { PageItem } from '@/shared/types/editor'
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import { existingPageThumbnail, setPage } from '@/core/canvas/canvasPageOps'

export interface TemplateDetail {
  publicId: string
  _id?: string
  user?: { _id?: string }
  data: CanvasTemplateJSON & { pages?: TemplatePageRef[]; objects?: Array<Record<string, unknown>> }
  [key: string]: unknown
}

export interface TemplateLoadOptions {
  skipProductBackground?: boolean
  /** Product entity khi load ?pid= (runEditTemplate cũ dùng globalData.product). */
  productDetail?: ProductDetail | null
}

function hasCanvasPayload(value: unknown): value is CanvasTemplateJSON {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return Array.isArray(v.objects) || Array.isArray(v.pages)
}

/** Chuẩn hoá response API — tương đương postData/getData trả template entity cũ. */
export function parseTemplateDetail(res: Record<string, unknown>): TemplateDetail | null {
  if (res.result === false) return null

  const nested = res.data
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    const entity = nested as Record<string, unknown>
    if (entity.publicId && hasCanvasPayload(entity.data)) {
      return entity as TemplateDetail
    }
    if (hasCanvasPayload(entity)) {
      return {
        publicId: String(res.publicId ?? entity.publicId ?? ''),
        _id: (res._id ?? entity._id) as string | undefined,
        user: (res.user ?? entity.user) as TemplateDetail['user'],
        data: entity as TemplateDetail['data'],
      }
    }
  }

  if (res.publicId && hasCanvasPayload(res.data)) {
    return res as TemplateDetail
  }

  return null
}

/** Pages từ product.listPosition — giữ thumbnail từ template.data.pages nếu có. */
function pagesFromProduct(
  product: ProductDetail,
  templatePages: TemplatePageRef[] = [],
): TemplatePageRef[] {
  const thumbById = new Map(
    templatePages.map((p) => [p._id, existingPageThumbnail(p)] as const),
  )
  return (product.listPosition ?? []).map((item, index) => ({
    _id: item._id,
    position: item.position,
    thumbnail: thumbById.get(item._id) ?? null,
    display: item.display ?? index === 0,
    isDefault: item.isDefault,
  }))
}

async function waitForCanvas(getCanvas: () => ReturnType<typeof useEditorStore>['canvas'], timeoutMs = 8000) {
  const start = Date.now()
  while (!getCanvas()) {
    if (Date.now() - start > timeoutMs) return null
    await new Promise((r) => setTimeout(r, 16))
  }
  return getCanvas()
}

export function useTemplateLoader() {
  const session = useSessionStore()
  const editor = useEditorStore()
  const templateStore = useTemplateStore()
  const pages = usePagesStore()
  const layers = useLayersStore()

  async function load(tid: string, options: TemplateLoadOptions = {}): Promise<boolean> {
    const { productDetail = null, skipProductBackground = false } = options
    templateStore.loading = true
    try {
      const res = await templateService.detail(tid)
      const template = parseTemplateDetail(res as Record<string, unknown>)
      if (!template?.data) {
        console.warn('[useTemplateLoader] template invalid:', tid)
        return false
      }

      const canvas = await waitForCanvas(() => editor.canvas)
      if (!canvas) {
        console.warn('[useTemplateLoader] canvas chưa sẵn sàng')
        return false
      }

      templateStore.setCurrent(template.publicId, template)

      session.setOwner(Boolean(template.user?._id && template.user._id === session.userId))

      let pageRefs: TemplatePageRef[] = template.data.pages ?? []
      if (productDetail?.listPosition?.length) {
        pageRefs = pagesFromProduct(productDetail, template.data.pages ?? [])
        template.data = { ...template.data, pages: pageRefs }
      }

      if (pageRefs.length) {
        const mapped: PageItem[] = pageRefs.map((p, i) => ({
          _id: p._id ?? `page-${i}`,
          position: String(p.position ?? i + 1),
          thumbnail: p.thumbnail ?? null,
          display: p.display ?? i === 0,
          isDefault: p.isDefault,
        }))
        pages.setPages(mapped)
      }

      let payload: CanvasTemplateJSON = { ...template.data }
      if (pageRefs.length && Array.isArray(payload.objects)) {
        payload = {
          ...payload,
          objects: normalizeObjectPageIds(payload.objects as Array<Record<string, unknown>>, pageRefs),
        }
      }

      await deserializeCanvas(canvas, payload)
      applyTemplateBackgroundExtras(canvas, payload as Record<string, unknown>)

      const objs = canvas.getObjects() as Array<FabricObject & { objectType?: string; visible?: boolean }>
      const groupProduct = objs.find((i) => i.type === 'group' && i.objectType === 'product' && i.visible !== false)
      const backendProduct = objs.find((i) => i.type === 'image' && i.objectType === 'product' && i.visible !== false)
      const overlayProduct = objs.find((i) => i.type === 'rect' && i.objectType === 'product' && i.visible !== false)

      if (groupProduct && backendProduct && overlayProduct && productDetail) {
        lockProductMockupLayers(canvas)
        syncProductLayersFromGroup(canvas, productDetail, pageRefs)
        if (!templateHasDesignObjects(template.data.objects as Array<{ objectType?: string; selectable?: boolean }>)) {
          fitNonProductDesignToOverlay(canvas)
        }
      } else if (
        productDetail &&
        session.type === 'editProduct' &&
        !skipProductBackground &&
        !hasSavedProductMockupLayers(canvas)
      ) {
        const displayId = pageRefs.find((p) => p.display)?._id ?? pageRefs[0]?._id
        if (displayId) {
          await loadBackgroundProduct(canvas, productDetail, displayId)
        }
      }

      cleanScale(canvas)
      setupProductArea(canvas)
      setObjectsCenter(canvas)

      const displayId = pages.currentId ?? pageRefs.find((p) => p.display)?._id ?? pageRefs[0]?._id
      if (displayId) {
        pages.applyVisibility(canvas, displayId)
        session.setPageId(displayId)
      }

      if (productDetail && pageRefs.length && displayId) {
        const list = await setPage(canvas, productDetail, {
          pages: pageRefs,
          activePageId: displayId,
          thumbnailScope: 'all',
          preferExistingThumbnails: true,
        })
        pages.mergeSetPageResults(list)
        setupProductArea(canvas)
      }

      ensureProductMockupStack(canvas)
      lockProductMockupLayers(canvas)

      layers.refresh(canvas, displayId ?? undefined)
      editor.history?.reset()
      editor.syncHistory()

      return true
    } finally {
      templateStore.loading = false
    }
  }

  return { load, parseTemplateDetail }
}
