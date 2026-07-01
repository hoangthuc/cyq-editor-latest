/**
 * Chuyển page + refresh mockup/thumbnail — port selectPage + setPage (Pages.vue cũ).
 */
import { applyPageVisibility, setPage } from '@/core/canvas/canvasPageOps'
import { ensureProductMockupForPage, ensureProductMockupStack } from '@/core/canvas/canvasProductOps'
import { lockProductMockupLayers, setupProductArea, type TemplatePageRef } from '@/core/canvas/canvasTemplateOps'
import { useEditorStore } from '@/shared/stores/editor'
import { useLayersStore } from '@/shared/stores/layers'
import { usePagesStore } from '@/shared/stores/pages'
import { useProductStore } from '@/shared/stores/product'
import { useSessionStore } from '@/shared/stores/session'

export function usePageActions() {
  const pages = usePagesStore()
  const product = useProductStore()
  const editor = useEditorStore()
  const layers = useLayersStore()
  const session = useSessionStore()

  function pageRefsFromStore(): TemplatePageRef[] {
    return pages.pages.map((p) => ({
      _id: p._id,
      position: p.position,
      display: p.display,
      thumbnail: p.thumbnail,
      isDefault: p.isDefault,
    }))
  }

  async function switchPage(
    pageId: string,
    options: { createExportFiles?: boolean; refreshThumbnails?: boolean } = {},
  ): Promise<void> {
    const canvas = editor.canvas
    const detail = product.detail
    if (!canvas || !detail) return

    const { createExportFiles = false, refreshThumbnails = false } = options

    pages.selectPage(pageId)
    session.setPageId(pageId)
    product.syncPageDisplay(pageId)
    applyPageVisibility(canvas, pageId)

    const pageRefs = pageRefsFromStore()
    await ensureProductMockupForPage(canvas, detail, pageId, pageRefs)

    setupProductArea(canvas)
    ensureProductMockupStack(canvas)
    lockProductMockupLayers(canvas)

    if (pages.pages.length) {
      const list = await setPage(canvas, detail, {
        pages: pageRefsFromStore(),
        activePageId: pageId,
        createExportFiles,
        thumbnailScope: refreshThumbnails ? 'all' : 'active',
      })
      pages.mergeSetPageResults(list)
      setupProductArea(canvas)
      ensureProductMockupStack(canvas)
      lockProductMockupLayers(canvas)
    }

    layers.refresh(canvas, pageId)
    canvas.discardActiveObject()
    canvas.requestRenderAll()
  }

  /** Chụp thumbnail cho tất cả page (save/preview) — port setPage khi createExportFiles. */
  async function refreshAllPages(createExportFiles = false): Promise<void> {
    const canvas = editor.canvas
    const detail = product.detail
    const pageId = pages.currentId
    if (!canvas || !detail || !pageId || !pages.pages.length) return

    const list = await setPage(canvas, detail, {
      pages: pageRefsFromStore(),
      activePageId: pageId,
      createExportFiles,
      thumbnailScope: 'all',
    })
    pages.mergeSetPageResults(list)
    setupProductArea(canvas)
    ensureProductMockupStack(canvas)
    lockProductMockupLayers(canvas)
    layers.refresh(canvas, pageId)
  }

  return { switchPage, refreshAllPages }
}
