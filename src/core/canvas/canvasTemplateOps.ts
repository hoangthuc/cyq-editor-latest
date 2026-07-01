/**
 * Thao tác sau khi nạp template — port từ runEditTemplate / setupArea /
 * setObjectsCenter / fitNonProductDesignToOverlay trong Editor.vue + function.js cũ.
 */
import {
  ActiveSelection,
  Rect,
  type Canvas,
  type FabricObject,
} from '@/core/fabric/fabricAdapter'
import type { GradientStop } from '@/core/api/services'
import { setBackgroundGradient } from './canvasObjects'

type WithMeta = FabricObject & {
  objectType?: string | null
  pageId?: string | null
  visible?: boolean
}

type CanvasWithGradient = Canvas & { backgroundGradient?: GradientStop[] }

export interface TemplatePageRef {
  _id?: string
  display?: boolean
  position?: string | number
  thumbnail?: string | null
  isDefault?: boolean
}

/** Có object design đã lưu (không phải layer product / khung product-area). */
export function templateHasDesignObjects(objects: Array<{ objectType?: string; selectable?: boolean }> = []): boolean {
  return objects.some(
    (o) =>
      o.objectType !== 'product' &&
      o.objectType !== 'product-area' &&
      o.selectable !== false,
  )
}

/** Bỏ active selection tạm (cleanScale cũ). */
export function cleanScale(canvas: Canvas): void {
  const objs = canvas.getObjects()
  if (!objs.length) return
  const sel = new ActiveSelection(objs, { canvas })
  canvas.setActiveObject(sel)
  canvas.discardActiveObject()
  canvas.requestRenderAll()
}

/** Khóa tương tác trên layer mockup product sau load. */
export function lockProductMockupLayers(canvas: Canvas): void {
  for (const obj of canvas.getObjects() as WithMeta[]) {
    if (obj.objectType === 'product' && obj.visible !== false) {
      obj.set({ evented: false })
    }
  }
}

/** Scale + căn design (non-product) vào trong overlay product. */
export function fitNonProductDesignToOverlay(canvas: Canvas): void {
  const objs = canvas.getObjects() as WithMeta[]
  const overlay = objs.find((i) => i.type === 'rect' && i.objectType === 'product' && i.visible !== false)
  const nonProduct = objs.filter(
    (i) =>
      i.visible !== false &&
      i.objectType !== 'product' &&
      i.objectType !== 'product-area',
  )
  if (!overlay || !nonProduct.length) return

  const sel = new ActiveSelection(nonProduct, { canvas })
  const rectCenter = overlay.getCenterPoint()
  const rw = overlay.getScaledWidth() || 1
  const rh = overlay.getScaledHeight() || 1
  const sw = sel.getScaledWidth() || 1
  const sh = sel.getScaledHeight() || 1
  const scale = Math.min(rw / sw, rh / sh)
  sel.set({
    scaleX: (sel.scaleX ?? 1) * scale,
    scaleY: (sel.scaleY ?? 1) * scale,
  })
  sel.set({
    top: rectCenter.y - sel.getScaledHeight() / 2,
    left: rectCenter.x - sel.getScaledWidth() / 2,
  })
  sel.setCoords()
  canvas.setActiveObject(sel)
  canvas.discardActiveObject()
  canvas.requestRenderAll()
}

/**
 * Vẽ / cập nhật khung product-area quanh overlay (setupArea cũ).
 */
export function setupProductArea(canvas: Canvas): void {
  const objs = canvas.getObjects() as WithMeta[]
  const overlayProduct = objs.find(
    (i) => i.type === 'rect' && i.objectType === 'product' && i.visible !== false,
  )
  if (!overlayProduct) return

  const pad = 2
  const br = overlayProduct.getBoundingRect()
  const existing = objs.find(
    (i) => i.objectType === 'product-area' && i.type === 'rect' && i.visible !== false,
  )

  if (existing) {
    existing.set({
      left: br.left - pad,
      top: br.top - pad,
      width: br.width + pad * 2,
      height: br.height + pad * 2,
      pageId: overlayProduct.pageId,
    })
    existing.setCoords()
    canvas.bringObjectToFront(existing)
    canvas.requestRenderAll()
    return
  }

  const rect = new Rect({
    width: br.width + pad * 2,
    height: br.height + pad * 2,
    top: br.top - pad,
    left: br.left - pad,
    originX: 'left',
    originY: 'top',
    fill: 'transparent',
    stroke: 'black',
    strokeWidth: 1,
    strokeDashArray: [5, 5],
    selectable: false,
    evented: false,
    objectType: 'product-area',
    pageId: overlayProduct.pageId,
  })
  canvas.add(rect)
  canvas.bringObjectToFront(rect)
  canvas.requestRenderAll()
}

/** Căn khối design vào giữa viewport (setObjectsCenter cũ). */
export function setObjectsCenter(canvas: Canvas, panX = 0, panY = 0): void {
  const targets = (canvas.getObjects() as WithMeta[]).filter(
    (i) =>
      i.visible !== false &&
      i.objectType !== 'product' &&
      i.objectType !== 'product-area',
  )
  if (!targets.length) return

  let minL = Infinity
  let minT = Infinity
  let maxR = -Infinity
  let maxB = -Infinity
  for (const obj of targets) {
    const br = obj.getBoundingRect()
    minL = Math.min(minL, br.left)
    minT = Math.min(minT, br.top)
    maxR = Math.max(maxR, br.left + br.width)
    maxB = Math.max(maxB, br.top + br.height)
  }
  const cx = (minL + maxR) / 2
  const cy = (minT + maxB) / 2

  const t = canvas.viewportTransform
  if (!t) return

  const w = canvas.getWidth()
  const h = canvas.getHeight()
  const vpt = [...t] as [number, number, number, number, number, number]
  vpt[4] = w / 2 - (t[0] * cx + t[2] * cy) + panX
  vpt[5] = h / 2 - (t[1] * cx + t[3] * cy) + panY
  canvas.setViewportTransform(vpt)
  canvas.requestRenderAll()
}

/** Áp background gradient sau loadFromJSON nếu template cũ lưu backgroundGradient riêng. */
export function applyTemplateBackgroundExtras(
  canvas: Canvas,
  data: Record<string, unknown>,
): void {
  const stops = data.backgroundGradient as GradientStop[] | undefined
  if (Array.isArray(stops) && stops.length) {
    setBackgroundGradient(canvas, stops)
    ;(canvas as CanvasWithGradient).backgroundGradient = stops
  }
}

/** Chuẩn hoá pageId cho objects thiếu pageId (runEditTemplate cũ khi có product). */
export function normalizeObjectPageIds(
  objects: Array<Record<string, unknown>>,
  pages: TemplatePageRef[],
): Array<Record<string, unknown>> {
  if (!pages.length) return objects
  const displayPage = pages.find((p) => p.display) ?? pages[0]
  const displayId = displayPage._id
  if (!displayId) return objects

  return objects.map((obj) => {
    const pageId = obj.pageId as string | undefined
    const check = pages.find((p) => p._id === pageId)
    if (!pageId || !check) return { ...obj, pageId: displayId }
    return obj
  })
}
