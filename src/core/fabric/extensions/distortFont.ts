/**
 * Nạp font cho distort effect — port `ensureFontMapLoaded` / `findFontUrl` (textEffectExtension.js).
 * Distort cần file font thực (ttf/otf/woff) để fontkit layout glyph thành path rồi warp.
 *
 * Nguồn font: `${apiUrl}/font/css` (giống editor cũ). Nếu không lấy được font phù hợp,
 * dùng font đầu tiên trong map làm mặc định; nếu vẫn không có -> trả null để render thường (fallback).
 *
 * Lưu ý: KHÔNG bundle font mặc định (bản cũ nhúng 1 file TTF 12MB) để tránh phình bundle.
 */
import { create, type FontkitFont } from 'fontkit'
import { getEnvironmentConfig } from '@/core/api/environment'

function normalizeWeight(weight: string | number): number {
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

function normalizeStyle(style: string): string {
  if (!style) return 'normal'
  style = style.toLowerCase()
  if (style === 'italic') return 'italic'
  if (style === 'oblique') return 'slant'
  return 'normal'
}

function normalizeFontFamily(family: string): string {
  return family.split(',')[0].trim().replace(/['"]/g, '').toLowerCase()
}

function resolveFontUrl(url: string): string {
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url
  const base = getEnvironmentConfig().apiUrl.replace(/\/$/, '')
  return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`
}

function mergeDocumentFontFaces(map: Record<string, string[]>): void {
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | undefined
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules)) {
        if (rule.type !== CSSRule.FONT_FACE_RULE) continue
        const style = (rule as CSSFontFaceRule).style
        const fontFamily = style.getPropertyValue('font-family').replace(/['"]/g, '').trim().toLowerCase()
        if (!fontFamily) continue
        const fontWeight = style.getPropertyValue('font-weight')
        const fontStyle = style.getPropertyValue('font-style')
        const src = style.getPropertyValue('src')
        const urls = [...src.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => resolveFontUrl(m[1]))
        if (!urls.length) continue
        const keyParts: string[] = []
        const s = fontStyle ? normalizeStyle(fontStyle) : ''
        const w = fontWeight ? String(normalizeWeight(fontWeight)) : ''
        if (s) keyParts.push(s)
        if (w) keyParts.push(w)
        keyParts.push(fontFamily)
        const key = keyParts.join(' ')
        if (!map[key]) map[key] = urls
      }
    }
  } catch {
    // ignore cross-origin stylesheet access errors
  }
}

let fontFileMap: Record<string, string[]> | null = null
let fontMapPromise: Promise<void> | null = null

export async function ensureFontMapLoaded(): Promise<void> {
  if (fontFileMap) return
  if (fontMapPromise) {
    await fontMapPromise
    return
  }
  fontMapPromise = (async () => {
    try {
      fontFileMap = {}
      const env = getEnvironmentConfig()
      const res = await fetch(`${env.apiUrl}/font/css`)
      const cssText = await res.text()
      const fontFaceRegex = /@font-face\s*{([^}]*)}/g
      let match: RegExpExecArray | null
      while ((match = fontFaceRegex.exec(cssText)) !== null) {
        const block = match[1]
        const familyMatch = block.match(/font-family:\s*['"]?([^;'"]+)['"]?/i)
        if (!familyMatch) continue
        const fontFamily = familyMatch[1].trim().toLowerCase()
        const weightMatch = block.match(/font-weight:\s*([^;]+)/i)
        let fontWeight: string | number = weightMatch ? weightMatch[1].trim() : ''
        fontWeight = fontWeight ? normalizeWeight(fontWeight) : ''
        const styleMatch = block.match(/font-style:\s*([^;]+)/i)
        let fontStyle = styleMatch ? styleMatch[1].trim().toLowerCase() : ''
        fontStyle = fontStyle ? normalizeStyle(fontStyle) : ''
        const urls = [...block.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map((m) => m[1])
        const keyParts: string[] = []
        if (fontStyle) keyParts.push(fontStyle)
        if (fontWeight) keyParts.push(String(fontWeight))
        keyParts.push(fontFamily)
        fontFileMap![keyParts.join(' ')] = urls.map(resolveFontUrl)
      }
      mergeDocumentFontFaces(fontFileMap!)
    } catch (error) {
      console.error('[distort] load font map failed', error)
    } finally {
      fontMapPromise = null
    }
  })()
  await fontMapPromise
}

export function findFontUrlForExport(
  family: string,
  fontWeight: string | number = '',
  fontStyle = '',
): string[] | null {
  return findFontUrl(family, fontWeight, fontStyle)
}

function findFontUrl(family: string, fontWeight: string | number = '', fontStyle = ''): string[] | null {
  if (!fontFileMap) return null
  const w =
    fontWeight && String(fontWeight).toLowerCase() !== 'normal'
      ? String(normalizeWeight(fontWeight)).trim()
      : ''
  const s = fontStyle ? normalizeStyle(fontStyle).toLowerCase().trim() : ''
  family = normalizeFontFamily(family)
  const map = fontFileMap
  const candidates: string[] = []
  if (s && w) candidates.push(`${s} ${w} ${family}`)
  if (s && !w) candidates.push(`${s} ${family}`)
  if (!s && w) candidates.push(`${w} ${family}`)
  candidates.push(family)
  if (!w && !s) candidates.push(`normal 400 ${family}`)
  for (const key of candidates) {
    if (map[key]) return map[key]
  }
  for (const key of Object.keys(map)) {
    if (key === family || key.endsWith(` ${family}`)) return map[key]
  }
  const first = Object.values(map)[0]
  return first ?? null
}

interface CacheEntry {
  status: 'loading' | 'loaded' | 'error'
  font: FontkitFont | null
}
const distortFontCache: Record<string, CacheEntry> = {}
const loadingPromises: Record<string, Promise<FontkitFont | null>> = {}

function distortFontCacheKey(family: string, weight: string | number, style: string): string {
  return `${normalizeFontFamily(family)}/${normalizeStyle(style)}/${normalizeWeight(weight)}`
}

async function loadDistortFontIntoCache(
  family: string,
  weight: string | number,
  style: string,
): Promise<FontkitFont | null> {
  const fontKey = distortFontCacheKey(family, weight, style)
  const entry = distortFontCache[fontKey]
  if (entry?.status === 'loaded') return entry.font
  if (entry?.status === 'error') return null
  if (fontKey in loadingPromises) return loadingPromises[fontKey]

  loadingPromises[fontKey] = (async () => {
    distortFontCache[fontKey] = { status: 'loading', font: null }
    try {
      await ensureFontMapLoaded()
      const fontFile = findFontUrl(family, weight, style)
      if (!fontFile?.[0]) throw new Error('no font url')
      const response = await fetch(fontFile[0])
      if (!response.ok) throw new Error(`font fetch ${response.status}`)
      const buffer = await response.arrayBuffer()
      const font = create(new Uint8Array(buffer))
      const axes = font.variationAxes
      const variation: Record<string, number> = {}
      if (axes.wght) {
        variation.wght = Math.min(Math.max(normalizeWeight(weight), axes.wght.min), axes.wght.max)
      }
      const normStyle = normalizeStyle(style)
      if (normStyle === 'italic' && axes.ital) variation.ital = 1
      else if (normStyle === 'slant' && axes.slnt) variation.slnt = -10
      let loadedFont = font
      try {
        loadedFont = font.getVariation(variation)
        loadedFont.layout('ABCxyz')
      } catch {
        loadedFont = font
      }
      distortFontCache[fontKey] = { status: 'loaded', font: loadedFont }
      return loadedFont
    } catch (err) {
      console.warn('[distort] font load error, fallback to normal render', err)
      distortFontCache[fontKey] = { status: 'error', font: null }
      return null
    } finally {
      delete loadingPromises[fontKey]
    }
  })()

  return loadingPromises[fontKey]
}

/** Nạp font distort trước khi render — gọi từ setDistortPath. */
export async function preloadDistortFont(
  family: string,
  weight: string | number,
  style: string,
): Promise<FontkitFont | null> {
  return loadDistortFontIntoCache(family, weight, style)
}

/**
 * Lấy font fontkit cho 1 khai báo style (đồng bộ qua cache). Trả về null nếu chưa sẵn sàng,
 * đồng thời kích hoạt nạp nền + gọi onReady để re-render khi xong.
 */
export function getDistortFont(
  family: string,
  weight: string | number,
  style: string,
  onReady: () => void,
): FontkitFont | null {
  const fontKey = distortFontCacheKey(family, weight, style)
  const entry = distortFontCache[fontKey]
  if (entry?.status === 'loaded') return entry.font
  if (entry?.status === 'error') return null

  void loadDistortFontIntoCache(family, weight, style).finally(onReady)
  return null
}
