/**
 * Thao tác page trong editProduct — port setPage / moveToPage từ function.js + elementor.js cũ.
 */
import { ActiveSelection, type Canvas, type FabricObject } from '@/core/fabric/fabricAdapter'
import { exportCanvasPng } from '@/core/export/exportPng'
import { exportInFilePng, exportPrintFileSvg } from '@/core/export/exportPrint'
import { getProductAreaBounds } from '@/core/export/exportShared'
import type { ProductDetail } from '@/shared/types/product'
import {
  ensureProductMockupStack,
  hasProductLayersForPage,
  loadBackgroundProduct,
  syncProductLayersFromGroup,
} from './canvasProductOps'
import { setupProductArea, type TemplatePageRef } from './canvasTemplateOps'

export interface PageRef {
  _id: string
  display?: boolean
  position?: string | number
}

export interface PageCanvasMeta {
  _id: string
  position?: string | number
  display?: boolean
  /** Chỉ có khi page đó được chụp thumbnail trong lần gọi setPage này. */
  thumbnail?: string | null
  inFile: string | null
  printFile: string | null
  canvas: string
  isDefault?: boolean
}

export type ThumbnailScope = 'all' | 'active' | 'none'

export interface SetPageOptions {
  pages: TemplatePageRef[]
  /** Trang đang active sau khi setPage (mặc định: page có display=true). */
  activePageId?: string | null
  createExportFiles?: boolean
  /** 'all' = mọi page; 'active' = chỉ activePageId; 'none' = không chụp. */
  thumbnailScope?: ThumbnailScope
  /** Ưu tiên page.thumbnail từ API (data.pages); chỉ chụp khi thiếu. */
  preferExistingThumbnails?: boolean
}

type WithMeta = FabricObject & {
  objectType?: string | null
  pageId?: string | null
  visible?: boolean
  type?: string
}

export function moveObjectToPage(
  obj: FabricObject,
  pageId: string,
  pages: PageRef[],
): void {
  const canvas = obj.canvas
  if (!canvas) return
  const page = pages.find((p) => p._id === pageId)
  if (!page) return
  ;(obj as WithMeta).set('pageId', pageId)
  obj.set('visible', Boolean(page.display))
  canvas.discardActiveObject()
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

type ToDataURLOptions = {
  format?: 'png' | 'jpeg'
  quality?: number
  multiplier?: number
  enableRetinaScaling?: boolean
}

/**
 * Chụp thumbnail page — thử ActiveSelection (giống source cũ), fallback export design-only
 * nếu canvas bị taint (ảnh mockup thiếu CORS).
 */
async function capturePageThumbnail(
  canvas: Canvas,
  pageId: string,
  selectedObjects: FabricObject[],
): Promise<string | null> {
  if (!selectedObjects.length) {
    return null
  }
  try {
    const sel = new ActiveSelection(selectedObjects, { canvas })
    const url = sel.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 1,
      enableRetinaScaling: false,
    } satisfies ToDataURLOptions)
    canvas.discardActiveObject()
    return url
  } catch (err) {
    canvas.discardActiveObject()
    console.warn('[setPage] ActiveSelection.toDataURL thất bại (CORS/taint?):', err)
  }
  try {
    return await exportCanvasPng(canvas, {
      pageId,
      scale: 0.9,
      background: 'transparent',
    })
  } catch (err) {
    console.warn('[setPage] exportCanvasPng fallback thất bại:', err)
    return null
  }
}

/** Ẩn/hiện object theo pageId (Pages.vue cũ: selectPage bước đầu). */
export function applyPageVisibility(canvas: Canvas, pageId: string): void {
  for (const obj of canvas.getObjects() as WithMeta[]) {
    if (obj.pageId === undefined || obj.pageId === null) continue
    obj.set('visible', obj.pageId === pageId)
  }
}

/**
 * Duyệt từng page: chụp thumbnail, (tuỳ chọn) export inFile/printFile,
 * fallback loadBackgroundProduct nếu trang active thiếu layer product.
 * Port setPage() từ function.js cũ.
 */
function shouldCaptureThumbnail(
  scope: ThumbnailScope,
  pageId: string,
  activePageId: string,
): boolean {
  return scope === 'all' || (scope === 'active' && pageId === activePageId)
}

export function existingPageThumbnail(page: TemplatePageRef): string | null {
  const value = page.thumbnail
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export async function setPage(
  canvas: Canvas,
  product: ProductDetail,
  options: SetPageOptions,
): Promise<PageCanvasMeta[]> {
  const { pages, createExportFiles = false, thumbnailScope = 'all', preferExistingThumbnails = false } = options
  if (!pages.length) return []

  const activePage =
    pages.find((p) => p._id === options.activePageId) ??
    pages.find((p) => p.display) ??
    pages[0]
  const activePageId = activePage._id
  if (!activePageId) return []

  const list: PageCanvasMeta[] = []

  for (const page of pages) {
    const pageId = page._id
    if (!pageId) continue

    const pageObjs = canvas.getObjects() as WithMeta[]

    for (const obj of pageObjs) {
      obj.set('visible', false)
      if (obj.pageId === pageId) obj.set('visible', true)
    }

    const selectedObjects = pageObjs.filter((i) => i.pageId === pageId)
    const rect = pageObjs.find(
      (i) => i.pageId === pageId && i.objectType === 'product' && i.type === 'rect',
    )

    const captureThumbnail = shouldCaptureThumbnail(thumbnailScope, pageId, activePageId)
    const apiThumbnail = existingPageThumbnail(page)

    if (!rect) {
      list.push({
        position: page.position,
        display: page.display,
        ...(captureThumbnail
          ? { thumbnail: preferExistingThumbnails && apiThumbnail ? apiThumbnail : null }
          : {}),
        inFile: null,
        printFile: null,
        canvas: pageId,
        isDefault: page.isDefault,
        _id: pageId,
      })
      continue
    }

    setupProductArea(canvas)
    for (const obj of pageObjs) {
      if (obj.pageId === pageId && obj.objectType === 'product-area') {
        obj.set('visible', false)
      }
    }

    let thumbnail: string | null | undefined
    if (captureThumbnail) {
      thumbnail =
        preferExistingThumbnails && apiThumbnail
          ? apiThumbnail
          : await capturePageThumbnail(canvas, pageId, selectedObjects)
    }

    let inFile: string | null = null
    let printFile: string | null = null

    if (createExportFiles) {
      const option = product.listPosition?.find((i) => i._id === pageId)
      const areaBounds = getProductAreaBounds(canvas, pageId)
      if (option && areaBounds?.width && areaBounds?.height) {
        try {
          const scale =
            option.printHeight && option.printWidth
              ? Math.max(option.printHeight / areaBounds.height, option.printWidth / areaBounds.width)
              : 1
          const scaleInFile = Math.max(
            500 / rect.getScaledHeight(),
            500 / rect.getScaledWidth(),
          )
          inFile = await exportInFilePng(canvas, pageId, scaleInFile)
          printFile = await exportPrintFileSvg(canvas, pageId, scale)
        } catch (err) {
          console.warn('[setPage] export inFile/printFile thất bại:', err)
        }
      }
    }

    list.push({
      position: page.position,
      display: page.display,
      ...(thumbnail !== undefined ? { thumbnail } : {}),
      inFile,
      printFile,
      canvas: pageId,
      isDefault: page.isDefault,
      _id: pageId,
    })

    for (const obj of pageObjs) {
      if (obj.pageId === pageId && obj.objectType === 'product-area') {
        obj.set('visible', true)
      }
    }
  }

    applyPageVisibility(canvas, activePageId)

  if (hasProductLayersForPage(canvas, activePageId)) {
    syncProductLayersFromGroup(canvas, product, pages)
    ensureProductMockupStack(canvas)
  } else {
    await loadBackgroundProduct(canvas, product, activePageId)
    setupProductArea(canvas)
    ensureProductMockupStack(canvas)
  }

  canvas.discardActiveObject()
  canvas.requestRenderAll()
  return list
}
