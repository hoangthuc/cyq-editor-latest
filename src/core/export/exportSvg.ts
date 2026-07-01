/**
 * Export SVG — port `buildFrameSvg` + `inlineSvgImages` (function.js cũ) sang Fabric 7.
 *
 * Tạo SVG cắt theo bounding box vùng thiết kế (viewBox), nhúng ảnh dạng dataURL để file
 * SVG độc lập. Không phá text/image: mỗi object tự sinh SVG qua toSVG().
 *
 * Ghi chú: nhúng FONT vào SVG (resvg fontBuffers ở bản cũ) thuộc bước rasterensa nâng cao,
 * tạm thời dựa vào font-family (xem exportPrint cho hướng print-file).
 */
import type { Canvas, FabricImage, FabricObject } from '@/core/fabric/fabricAdapter'
import {
  downloadText,
  flattenExportObjects,
  getDesignObjects,
  getProductAreaBounds,
  unionBounds,
  type ExportBounds,
} from './exportShared'

export interface SvgExportOptions {
  pageId?: string | null
  /** Dùng vùng product-area làm khung (true) hay bounding box object (false). */
  useProductArea?: boolean
  /** Kích thước file (px). Mặc định bằng kích thước khung. */
  scale?: number
}

function buildFrameSvg(
  objects: FabricObject[],
  targetWidth: number,
  targetHeight: number,
  b: ExportBounds,
): string {
  const objectSvgs = objects.map((o) => o.toSVG()).join('\n')
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="no"?>',
    '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" width="${targetWidth}" height="${targetHeight}" viewBox="${b.left} ${b.top} ${b.width} ${b.height}" xml:space="preserve" overflow="hidden">`,
    '<desc>Created with Fabric.js</desc>',
    objectSvgs,
    '</svg>',
  ].join('\n')
}

/** Nhúng ảnh external thành dataURL trong SVG (inlineSvgImages cũ). */
function inlineSvgImages(svgString: string, objects: FabricObject[]): string {
  let result = svgString
  for (const obj of objects) {
    if (obj.type !== 'image') continue
    const img = obj as FabricImage & { _element?: { toDataURL?: () => string } }
    const externalSrc = img.getSrc(false)
    let dataSrc = img.getSrc(true)
    if (!dataSrc?.startsWith('data:') && img._element?.toDataURL) {
      try {
        dataSrc = img._element.toDataURL()
      } catch {
        /* ignore */
      }
    }
    if (!dataSrc?.startsWith('data:') || !externalSrc || externalSrc.startsWith('data:')) continue
    result = result.split(`xlink:href="${externalSrc}"`).join(`xlink:href="${dataSrc}"`)
    result = result.split(`href="${externalSrc}"`).join(`href="${dataSrc}"`)
  }
  return result
}

/** Trả về chuỗi SVG của vùng thiết kế (null nếu rỗng). */
export function exportCanvasSvgString(canvas: Canvas, options: SvgExportOptions = {}): string | null {
  const { pageId = null, useProductArea = false, scale = 1 } = options
  const objects = getDesignObjects(canvas, pageId)
  if (!objects.length) return null

  const bounds =
    useProductArea && pageId ? getProductAreaBounds(canvas, pageId) : unionBounds(objects)
  if (!bounds?.width || !bounds?.height) return null

  const targetWidth = Math.max(1, Math.round(bounds.width * scale))
  const targetHeight = Math.max(1, Math.round(bounds.height * scale))
  const svg = buildFrameSvg(objects, targetWidth, targetHeight, bounds)
  return inlineSvgImages(svg, flattenExportObjects(objects))
}

/** Export + tải file SVG. */
export function downloadCanvasSvg(
  canvas: Canvas,
  filename = 'Image.svg',
  options: SvgExportOptions = {},
): boolean {
  const svg = exportCanvasSvgString(canvas, options)
  if (!svg) return false
  downloadText(svg, filename)
  return true
}
