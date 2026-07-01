/**
 * Tiện ích export dùng chung — gom các helper từ function.js cũ:
 * flattenExportObjects / getProductAreaBounds / runExportLikeExportMedia / clone-to-StaticCanvas.
 *
 * Nguyên tắc (giống source cũ): render từ bản CLONE trên StaticCanvas tạm để KHÔNG làm
 * hỏng toạ độ/parent của object trên canvas thật (Fabric 7 reparent khi đưa vào
 * ActiveSelection/Group). Custom props được giữ qua CUSTOM_FABRIC_PROPS khi clone.
 */
import { StaticCanvas } from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import { CUSTOM_FABRIC_PROPS } from '@/core/fabric/fabricTypes'

export interface ExportBounds {
  left: number
  top: number
  width: number
  height: number
}

type WithType = FabricObject & { objectType?: string | null; pageId?: string | null }

/** Object là "scaffolding" của product mockup (không xuất ra file). */
function isProductScaffold(o: WithType): boolean {
  return o.objectType === 'product' || o.objectType === 'product-area'
}

/**
 * Lấy danh sách object thiết kế để export (runExportLikeExportMedia cũ):
 * chỉ object visible, bỏ overlay product/product-area, lọc theo pageId nếu có.
 */
export function getDesignObjects(canvas: Canvas, pageId?: string | null): FabricObject[] {
  return (canvas.getObjects() as WithType[]).filter((o) => {
    if (o.visible === false) return false
    if (isProductScaffold(o)) return false
    if (pageId != null && o.pageId != null && o.pageId !== pageId) return false
    return true
  })
}

/** Duỗi group thành object lá (flattenExportObjects cũ) — phục vụ inline ảnh/font SVG. */
export function flattenExportObjects(objects: FabricObject[]): FabricObject[] {
  const list: FabricObject[] = []
  const walk = (items: FabricObject[]): void => {
    for (const item of items) {
      const grp = item as FabricObject & { _objects?: FabricObject[] }
      if (item.type === 'group' && grp._objects?.length) walk(grp._objects)
      else list.push(item)
    }
  }
  walk(objects)
  return list
}

/** Hợp nhất bounding box (canvas-space) của nhiều object. */
export function unionBounds(objects: FabricObject[]): ExportBounds | null {
  if (!objects.length) return null
  let minL = Infinity
  let minT = Infinity
  let maxR = -Infinity
  let maxB = -Infinity
  for (const o of objects) {
    const r = o.getBoundingRect()
    minL = Math.min(minL, r.left)
    minT = Math.min(minT, r.top)
    maxR = Math.max(maxR, r.left + r.width)
    maxB = Math.max(maxB, r.top + r.height)
  }
  if (!isFinite(minL)) return null
  return { left: minL, top: minT, width: maxR - minL, height: maxB - minT }
}

/** Vùng product-area (getProductAreaBounds cũ) cho trang in. */
export function getProductAreaBounds(canvas: Canvas, pageId: string): ExportBounds | null {
  const objs = canvas.getObjects() as WithType[]
  const pad = 2
  const area = objs.find(
    (i) => i.pageId == pageId && i.objectType === 'product-area' && i.type === 'rect',
  )
  if (area) return area.getBoundingRect()
  const overlay = objs.find(
    (i) => i.pageId == pageId && i.type === 'rect' && i.objectType === 'product',
  )
  if (!overlay) return null
  const br = overlay.getBoundingRect()
  return { left: br.left - pad, top: br.top - pad, width: br.width + pad * 2, height: br.height + pad * 2 }
}

/** Khung product rect — port getExportFrameBounds (function.js cũ) cho print-file. */
export function getExportFrameBounds(canvas: Canvas, pageId: string): ExportBounds | null {
  const objs = canvas.getObjects() as (WithType & { selectable?: boolean })[]
  const frameRect = objs.find(
    (i) =>
      i.pageId == pageId &&
      i.type === 'rect' &&
      i.objectType === 'product' &&
      i.visible !== false &&
      i.selectable === false,
  )
  if (!frameRect) return null
  return frameRect.getBoundingRect()
}

/**
 * Clone các object (giữ custom props) vào một StaticCanvas tạm có gốc (0,0) trùng
 * `bounds`, trả về StaticCanvas. Người gọi tự dispose sau khi toDataURL.
 */
export async function cloneObjectsToStaticCanvas(
  objects: FabricObject[],
  bounds: ExportBounds,
  background: string = 'transparent',
): Promise<StaticCanvas> {
  const staticCanvas = new StaticCanvas(undefined, {
    width: Math.max(1, Math.ceil(bounds.width)),
    height: Math.max(1, Math.ceil(bounds.height)),
    enableRetinaScaling: false,
    backgroundColor: background,
  })
  const cloned = await Promise.all(objects.map((o) => o.clone([...CUSTOM_FABRIC_PROPS])))
  for (const obj of cloned) {
    obj.set({ left: (obj.left ?? 0) - bounds.left, top: (obj.top ?? 0) - bounds.top })
    obj.setCoords()
    staticCanvas.add(obj)
  }
  staticCanvas.renderAll()
  return staticCanvas
}

/** Tải dataURL về máy (exportImage cũ). */
export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.target = '_blank'
  a.click()
}

/** Tải nội dung text (SVG) về máy. */
export function downloadText(text: string, filename: string, mime = 'image/svg+xml'): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
