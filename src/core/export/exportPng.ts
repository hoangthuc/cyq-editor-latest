/**
 * Export PNG — port `exportMedia`/`exportImage` (Header.vue cũ) sang Fabric 7.
 *
 * Khác bản cũ (dùng ActiveSelection.toDataURL): ở Fabric 7 việc tạo ActiveSelection
 * reparent object và làm hỏng canvas. Thay vào đó clone object thiết kế ra StaticCanvas
 * tạm (cắt đúng bounding box vùng thiết kế) rồi toDataURL — an toàn, không đụng canvas thật.
 */
import type { Canvas } from '@/core/fabric/fabricAdapter'
import {
  cloneObjectsToStaticCanvas,
  downloadDataUrl,
  getDesignObjects,
  unionBounds,
} from './exportShared'

export interface PngExportOptions {
  /** Hệ số phóng to (multiplier). Mặc định 2 như exportMedia cũ. */
  scale?: number
  format?: 'png' | 'jpeg'
  /** Màu nền; mặc định trong suốt (giống export selection cũ). */
  background?: string
  /** Chỉ export object thuộc trang này (editProduct). */
  pageId?: string | null
}

/** Trả về dataURL PNG của vùng thiết kế (null nếu canvas rỗng). */
export async function exportCanvasPng(
  canvas: Canvas,
  options: PngExportOptions = {},
): Promise<string | null> {
  const { scale = 2, format = 'png', background = 'transparent', pageId = null } = options
  const objects = getDesignObjects(canvas, pageId)
  const bounds = unionBounds(objects)
  if (!bounds) return null

  const staticCanvas = await cloneObjectsToStaticCanvas(objects, bounds, background)
  try {
    return staticCanvas.toDataURL({
      format,
      quality: 1,
      multiplier: scale,
      enableRetinaScaling: false,
    })
  } finally {
    staticCanvas.dispose()
  }
}

/** Export + tải file PNG (exportImage cũ). */
export async function downloadCanvasPng(
  canvas: Canvas,
  filename = 'Image.png',
  options: PngExportOptions = {},
): Promise<boolean> {
  const data = await exportCanvasPng(canvas, options)
  if (!data) return false
  downloadDataUrl(data, filename)
  return true
}
