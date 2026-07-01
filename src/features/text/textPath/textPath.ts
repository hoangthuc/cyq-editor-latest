/**
 * Text transformation presets — port phần path chính từ `ToolTextTransformation.vue`
 * của source cũ sang Fabric 7. Fabric native đảm nhiệm text-on-path; distort vẫn dùng
 * extension riêng tại `core/fabric/extensions/distortRender.ts`.
 */
import { Path } from '@/core/fabric/fabricAdapter'
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import { ensureDistortInstalled } from '@/core/fabric/extensions/distortLoader'
import { preloadDistortFont } from '@/core/fabric/extensions/distortFont'
import { clearPathHandles, setupPathHandles } from '@/features/text/textPath/pathHandles'

export const NORMAL_PATH_PRESETS = [
  'flag',
  'custom',
  'arch',
  'circle',
  'angel',
  'rise',
  'wave',
  'square',
] as const

export const DISTORT_PATH_PRESETS = [
  'distort-arrow-down',
  'distort-diamond',
  'distort-arrow-up',
  'distort-curve',
] as const

export type NormalPathPreset = (typeof NORMAL_PATH_PRESETS)[number]
export type DistortPathPreset = (typeof DISTORT_PATH_PRESETS)[number]
export type CanonicalPathPreset = NormalPathPreset | DistortPathPreset | null
export type PathPreset =
  | NormalPathPreset
  | DistortPathPreset
  | 'arcUp'
  | 'arcDown'
  | 'angle'
  | 'cirle'
  | 'distort'
  | null

export interface TextPathSettings {
  position: number
  curve: number
  radius: number
  square: number
  fontSize: number
  charSpacing: number
}

interface PathText {
  id?: string
  width: number
  height: number
  fontSize?: number
  charSpacing?: number
  typePath?: PathPreset
  transformation?: PathPreset
  distortEffect?: boolean
  textAlign?: string
  textPathPosition?: number
  textPathCurve?: number
  textPathRadius?: number
  textPathSquare?: number
  path?: unknown
  _distortCache?: unknown
  getCompleteStyleDeclaration?(line: number, char: number): {
    fontFamily?: string
    fontWeight?: string | number
    fontStyle?: string
  }
  set(key: string, value: unknown): void
  set(values: Record<string, unknown>): void
  initDimensions?: () => void
  setCoords?: () => void
  canvas?: { fire(name: string): void; requestRenderAll(): void } | null
}

function asPathText(obj: FabricObject): PathText {
  return obj as unknown as PathText
}

function makePath(d: string): Path {
  const p = new Path(d)
  p.set({ stroke: 'transparent', strokeWidth: 1, fill: 'transparent', selectable: false, evented: false })
  return p
}

/** Lấy kích thước text gốc — tránh dùng bbox path cũ (distort preset bị phình vô hạn). */
function getTextMetricsForPathBuild(t: PathText): { width: number; height: number } {
  if (t.path) {
    t.set({ path: null, distortEffect: false })
    t.initDimensions?.()
  }
  return {
    width: Math.max(40, t.width),
    height: Math.max(20, t.height),
  }
}

export function normalizePathPreset(preset: PathPreset): CanonicalPathPreset {
  if (preset === 'cirle') return 'circle'
  if (preset === 'angle') return 'angel'
  if (preset === 'arcUp') return 'arch'
  if (preset === 'arcDown') return 'wave'
  if (preset === 'distort') return 'distort-curve'
  if (NORMAL_PATH_PRESETS.includes(preset as NormalPathPreset)) return preset as NormalPathPreset
  if (DISTORT_PATH_PRESETS.includes(preset as DistortPathPreset)) return preset as DistortPathPreset
  return null
}

export function isDistortPreset(preset: PathPreset): preset is DistortPathPreset {
  return DISTORT_PATH_PRESETS.includes(normalizePathPreset(preset) as DistortPathPreset)
}

export function defaultTextPathSettings(obj: FabricObject, preset: PathPreset = null): TextPathSettings {
  const t = asPathText(obj)
  const width = Math.max(40, t.width)
  const height = Math.max(20, t.height)
  const fontSize = Math.round(Number(t.fontSize) || 20)
  const normalized = normalizePathPreset(preset)
  const base: TextPathSettings = {
    position: Math.round(t.textPathPosition ?? width / 2),
    curve: Math.round(t.textPathCurve ?? fontSize),
    radius: Math.round(t.textPathRadius ?? Math.max(fontSize, width / Math.PI / 2)),
    square: Math.round(t.textPathSquare ?? width / 4),
    fontSize,
    charSpacing: Math.round(Number(t.charSpacing) || 0),
  }

  switch (normalized) {
    case 'arch':
      return { ...base, curve: Math.round(height * 3) }
    case 'angel':
      return { ...base, position: Math.round(width / 2) }
    case 'rise':
      return { ...base, position: Math.round(width / 3), curve: Math.round((width * -2) / 3) }
    case 'circle':
      return { ...base, radius: Math.round(width / Math.PI / 2) }
    case 'square':
    case 'distort-arrow-down':
    case 'distort-diamond':
    case 'distort-arrow-up':
    case 'distort-curve':
      return { ...base, square: Math.round(width / 4) }
    case 'flag':
    case 'custom':
    case 'wave':
    default:
      return base
  }
}

export function readTextPathSettings(obj: FabricObject): TextPathSettings {
  const t = asPathText(obj)
  const defaults = defaultTextPathSettings(obj, t.typePath ?? t.transformation ?? null)
  return {
    position: Math.round(t.textPathPosition ?? defaults.position),
    curve: Math.round(t.textPathCurve ?? defaults.curve),
    radius: Math.round(t.textPathRadius ?? defaults.radius),
    square: Math.round(t.textPathSquare ?? defaults.square),
    fontSize: Math.round(Number(t.fontSize) || defaults.fontSize),
    charSpacing: Math.round(Number(t.charSpacing) || defaults.charSpacing),
  }
}

function buildNormalPath(preset: NormalPathPreset, w: number, h: number, settings: TextPathSettings): Path {
  const width = Math.max(40, w + settings.fontSize)
  switch (preset) {
    case 'flag':
      return makePath(`M 1 0 C ${width / 3} ${settings.curve} ${width / 2} ${settings.curve * -1} ${width} 0`)
    case 'custom':
      return makePath(
        `M 1 ${settings.curve} C ${width / 6} ${settings.curve} ${width / 3} 1 ${width / 2} 1 C ${(width * 4) / 6} 1 ${(width * 5) / 6} ${settings.curve} ${width} ${settings.curve}`,
      )
    case 'arch': {
      const position = settings.curve > 0 ? 1 : 8
      return makePath(
        `M 1 ${settings.curve} C ${width / 6} ${width / 6} ${width / 3} 1 ${width / 2} ${position} C ${(width * 4) / 6} 1 ${(width * 5) / 6} ${width / 6} ${width} ${settings.curve}`,
      )
    }
    case 'circle': {
      const radius = Math.max(1, settings.radius)
      return makePath(`M 1 ${radius} A ${radius} ${radius} 0 0 1 ${radius * 2} ${radius} A ${radius} ${radius} 0 0 1 0 ${radius} Z`)
    }
    case 'angel':
      return makePath(`M 1 0 L ${width} ${settings.position * -1}`)
    case 'rise':
      return makePath(
        `M 1 0 C ${(1 + width) / 3} ${(2 * settings.curve) / 3} ${(2 * width) / 3} ${(2 * settings.curve - settings.position) / 3} ${width} ${-settings.position}`,
      )
    case 'wave':
      return makePath(`M 1 ${settings.curve} C ${width / 2} ${width / 3} ${(width * 2) / 3} ${settings.curve * -1} ${width} 3`)
    case 'square':
      return makePath(`M 0 0 L ${settings.square} 0 L ${settings.square} ${settings.square} L 0 ${settings.square} Z`)
  }
}

function buildDistortPath(preset: DistortPathPreset, w: number, h: number): Path {
  const width = Math.max(60, w)
  const height = Math.max(30, h)
  if (preset === 'distort-curve') {
    const topBend = -height / 2
    const bottomBend = 0
    return makePath(
      `M 0 0 C ${width / 6} 0 ${width / 3} ${topBend} ${width / 2} ${topBend} C ${(2 * width) / 3} ${topBend} ${(5 * width) / 6} 0 ${width} 0 M 0 ${height} C ${width / 6} ${height} ${width / 3} ${height + bottomBend} ${width / 2} ${height + bottomBend} C ${(2 * width) / 3} ${height + bottomBend} ${(5 * width) / 6} ${height} ${width} ${height}`,
    )
  }
  const topBend = (preset === 'distort-arrow-down' ? 1 : -1) * height / 2
  const bottomBend = (preset !== 'distort-arrow-up' ? 1 : -1) * height / 2
  return makePath(
    `M 0 0 L ${width / 2} ${topBend} L ${width} 0 M 0 ${height} L ${width / 2} ${height + bottomBend} L ${width} ${height}`,
  )
}

function persistState(t: PathText, preset: PathPreset, settings: TextPathSettings): void {
  t.set({
    typePath: preset,
    transformation: preset,
    textPathPosition: settings.position,
    textPathCurve: settings.curve,
    textPathRadius: settings.radius,
    textPathSquare: settings.square,
  })
}

/** Đồng bộ path sang object text con liên kết qua fromId (port setPath cũ). */
function syncLinkedPathObjects(
  t: PathText,
  path: unknown,
  settings: TextPathSettings,
): void {
  if (!t.canvas || !t.id) return
  const canvas = t.canvas as unknown as { getObjects(): FabricObject[] }
  const linked = canvas.getObjects().filter((o) => (o as { fromId?: string }).fromId === t.id)
  if (!linked.length) return
  for (const child of linked) {
    const linkedText = child as PathText
    if (linkedText.set) {
      linkedText.set('textAlign', t.textAlign)
      linkedText.set('path', path)
      linkedText.set('fontSize', settings.fontSize)
      linkedText.set('charSpacing', settings.charSpacing)
      linkedText.initDimensions?.()
      linkedText.setCoords?.()
    }
  }
}

function finishPathChange(t: PathText): void {
  t.set({ dirty: true })
  t.initDimensions?.()
  t.setCoords?.()
  t.canvas?.fire('object:modified')
  t.canvas?.requestRenderAll()
}

/** Gán preset path thường cho text (text-on-path native). */
export function setTextPath(
  obj: FabricObject,
  preset: Exclude<PathPreset, DistortPathPreset | 'distort' | null>,
  options?: Partial<TextPathSettings>,
): void {
  const t = asPathText(obj)
  if (!t.canvas) return
  const normalized = normalizePathPreset(preset)
  if (!normalized || isDistortPreset(normalized)) return

  const settings = { ...readTextPathSettings(obj), ...defaultTextPathSettings(obj, normalized), ...options }
  const metrics = getTextMetricsForPathBuild(t)
  t.set('fontSize', settings.fontSize)
  t.set('charSpacing', settings.charSpacing)
  t.set('distortEffect', false)
  delete t._distortCache
  const path = buildNormalPath(normalized as NormalPathPreset, metrics.width, metrics.height, settings)
  t.set('path', path)
  t.set('pathSide', 'left')
  t.set('pathAlign', 'center')
  t.set('textAlign', normalized === 'circle' || normalized === 'square' ? 'left' : 'center')
  persistState(t, normalized, settings)
  syncLinkedPathObjects(t, path, settings)
  finishPathChange(t)
  setupPathHandles(obj)
}

/** Bật distort: path gồm 2 subpath (trên/dưới), warp do prototype xử lý. */
export async function setDistortPath(
  obj: FabricObject,
  preset: DistortPathPreset | 'distort' = 'distort-curve',
  options?: Partial<TextPathSettings>,
): Promise<void> {
  const t = asPathText(obj)
  if (!t.canvas) return
  const normalized = normalizePathPreset(preset)
  if (!isDistortPreset(normalized)) return

  // Nạp lazy fontkit/warpjs + cài patch prototype distort trước khi áp dụng.
  await ensureDistortInstalled()
  const settings = { ...readTextPathSettings(obj), ...defaultTextPathSettings(obj, normalized), ...options }
  const metrics = getTextMetricsForPathBuild(t)
  const decl = t.getCompleteStyleDeclaration?.(0, 0)
  if (decl) {
    await preloadDistortFont(
      String(decl.fontFamily ?? ''),
      decl.fontWeight ?? '',
      String(decl.fontStyle ?? ''),
    )
  }
  t.set('fontSize', settings.fontSize)
  t.set('charSpacing', settings.charSpacing)
  t.set('distortEffect', true)
  delete t._distortCache
  const path = buildDistortPath(normalized, metrics.width, metrics.height)
  t.set('path', path)
  t.set('pathSide', 'left')
  t.set('pathAlign', 'center')
  t.set('textAlign', 'left')
  persistState(t, normalized, settings)
  syncLinkedPathObjects(t, path, settings)
  finishPathChange(t)
  setupPathHandles(obj)
}

/** Cập nhật font size / spacing mà không đổi preset hiện tại. */
export async function updateTextPath(obj: FabricObject, options: Partial<TextPathSettings>): Promise<void> {
  const t = asPathText(obj)
  const preset = normalizePathPreset(t.typePath ?? t.transformation ?? null)
  if (!preset) {
    const settings = { ...readTextPathSettings(obj), ...options }
    t.set('fontSize', settings.fontSize)
    t.set('charSpacing', settings.charSpacing)
    finishPathChange(t)
    return
  }
  if (isDistortPreset(preset)) {
    await setDistortPath(obj, preset, options)
  } else {
    setTextPath(obj, preset, options)
  }
}

/** Gỡ path text/distort, trả text về bình thường (port removePathText). */
export function removeTextPath(obj: FabricObject): void {
  const t = asPathText(obj)
  clearPathHandles(obj)
  t.set('path', null)
  t.set('distortEffect', false)
  t.set('typePath', null)
  t.set('transformation', null)
  t.set({
    editable: true,
    selectable: true,
    lockMovementX: false,
    lockMovementY: false,
    lockScalingX: false,
    lockScalingY: false,
    lockUniScaling: false,
    lockRotation: false,
    dirty: true,
  })
  t.initDimensions?.()
  t.setCoords?.()
  t.canvas?.fire('object:modified')
  t.canvas?.requestRenderAll()
}
