/**
 * Font helpers cho export print-file — port collectFontFamilies / ensureTemplateFonts /
 * loadFontBuffersForExport từ function.js cũ.
 */
import { create, type FontkitFont } from 'fontkit'
import { ensureFontMapLoaded, findFontUrlForExport } from '@/core/fabric/extensions/distortFont'
import type { FontItem } from '@/shared/types/editor'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

function fontFileUrl(font: FontItem): string | undefined {
  const file = font.files?.[0] as { path?: { url?: string } } | undefined
  return file?.path?.url
}

const DEFAULT_FONT_FAMILIES = ['Roboto']
const loadedFontKeys = new Set<string>()

type TextStyleDecl = {
  fontFamily?: string
  fontStyle?: string
  fontWeight?: string | number
}

type TextObject = FabricObject & {
  fontFamily?: string
  styles?: Record<string, Record<string, TextStyleDecl>>
  _objects?: FabricObject[]
  objects?: FabricObject[]
  getCompleteStyleDeclaration?: (line: number, char: number) => TextStyleDecl
}

const exportFontCache: Record<string, FontkitFont> = {}

function normalizeExportWeight(weight: string | number): number {
  if (typeof weight === 'number') return weight
  switch (weight.toLowerCase()) {
    case 'thin':
      return 100
    case 'extralight':
      return 200
    case 'light':
      return 300
    case 'normal':
      return 400
    case 'medium':
      return 500
    case 'semibold':
    case 'demibold':
      return 600
    case 'bold':
      return 700
    case 'extrabold':
    case 'heavy':
      return 800
    case 'black':
      return 900
    default:
      return 400
  }
}

function normalizeExportStyle(style: string): string {
  if (!style) return 'normal'
  style = style.toLowerCase()
  if (style === 'italic') return 'italic'
  if (style === 'oblique') return 'slant'
  return 'normal'
}

function normalizeFontFamily(fontFamily: string): string {
  return fontFamily.split(',')[0].trim().replace(/['"]/g, '')
}

export function collectFontFamilies(objects: FabricObject[]): string[] {
  const families = new Set<string>()
  const walk = (objs: FabricObject[]): void => {
    for (const raw of objs) {
      const obj = raw as TextObject
      if (obj.fontFamily) families.add(normalizeFontFamily(obj.fontFamily))
      if (obj.styles) {
        for (const line of Object.values(obj.styles)) {
          for (const style of Object.values(line)) {
            if (style.fontFamily) families.add(normalizeFontFamily(style.fontFamily))
          }
        }
      }
      if (obj._objects?.length) walk(obj._objects)
      else if (obj.objects?.length) walk(obj.objects)
    }
  }
  walk(objects)
  return [...families]
}

function getFontKey(font: FontItem): string {
  return font.name || font.value
}

async function loadFontFileEntry(font: FontItem, priority = false): Promise<boolean> {
  const fontUrl = fontFileUrl(font)
  if (!fontUrl) return false
  const key = `file:${getFontKey(font)}`
  if (loadedFontKeys.has(key)) return true
  loadedFontKeys.add(key)
  try {
    const fontFace = new FontFace(font.name, `url(${fontUrl})`, {
      display: priority ? 'block' : 'swap',
    })
    document.fonts.add(await fontFace.load())
    return true
  } catch (err) {
    console.warn(`[export] failed to load font ${font.name}:`, err)
    loadedFontKeys.delete(key)
    return false
  }
}

async function loadGoogleFontEntry(font: FontItem): Promise<boolean> {
  if (!font.url) return false
  const key = `google:${getFontKey(font)}`
  if (loadedFontKeys.has(key)) return true
  loadedFontKeys.add(key)
  return new Promise((resolve) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = font.url!
    link.onload = () => resolve(true)
    link.onerror = () => {
      loadedFontKeys.delete(key)
      resolve(false)
    }
    document.head.appendChild(link)
  })
}

function findFontEntry(fontList: FontItem[], family: string): FontItem | undefined {
  return fontList.find((item) => item.value === family || item.name === family)
}

export async function loadPriorityFonts(
  fontList: FontItem[],
  families: string[] = [],
): Promise<string[]> {
  const uniqueFamilies = [...new Set([...DEFAULT_FONT_FAMILIES, ...families])]
  await Promise.all(
    uniqueFamilies.map(async (family) => {
      const font = findFontEntry(fontList, family)
      if (font) {
        await loadFontFileEntry(font, true)
        await loadGoogleFontEntry(font)
      }
    }),
  )
  return uniqueFamilies
}

export async function ensureTemplateFonts(
  objects: FabricObject[],
  fontList: FontItem[],
): Promise<void> {
  const families = collectFontFamilies(objects)
  if (!families.length) return
  await loadPriorityFonts(fontList, families)
}

export async function loadFontBuffersForExport(
  fontList: FontItem[],
  families: string[],
): Promise<Uint8Array[]> {
  const buffers: Uint8Array[] = []
  const loadedUrls = new Set<string>()
  const addFontBuffer = async (url: string | undefined): Promise<void> => {
    if (!url || loadedUrls.has(url)) return
    loadedUrls.add(url)
    try {
      const buffer = await fetch(url).then((r) => r.arrayBuffer())
      buffers.push(new Uint8Array(buffer))
    } catch {
      /* ignore */
    }
  }
  for (const family of families) {
    const font = findFontEntry(fontList, family)
    if (font) await addFontBuffer(fontFileUrl(font))
  }
  if (!buffers.length) {
    for (const font of fontList) {
      await addFontBuffer(fontFileUrl(font))
      if (buffers.length >= 3) break
    }
  }
  return buffers
}

/** Nạp font fontkit cho export text SVG (textExportSvg). */
export async function loadFontForExportStyle(fullDecl: TextStyleDecl): Promise<FontkitFont | null> {
  const fontKey = `${fullDecl.fontFamily}/${fullDecl.fontStyle}/${fullDecl.fontWeight}`
  if (exportFontCache[fontKey]) return exportFontCache[fontKey]
  await ensureFontMapLoaded()
  const urls = findFontUrlForExport(
    String(fullDecl.fontFamily ?? ''),
    fullDecl.fontWeight ?? '',
    String(fullDecl.fontStyle ?? ''),
  )
  if (!urls?.[0]) return null
  const buffer = await fetch(urls[0]).then((r) => r.arrayBuffer())
  const font = create(new Uint8Array(buffer))
  const axes = font.variationAxes
  const variation: Record<string, number> = {}
  if (axes.wght) {
    variation.wght = Math.min(
      Math.max(normalizeExportWeight(fullDecl.fontWeight ?? 400), axes.wght.min),
      axes.wght.max,
    )
  }
  const normStyle = normalizeExportStyle(String(fullDecl.fontStyle ?? ''))
  if (normStyle === 'italic' && axes.ital) {
    variation.ital = 1
  } else if (normStyle === 'slant' && axes.slnt) {
    variation.slnt = -10
  }
  let loadedFont: FontkitFont = font
  try {
    loadedFont = font.getVariation(variation)
    loadedFont.layout('ABCxyz')
  } catch {
    loadedFont = font
  }
  exportFontCache[fontKey] = loadedFont
  return loadedFont
}
