/**
 * Quản lý text effect ở tầng ứng dụng — port `lib/text.effect.js` cũ (setTextEffect /
 * eventObjectStroke / setPatternText) sang API Fabric 7 + typed.
 *
 * Phần render nặng (long-shadow/3d/pattern) nằm trong prototype `core/fabric/extensions`.
 * File này chỉ set thuộc tính (đã có trong CUSTOM_FABRIC_PROPS để serialize), dựng Shadow
 * cho dropShadow, và gắn event để refresh khi object thay đổi.
 */
import { Shadow } from '@/core/fabric/fabricAdapter'
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import type { FillStyle } from '@/core/fabric/extensions/patternFill'

export type TextEffect = 'dropShadow' | 'lineShadow' | '3d' | '3dstroke' | null

const STROKE_EFFECTS = ['dropShadow', 'lineShadow', '3d', '3dstroke']

interface TextLike {
  textEffect?: TextEffect
  textDepth?: number
  textAngle?: number
  fillShadow?: string
  stroke?: string | null
  strokeWidth?: number
  fill?: unknown
  fillStyle?: FillStyle | null
  fillBackgroundLine?: string
  fillBackgroundColor?: string
  lineWeight?: number
  lineDistance?: number
  fontFamily?: string
  fontSize?: number
  shadow?: { blur?: number } | null
  _cachedFillParams?: string
  _effectBound?: boolean
  set(key: string, value: unknown): void
  set(values: Record<string, unknown>): void
  on(event: string, handler: () => void): void
  initDimensions?: () => void
  setCoords?: () => void
  canvas?: { fire(name: string): void; requestRenderAll(): void } | null
}

function asText(obj: FabricObject): TextLike {
  return obj as unknown as TextLike
}

function angleVec(angle: number): { x: number; y: number } {
  const a = (angle * Math.PI) / 180
  return { x: Math.cos(a), y: Math.sin(a) }
}

/** Cập nhật shadow/stroke theo effect hiện tại (eventObjectStroke cũ). */
export function refreshStroke(obj: FabricObject): void {
  const t = asText(obj)
  const canvas = t.canvas
  if (!canvas) return
  if (!t.textAngle) t.textAngle = 0
  if (!t.textDepth) t.textDepth = 10
  if (!t.fillShadow) t.fillShadow = '#000000'
  const offset = angleVec(t.textAngle)

  if (t.textEffect === 'dropShadow') {
    t.set('strokeDashArray', null)
    t.set(
      'shadow',
      new Shadow({
        blur: t.shadow?.blur || 0,
        color: t.fillShadow,
        offsetX: offset.x * (t.textDepth || 0),
        offsetY: offset.y * (t.textDepth || 0),
      }),
    )
    t.set({ dirty: true })
  } else if (['lineShadow', '3d', '3dstroke'].includes(t.textEffect ?? '')) {
    if (t.textEffect === 'lineShadow') t.set({ shadow: null, strokeDashArray: null })
    if (t.textEffect === '3dstroke' && (!t.strokeWidth || !t.stroke)) {
      t.set({ strokeWidth: t.strokeWidth || 1, stroke: t.stroke || '#ffffff' })
    }
    t.set({ dirty: true })
    t.initDimensions?.()
    t.setCoords?.()
  } else {
    t.set('shadow', null)
  }
  canvas.requestRenderAll()
}

function bindEffectEvents(obj: FabricObject): void {
  const t = asText(obj)
  if (t._effectBound) return
  t._effectBound = true
  const handler = (): void => {
    if (t.fillStyle) t._cachedFillParams = undefined
    if (STROKE_EFFECTS.includes(t.textEffect ?? '')) refreshStroke(obj)
  }
  t.on('modified', handler)
  t.on('scaling', handler)
  t.on('rotating', handler)
}

/** Bật/tắt effect shadow/3d (setTextEffect cũ). Toggle nếu chọn lại cùng loại. */
export async function setTextEffect(obj: FabricObject, type: TextEffect): Promise<void> {
  const t = asText(obj)
  if (!t.canvas) return
  if (t.textEffect === type) type = null
  t.set('textEffect', type)
  if (type !== '3dstroke' && type !== 'lineShadow' && t.strokeWidth) t.set('strokeWidth', 0)
  if (type === 'lineShadow' && !t.textDepth) t.set('textDepth', 10)
  if (type === 'lineShadow' && !t.fillShadow) t.set('fillShadow', '#000000')
  if (type !== 'dropShadow') t.set('shadow', null)

  if (document.fonts?.load && t.fontFamily) {
    try {
      await document.fonts.load(`${t.fontSize || 16}px "${t.fontFamily}"`)
    } catch {
      /* ignore font load */
    }
  }

  refreshStroke(obj)
  const effectPadding = type ? Math.ceil((t.textDepth || 0) + (t.strokeWidth || 0) + 8) : 0
  t.set({ padding: effectPadding, dirty: true })
  t.initDimensions?.()
  t.setCoords?.()
  bindEffectEvents(obj)
  t.canvas.fire('object:modified')
  t.canvas.requestRenderAll()
}

/** Cập nhật 1 trường của effect (blur/depth/angle/strokeWidth/fillShadow/stroke). */
export function setEffectField(obj: FabricObject, field: string, value: number | string): void {
  const t = asText(obj)
  if (field === 'textBlur') {
    if (!t.shadow) t.shadow = { blur: 0 }
    t.shadow.blur = Number(value)
  } else {
    t.set(field, value)
  }
  refreshStroke(obj)
  t.canvas?.fire('object:modified')
  t.canvas?.requestRenderAll()
}

/** Bật/tắt pattern fill (setPatternText cũ). Toggle nếu chọn lại cùng style. */
export function setPattern(obj: FabricObject, style: FillStyle): void {
  const t = asText(obj)
  if (!t.canvas) return
  if (t.fillStyle === style) {
    clearPattern(obj)
    return
  }
  if (!t.fillBackgroundLine) t.set('fillBackgroundLine', '#ff0000')
  if (!t.fillBackgroundColor) {
    t.set('fillBackgroundColor', typeof t.fill === 'string' ? t.fill : '#ffffff')
  }
  if (!t.lineWeight) t.set('lineWeight', 1)
  if (!t.lineDistance) t.set('lineDistance', style === 'fading' ? 3 : 1)
  t.set('fillStyle', style)
  t._cachedFillParams = undefined
  bindEffectEvents(obj)
  t.canvas.fire('object:modified')
  t.canvas.requestRenderAll()
}

/** Cập nhật cấu hình pattern (lineWeight/lineDistance/fillBackgroundLine/fillBackgroundColor). */
export function setPatternField(obj: FabricObject, field: string, value: number | string): void {
  const t = asText(obj)
  t.set(field, value)
  t._cachedFillParams = undefined
  t.canvas?.fire('object:modified')
  t.canvas?.requestRenderAll()
}

/** Bỏ pattern, trả fill về màu nền (setPatternText toggle off cũ). */
export function clearPattern(obj: FabricObject): void {
  const t = asText(obj)
  t.set('fillStyle', null)
  t.set('fill', t.fillBackgroundColor || '#000000')
  t._cachedFillParams = undefined
  t.canvas?.fire('object:modified')
  t.canvas?.requestRenderAll()
}
