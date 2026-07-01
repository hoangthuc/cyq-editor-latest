/**
 * Export print-file cho product — port runExportInFilePNG + runExportPrintFileSVG
 * (function.js cũ) sang Fabric 7.
 *
 * - inFile (PNG): clone object thiết kế vào StaticCanvas đúng vùng product-area.
 * - printFile (PNG): render từng object SVG (buildFrameSvg) rồi rasterize qua resvg.
 */
import type { Canvas } from '@/core/fabric/fabricAdapter'
import { exportPrintFilePng } from './exportFramePng'
import {
  cloneObjectsToStaticCanvas,
  getDesignObjects,
  getProductAreaBounds,
} from './exportShared'

/** PNG vùng thiết kế đúng khung product-area của 1 trang (runExportInFilePNG cũ). */
export async function exportInFilePng(
  canvas: Canvas,
  pageId: string,
  scale = 1,
): Promise<string | null> {
  const bounds = getProductAreaBounds(canvas, pageId)
  if (!bounds?.width || !bounds?.height) return null
  const objects = getDesignObjects(canvas, pageId)
  if (!objects.length) return null

  const staticCanvas = await cloneObjectsToStaticCanvas(objects, bounds)
  try {
    return staticCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: scale,
      enableRetinaScaling: false,
    })
  } finally {
    staticCanvas.dispose()
  }
}

/** PNG print-file — port runExportPrintFileSVG (render từng object SVG → resvg → PNG). */
export async function exportPrintFileSvg(
  canvas: Canvas,
  pageId: string,
  scale = 1,
): Promise<string | null> {
  return exportPrintFilePng(canvas, pageId, scale)
}
