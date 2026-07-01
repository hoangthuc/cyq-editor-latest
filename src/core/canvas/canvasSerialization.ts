/**
 * Serialize / Deserialize canvas tối thiểu (Phase 2).
 *
 * - serializeCanvas: xuất JSON kèm đầy đủ custom props (nhờ override toObject trong adapter).
 * - deserializeCanvas: nạp JSON (kể cả format template cũ) bằng API Promise của Fabric 7.
 *
 * Ở source cũ việc này nằm rải rác: `canvas.toJSON()` (Editor.vue) và
 * `loadObjects()` (function.js). Phase sau sẽ port đầy đủ loadObjects/background.
 */
import type { Canvas } from '@/core/fabric/fabricAdapter'
import { ensureDistortInstalled } from '@/core/fabric/extensions/distortLoader'
import type { PageCanvasMeta } from '@/core/canvas/canvasPageOps'

type CanvasWithBackground = Canvas & {
  background?: string
  backgroundColor?: string
  backgroundGradient?: unknown
}

/** Dạng JSON template cũ (chỉ khai báo field hay dùng, còn lại linh hoạt). */
export interface CanvasTemplateJSON {
  version?: string
  objects?: Array<Record<string, unknown>>
  background?: string
  backgroundImage?: unknown
  [key: string]: unknown
}

/** Gán crossOrigin cho image trong mảng objects (dùng trước enlivenObjects / loadFromJSON). */
export function ensureCrossOriginForObjects(objects: Array<Record<string, unknown>> | undefined): void {
  if (!objects?.length) return
  for (const obj of objects) {
    if (obj.type === 'image') obj.crossOrigin = 'anonymous'
    if (obj.type === 'group' && Array.isArray(obj.objects)) {
      ensureCrossOriginForObjects(obj.objects as Array<Record<string, unknown>>)
    }
  }
}

/** Gán crossOrigin cho image trong JSON trước loadFromJSON (loadObjects cũ). */
function ensureCrossOriginInJson(data: Record<string, unknown>): void {
  ensureCrossOriginForObjects(data.objects as Array<Record<string, unknown>> | undefined)
  const bg = data.backgroundImage as Record<string, unknown> | undefined
  if (bg && typeof bg === 'object') bg.crossOrigin = 'anonymous'
}

/** Xuất toàn bộ canvas ra plain object (đã gồm custom props). */
export function serializeCanvas(canvas: Canvas): CanvasTemplateJSON {
  return canvas.toObject() as CanvasTemplateJSON
}

/**
 * Snapshot template từ canvas khi save product — port buildTemplateDataFromCanvas (function.js cũ).
 * Bỏ product-area (chỉ UI), visibility theo page mặc định, gắn pages từ setPage.
 */
export function buildTemplateDataFromCanvas(
  canvas: Canvas,
  listCanvas: PageCanvasMeta[],
  pageId: string | null,
): CanvasTemplateJSON {
  const templateData = serializeCanvas(canvas) as CanvasTemplateJSON & {
    objects?: Array<Record<string, unknown>>
  }
  templateData.objects = (templateData.objects ?? []).filter(
    (o) => o.objectType !== 'product-area',
  )
  for (const obj of templateData.objects) {
    obj.visible = obj.pageId === pageId
  }
  templateData.pages = listCanvas

  const bgCanvas = canvas as CanvasWithBackground
  if (bgCanvas.background) templateData.background = bgCanvas.background
  if (bgCanvas.backgroundColor) templateData.backgroundColor = bgCanvas.backgroundColor
  if (bgCanvas.backgroundGradient) templateData.backgroundGradient = bgCanvas.backgroundGradient

  return templateData
}

/** Xuất ra chuỗi JSON (tiện cho export/debug). */
export function serializeCanvasToString(canvas: Canvas): string {
  return JSON.stringify(serializeCanvas(canvas))
}

/**
 * Nạp JSON vào canvas. Chấp nhận object hoặc chuỗi JSON.
 * Fabric 7 trả về Promise nên ta await rồi render lại.
 */
export async function deserializeCanvas(
  canvas: Canvas,
  json: CanvasTemplateJSON | string,
): Promise<void> {
  const raw = typeof json === 'string' ? JSON.parse(json) : json
  const data = raw as Record<string, unknown>
  ensureCrossOriginInJson(data)
  await canvas.loadFromJSON(data)
  // Template cũ có thể chứa text distort -> nạp lazy phần distort rồi render lại để bám path.
  if (canvas.getObjects().some((o) => (o as { distortEffect?: unknown }).distortEffect)) {
    await ensureDistortInstalled()
  }
  canvas.requestRenderAll()
}
