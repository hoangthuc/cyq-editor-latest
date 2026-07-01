/**
 * Print-file PNG — port buildFrameSvg + runExportPrintFileSVG (function.js cũ).
 * Mỗi object render thành SVG fragment (hoặc raster fallback), gộp SVG, rasterize PNG qua resvg.
 */
import { StaticCanvas, type Canvas, type FabricImage, type FabricObject } from '@/core/fabric/fabricAdapter'
import { CUSTOM_FABRIC_PROPS, type TextEffectType } from '@/core/fabric/fabricTypes'
import { useSessionStore } from '@/shared/stores/session'
import { collectFontFamilies, ensureTemplateFonts } from './exportFonts'
import { resvgSvgToPngDataUrl, svgToPngDataUrl } from './exportResvg'
import {
  flattenExportObjects,
  getDesignObjects,
  getExportFrameBounds,
  type ExportBounds,
} from './exportShared'
import { exportDistortTextToSvgFragment, exportPathTextToSvgFragment } from './textExportSvg'
import { getTextEffectVisualBounds } from './textEffectBounds'

type ExportObject = FabricObject & {
  textEffect?: TextEffectType
  textDepth?: number
  textAngle?: number
  fillStyle?: string | null
  distortEffect?: unknown
  path?: { path?: unknown[] }
  objectCaching?: boolean
  dirty?: boolean
  _distortCache?: unknown
  _shapeRasterizeCtx?: unknown
  _shadowMaskCtx?: unknown
  _shadowCtx?: unknown
}

type ExportStrategy = 'raster' | 'fabric-svg' | 'distort-text-svg' | 'path-text-svg'

function isExportTextObject(obj: ExportObject): boolean {
  const type = obj.type ?? ''
  return type === 'text' || type === 'i-text' || type === 'textbox' || type.includes('text')
}

function needsRasterFallbackForExport(obj: ExportObject): boolean {
  if (['lineShadow', '3d', '3dstroke'].includes(obj.textEffect ?? '')) return true
  if (obj.fillStyle) return true
  return false
}

function analyzeExportObject(obj: ExportObject): ExportStrategy {
  if (needsRasterFallbackForExport(obj)) return 'raster'
  if (!isExportTextObject(obj)) return 'fabric-svg'
  if (obj.distortEffect && obj.path?.path) return 'distort-text-svg'
  if (obj.path?.path) return 'path-text-svg'
  return 'fabric-svg'
}

function resolveRasterExportScale(printScale: number): number {
  return Math.min(25, Math.max(1, Math.round(printScale)))
}

function prepareObjectForRasterExport(obj: ExportObject): boolean {
  const savedObjectCaching = obj.objectCaching ?? true
  obj.objectCaching = false
  obj.dirty = true
  if (obj.distortEffect && obj._distortCache) delete obj._distortCache
  return savedObjectCaching
}

function restoreObjectAfterRasterExport(obj: ExportObject, objectCaching: boolean): void {
  obj.objectCaching = objectCaching
  obj.dirty = true
}

function clearTextEffectRasterCaches(obj: ExportObject): void {
  delete obj._shapeRasterizeCtx
  delete obj._shadowMaskCtx
  delete obj._shadowCtx
}

async function cloneFabricObjectForExport(obj: FabricObject): Promise<FabricObject> {
  return obj.clone([...CUSTOM_FABRIC_PROPS])
}

function objectToRasterImageFragment(
  obj: ExportObject,
  frameLeft: number,
  frameTop: number,
  rasterScale: number,
): string {
  const bounds = obj.getBoundingRect()
  const relLeft = bounds.left - frameLeft
  const relTop = bounds.top - frameTop
  const imageW = Math.ceil(bounds.width)
  const imageH = Math.ceil(bounds.height)
  const savedObjectCaching = prepareObjectForRasterExport(obj)
  let dataUrl: string
  try {
    dataUrl = obj.toDataURL({ format: 'png', multiplier: rasterScale, enableRetinaScaling: false })
  } finally {
    restoreObjectAfterRasterExport(obj, savedObjectCaching)
  }
  return (
    `<image xlink:href="${dataUrl}" x="${relLeft}" y="${relTop}" ` +
    `width="${imageW}" height="${imageH}" preserveAspectRatio="none"/>`
  )
}

/** Raster text có effect qua StaticCanvas đúng visual bounds — tránh crop do toDataURL/getBoundingRect. */
async function exportTextEffectToImageFragment(
  obj: ExportObject,
  frameLeft: number,
  frameTop: number,
  rasterScale: number,
): Promise<string> {
  const visualBounds = getTextEffectVisualBounds(obj)
  const relLeft = visualBounds.left - frameLeft
  const relTop = visualBounds.top - frameTop
  const imageW = Math.max(1, Math.ceil(visualBounds.width))
  const imageH = Math.max(1, Math.ceil(visualBounds.height))

  const staticCanvas = new StaticCanvas(undefined, {
    width: imageW,
    height: imageH,
    enableRetinaScaling: false,
    backgroundColor: 'transparent',
  })

  try {
    const clone = (await cloneFabricObjectForExport(obj)) as ExportObject
    clearTextEffectRasterCaches(clone)
    clone.objectCaching = false
    clone.dirty = true
    clone.set({
      left: (obj.left ?? 0) - visualBounds.left,
      top: (obj.top ?? 0) - visualBounds.top,
    })
    clone.setCoords()
    staticCanvas.add(clone)
    const exportCtx = staticCanvas.getContext()
    if (exportCtx) {
      exportCtx.imageSmoothingEnabled = true
      exportCtx.imageSmoothingQuality = 'high'
    }
    staticCanvas.renderAll()
    const dataUrl = staticCanvas.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: rasterScale,
      enableRetinaScaling: false,
    })
    return (
      `<image xlink:href="${dataUrl}" x="${relLeft}" y="${relTop}" ` +
      `width="${imageW}" height="${imageH}" preserveAspectRatio="none"/>`
    )
  } finally {
    staticCanvas.dispose()
  }
}

async function exportObjectsToPngDataUrl(
  objects: FabricObject[],
  frameBounds: ExportBounds,
  scale = 1,
): Promise<string | null> {
  if (!objects.length) return null
  const frameLeft = frameBounds.left
  const frameTop = frameBounds.top
  const width = Math.max(1, Math.ceil(frameBounds.width))
  const height = Math.max(1, Math.ceil(frameBounds.height))
  const staticCanvas = new StaticCanvas(undefined, {
    width,
    height,
    enableRetinaScaling: false,
    backgroundColor: 'transparent',
  })
  try {
    const clonedObjects = await Promise.all(objects.map((obj) => cloneFabricObjectForExport(obj)))
    for (const obj of clonedObjects as ExportObject[]) {
      clearTextEffectRasterCaches(obj)
      obj.objectCaching = false
      obj.dirty = true
      obj.set({
        left: (obj.left ?? 0) - frameLeft,
        top: (obj.top ?? 0) - frameTop,
      })
      obj.setCoords()
      staticCanvas.add(obj)
    }
    const exportCtx = staticCanvas.getContext()
    if (exportCtx) {
      exportCtx.imageSmoothingEnabled = true
      exportCtx.imageSmoothingQuality = 'high'
    }
    staticCanvas.renderAll()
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

async function objectToFabricSvgFragment(
  obj: FabricObject,
  frameLeft: number,
  frameTop: number,
): Promise<string> {
  const clone = await cloneFabricObjectForExport(obj)
  clone.set({
    left: (obj.left ?? 0) - frameLeft,
    top: (obj.top ?? 0) - frameTop,
  })
  clone.setCoords()
  return clone.toSVG()
}

async function objectToExportFragment(
  obj: ExportObject,
  frameLeft: number,
  frameTop: number,
  rasterScale: number,
): Promise<string> {
  const strategy = analyzeExportObject(obj)
  switch (strategy) {
    case 'raster':
      if (isExportTextObject(obj) && needsRasterFallbackForExport(obj)) {
        return exportTextEffectToImageFragment(obj, frameLeft, frameTop, rasterScale)
      }
      return objectToRasterImageFragment(obj, frameLeft, frameTop, rasterScale)
    case 'distort-text-svg': {
      const distortMarkup = await exportDistortTextToSvgFragment(obj, frameLeft, frameTop)
      if (distortMarkup?.trim()) return distortMarkup
      return objectToRasterImageFragment(obj, frameLeft, frameTop, rasterScale)
    }
    case 'path-text-svg': {
      const pathMarkup = await exportPathTextToSvgFragment(obj, frameLeft, frameTop)
      if (pathMarkup?.trim()) return pathMarkup
      return objectToRasterImageFragment(obj, frameLeft, frameTop, rasterScale)
    }
    case 'fabric-svg':
    default:
      try {
        const markup = await objectToFabricSvgFragment(obj, frameLeft, frameTop)
        if (markup?.trim()) return markup
      } catch {
        /* fallback raster */
      }
      return objectToRasterImageFragment(obj, frameLeft, frameTop, rasterScale)
  }
}

async function buildFrameSvg(
  objects: FabricObject[],
  frameBounds: ExportBounds,
  printScale = 1,
): Promise<string> {
  const frameLeft = frameBounds.left
  const frameTop = frameBounds.top
  const width = Math.max(1, Math.ceil(frameBounds.width))
  const height = Math.max(1, Math.ceil(frameBounds.height))
  const rasterScale = resolveRasterExportScale(printScale)
  const outputWidth = Math.max(1, Math.round(width * printScale))
  const outputHeight = Math.max(1, Math.round(height * printScale))
  const fragments: string[] = []
  for (const raw of objects) {
    const obj = raw as ExportObject
    fragments.push(await objectToExportFragment(obj, frameLeft, frameTop, rasterScale))
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
      `width="${outputWidth}" height="${outputHeight}" viewBox="0 0 ${width} ${height}">`,
    `<defs><clipPath id="exportFrameClip"><rect x="0" y="0" width="${width}" height="${height}"/></clipPath></defs>`,
    `<g clip-path="url(#exportFrameClip)">${fragments.join('')}</g>`,
    '</svg>',
  ].join('')
}

function inlineSvgImages(svgString: string, objects: FabricObject[]): string {
  let result = svgString
  for (const obj of flattenExportObjects(objects)) {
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

async function runExportFrameSvg(
  canvas: Canvas,
  pageId: string,
  scale = 1,
): Promise<string | null> {
  const frameBounds = getExportFrameBounds(canvas, pageId)
  if (!frameBounds) return null
  const objects = getDesignObjects(canvas, pageId)
  if (!objects.length) return null

  const session = useSessionStore()
  await ensureTemplateFonts(objects, session.fonts)

  const svgString = await buildFrameSvg(objects, frameBounds, scale)
  const inlined = inlineSvgImages(svgString, objects)
  const families = collectFontFamilies(objects)
  const outputWidth = Math.max(1, Math.round(frameBounds.width * scale))
  const outputHeight = Math.max(1, Math.round(frameBounds.height * scale))
  try {
    return await resvgSvgToPngDataUrl(inlined, outputWidth, outputHeight, session.fonts, families)
  } catch (err) {
    console.warn('[exportPrintFile] resvg failed, fallback canvas raster:', err)
    try {
      return await svgToPngDataUrl(inlined, outputWidth, outputHeight)
    } catch {
      return exportObjectsToPngDataUrl(objects, frameBounds, scale)
    }
  }
}

/**
 * Port runExportPrintFileSVG — reset viewport/caching, export PNG qua per-object SVG pipeline.
 */
export async function exportPrintFilePng(
  canvas: Canvas,
  pageId: string,
  scale = 1,
): Promise<string | null> {
  const savedVpt = (canvas.viewportTransform?.slice() ?? [1, 0, 0, 1, 0, 0]) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ]
  const oldActive = canvas.getActiveObject()
  const selectedObjects = canvas.getObjects().filter((obj) => {
    const o = obj as ExportObject & { objectType?: string }
    return o.objectType !== 'product'
  }) as ExportObject[]

  const cachingState = new Map<ExportObject, boolean | undefined>()
  for (const obj of selectedObjects) {
    cachingState.set(obj, obj.objectCaching)
    obj.objectCaching = false
  }

  canvas.discardActiveObject()
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0])
  canvas.renderAll()

  let printFile: string | null = null
  try {
    try {
      printFile = await runExportFrameSvg(canvas, pageId, scale)
    } catch (err) {
      console.warn('[exportPrintFile] SVG pipeline failed, fallback PNG:', err)
      const frameBounds = getExportFrameBounds(canvas, pageId)
      const objects = getDesignObjects(canvas, pageId)
      if (frameBounds && objects.length) {
        printFile = await exportObjectsToPngDataUrl(objects, frameBounds, scale)
      }
    }
    if (!printFile) {
      const frameBounds = getExportFrameBounds(canvas, pageId)
      const objects = getDesignObjects(canvas, pageId)
      if (frameBounds && objects.length) {
        printFile = await exportObjectsToPngDataUrl(objects, frameBounds, scale)
      }
    }
  } finally {
    for (const obj of selectedObjects) {
      obj.objectCaching = cachingState.get(obj) ?? true
    }
    canvas.setViewportTransform(savedVpt)
    if (oldActive) canvas.setActiveObject(oldActive)
    canvas.requestRenderAll()
  }
  return printFile
}
