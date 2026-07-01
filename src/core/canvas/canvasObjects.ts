/**
 * Helper thêm object vào canvas + set background — gom từ logic rải rác trong
 * source cũ (Picture.vue setPicture, Background.vue, CreateQR.vue, function.js
 * loadImage/loadSVG/setCenterObject) và port sang API Fabric 7.
 */
import {
  FabricImage,
  Gradient,
  IText,
  Pattern,
  Point,
  loadSVGFromString,
  loadSVGFromURL,
  util,
} from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import type { GradientStop } from '@/core/api/services'
import { ensureCrossOriginForObjects } from '@/core/canvas/canvasSerialization'
import { ensureDistortInstalled } from '@/core/fabric/extensions/distortLoader'
import type { CanvasTemplateJSON } from '@/core/canvas/canvasSerialization'

type WithProductMeta = FabricObject & {
  objectType?: string | null
  selectable?: boolean
  visible?: boolean
  pageId?: string | null
}
type CanvasWithBackgroundMeta = Canvas & { backgroundGradient?: GradientStop[] }

function setPlaceholderVisible(canvas: Canvas, visible: boolean): void {
  const object = canvas.getObjects().find((item) => item.type === 'image' && item.selectable === false)
  if (object) object.set('visible', visible)
}

function clearBackgroundGradient(canvas: Canvas): void {
  delete (canvas as CanvasWithBackgroundMeta).backgroundGradient
}

function loadPatternImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Unable to load background pattern: ${url}`))
    img.src = url
  })
}

/** Rect overlay product (vùng thiết kế) nếu có — để căn giữa object theo nó. */
export function findProductRect(canvas: Canvas, pageId?: string | null): FabricObject | null {
  const found = (canvas.getObjects() as WithProductMeta[]).find(
    (o) =>
      o.type === 'rect' &&
      o.objectType === 'product' &&
      o.visible !== false &&
      o.selectable === false &&
      (pageId == null || o.pageId == pageId),
  )
  return found ?? null
}

/** Điểm đặt object mới: giữa product rect nếu có, không thì giữa viewport. */
export function getNewObjectCenter(canvas: Canvas, pageId?: string | null): Point {
  const rect = findProductRect(canvas, pageId)
  return rect ? rect.getCenterPoint() : canvas.getVpCenter()
}

/** Scale object vừa khung (product rect hoặc canvas) rồi căn giữa. */
function fitAndCenter(
  canvas: Canvas,
  obj: FabricObject,
  pageId?: string | null,
  factor = 0.9,
): void {
  const rect = findProductRect(canvas, pageId)
  const fw = rect ? rect.getScaledWidth() || 1 : canvas.getWidth()
  const fh = rect ? rect.getScaledHeight() || 1 : canvas.getHeight()
  const ow = obj.width || 1
  const oh = obj.height || 1
  const scale = Math.min(fw / ow, fh / oh) * factor
  obj.set({ scaleX: scale, scaleY: scale })
  if (rect) {
    const center = rect.getCenterPoint()
    obj.setPositionByOrigin(new Point(center.x, center.y), 'center', 'center')
    obj.setCoords()
  } else {
    canvas.viewportCenterObject(obj)
  }
}

/** Thêm ảnh raster từ URL (Picture/Photo/QR cũ dùng loadImage + scale + center). */
export async function addImageFromUrl(
  canvas: Canvas,
  url: string,
  pageId?: string | null,
): Promise<FabricImage> {
  const img = await FabricImage.fromURL(url, { crossOrigin: 'anonymous' })
  fitAndCenter(canvas, img, pageId)
  canvas.add(img)
  canvas.setActiveObject(img)
  canvas.requestRenderAll()
  return img
}

/** Thêm media theo phần mở rộng URL: .svg -> group SVG, còn lại -> ảnh raster. */
export async function addMediaFromUrl(
  canvas: Canvas,
  url: string,
  pageId?: string | null,
): Promise<FabricObject | null> {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase()
  if (ext === 'svg') return addSvgFromUrl(canvas, url, pageId)
  return addImageFromUrl(canvas, url, pageId)
}

function groupSvgElements(objects: FabricObject[], options: Record<string, unknown>): FabricObject {
  return util.groupSVGElements(objects, options)
}

async function addImportedObjects(
  canvas: Canvas,
  objects: FabricObject[],
  pageId?: string | null,
): Promise<FabricObject[]> {
  if (!objects.length) return []

  if (objects.some((o) => (o as { distortEffect?: unknown }).distortEffect)) {
    await ensureDistortInstalled()
  }

  for (const obj of objects) {
    if (pageId != null) (obj as WithProductMeta).pageId = pageId
    fitAndCenter(canvas, obj, pageId)
    canvas.add(obj)
  }

  canvas.setActiveObject(objects[objects.length - 1])
  canvas.requestRenderAll()
  return objects
}

/** Thêm SVG (group) từ URL — port loadSVG + groupSVGElements sang Fabric 7. */
export async function addSvgFromUrl(
  canvas: Canvas,
  url: string,
  pageId?: string | null,
): Promise<FabricObject | null> {
  const { objects, options } = await loadSVGFromURL(url)
  const valid = objects.filter((o): o is FabricObject => Boolean(o))
  if (!valid.length) return null
  const group = groupSvgElements(valid, options)
  const added = await addImportedObjects(canvas, [group], pageId)
  return added[0] ?? null
}

/** Thêm SVG (group) từ chuỗi — dùng khi import file .svg local. */
export async function addSvgFromString(
  canvas: Canvas,
  svg: string,
  pageId?: string | null,
): Promise<FabricObject | null> {
  const { objects, options } = await loadSVGFromString(svg)
  const valid = objects.filter((o): o is FabricObject => Boolean(o))
  if (!valid.length) return null
  const group = groupSvgElements(valid, options)
  const added = await addImportedObjects(canvas, [group], pageId)
  return added[0] ?? null
}

/** Import layer từ JSON — chỉ thêm objects[], không ghi đè canvas. */
export async function addObjectsFromJson(
  canvas: Canvas,
  json: CanvasTemplateJSON | string,
  pageId?: string | null,
): Promise<FabricObject[]> {
  const raw = typeof json === 'string' ? JSON.parse(json) : json
  let objectDefs: Array<Record<string, unknown>>

  if (Array.isArray(raw)) {
    objectDefs = raw as Array<Record<string, unknown>>
  } else if (Array.isArray((raw as CanvasTemplateJSON).objects)) {
    objectDefs = (raw as CanvasTemplateJSON).objects as Array<Record<string, unknown>>
  } else if (typeof raw === 'object' && raw !== null && 'type' in raw) {
    objectDefs = [raw as Record<string, unknown>]
  } else {
    return []
  }

  ensureCrossOriginForObjects(objectDefs)
  const revived = await util.enlivenObjects<FabricObject>(objectDefs)
  return addImportedObjects(canvas, revived, pageId)
}

/** Import file .json hoặc .svg — chỉ thêm layer, không thay canvas. */
export async function importLayersFromFile(
  canvas: Canvas,
  file: File,
  pageId?: string | null,
): Promise<FabricObject[]> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  const text = await file.text()

  if (ext === 'svg' || file.type === 'image/svg+xml') {
    const obj = await addSvgFromString(canvas, text, pageId)
    return obj ? [obj] : []
  }

  if (ext === 'json' || file.type === 'application/json') {
    return addObjectsFromJson(canvas, text, pageId)
  }

  throw new Error(`Unsupported import file type: ${file.name}`)
}

/** Thêm hộp văn bản editable (Text.vue cũ: addTextBox). */
export function addTextBox(
  canvas: Canvas,
  text = 'Your text here',
  pageId?: string | null,
): IText {
  const center = getNewObjectCenter(canvas, pageId)
  const itext = new IText(text, {
    left: center.x,
    top: center.y,
    originX: 'center',
    originY: 'center',
    fontSize: 40,
    fill: '#222222',
    fontFamily: 'Arial',
  })
  canvas.add(itext)
  canvas.setActiveObject(itext)
  canvas.requestRenderAll()
  return itext
}

/** Đặt background trong suốt (Background.vue setTransparent). */
export function setBackgroundTransparent(canvas: Canvas): void {
  clearBackgroundGradient(canvas)
  canvas.backgroundImage = undefined
  canvas.backgroundColor = 'transparent'
  setPlaceholderVisible(canvas, true)
  canvas.requestRenderAll()
}

/** Đặt background màu (Background.vue setColor) — Fabric 7 gán trực tiếp property. */
export function setBackgroundColor(canvas: Canvas, color: string): void {
  clearBackgroundGradient(canvas)
  canvas.backgroundImage = undefined
  canvas.backgroundColor = color
  setPlaceholderVisible(canvas, false)
  canvas.requestRenderAll()
}

/** Đặt background gradient tuyến tính (Background.vue setGradient). */
export function setBackgroundGradient(canvas: Canvas, stops: GradientStop[]): void {
  const colorStops = stops.filter((stop) => stop.color && Number.isFinite(stop.offset))
  if (!colorStops.length) return

  const gradient = new Gradient({
    type: 'linear',
    coords: {
      x1: 0,
      y1: 0,
      x2: canvas.getWidth(),
      y2: canvas.getHeight(),
    },
    colorStops,
  })

  canvas.backgroundImage = undefined
  canvas.backgroundColor = gradient
  ;(canvas as CanvasWithBackgroundMeta).backgroundGradient = colorStops
  setPlaceholderVisible(canvas, false)
  canvas.requestRenderAll()
}

/** Đặt background pattern repeat (Background.vue setPattern). */
export async function setBackgroundPatternFromUrl(canvas: Canvas, url: string): Promise<void> {
  const source = await loadPatternImage(url)
  clearBackgroundGradient(canvas)
  canvas.backgroundImage = undefined
  canvas.backgroundColor = new Pattern({
    source,
    repeat: 'repeat',
    crossOrigin: 'anonymous',
  })
  setPlaceholderVisible(canvas, false)
  canvas.requestRenderAll()
}

/** Đặt background bằng ảnh phủ kín canvas (Background.vue setOther). */
export async function setBackgroundImageFromUrl(canvas: Canvas, url: string): Promise<void> {
  const img = await FabricImage.fromURL(url, { crossOrigin: 'anonymous' })
  const scale = Math.max(canvas.getWidth() / (img.width || 1), canvas.getHeight() / (img.height || 1))
  const center = canvas.getCenterPoint()
  img.set({
    top: center.y,
    left: center.x,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
  })
  clearBackgroundGradient(canvas)
  canvas.backgroundColor = ''
  canvas.backgroundImage = img
  setPlaceholderVisible(canvas, false)
  canvas.requestRenderAll()
}

export { Point }
