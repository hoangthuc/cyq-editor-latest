/**
 * Visual bounds cho text có effect — dùng khi export raster.
 * Logic mirror _getCacheCanvasDimensions + textShadowRenderFunction trong textEffects.ts.
 */
import type { TextEffectType } from '@/core/fabric/fabricTypes'
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import type { ExportBounds } from './exportShared'

const EFFECTS_3D = ['lineShadow', '3d', '3dstroke'] as const

type TextEffectObject = FabricObject & {
  textEffect?: TextEffectType
  textDepth?: number
  textAngle?: number
  strokeWidth?: number
  lineShadowWidth?: number
  fontSize?: number
  fontFamily?: string
  fillStyle?: string | null
  scaleX?: number
  scaleY?: number
}

function getRasterPadding(text: TextEffectObject): number {
  const fontSize = Number(text.fontSize || 0)
  const isOverflowFont = /stafish|starfish/i.test(text.fontFamily || '')
  const fontPadding = Math.ceil(fontSize * (isOverflowFont ? 0.8 : 0.25))
  const effectPadding = Math.ceil(Number(text.textDepth || 0) + Number(text.strokeWidth || 0) + 8)
  return Math.max(fontPadding, effectPadding)
}

/** Bounds canvas-space bao gồm overflow của text effect (shadow/drip/stroke dày). */
export function getTextEffectVisualBounds(obj: TextEffectObject): ExportBounds {
  const base = obj.getBoundingRect()
  const textEffect = obj.textEffect ?? null
  const has3d = EFFECTS_3D.includes(textEffect as (typeof EFFECTS_3D)[number])
  const hasPatternFill = Boolean(obj.fillStyle)

  if (!has3d && !hasPatternFill) {
    return { left: base.left, top: base.top, width: base.width, height: base.height }
  }

  const scale = Math.max(Math.abs(obj.scaleX ?? 1), Math.abs(obj.scaleY ?? 1))
  const rasterPadding = getRasterPadding(obj) * scale

  if (!has3d) {
    return {
      left: base.left - rasterPadding,
      top: base.top - rasterPadding,
      width: base.width + rasterPadding * 2,
      height: base.height + rasterPadding * 2,
    }
  }

  const distance = obj.textDepth || 0
  const angleRad = ((obj.textAngle || 0) / 180) * Math.PI
  const lineThickness =
    textEffect === 'lineShadow'
      ? Math.max(1, Number(obj.lineShadowWidth || obj.strokeWidth || 1))
      : 0
  const extraPadding = 8 + lineThickness
  const offsetX = (distance + extraPadding) * Math.cos(angleRad) * scale
  const offsetY = (distance + extraPadding) * Math.sin(angleRad) * scale
  const padX = Math.abs(offsetX) + rasterPadding
  const padY = Math.abs(offsetY) + rasterPadding

  return {
    left: base.left - padX,
    top: base.top - padY,
    width: base.width + padX * 2,
    height: base.height + padY * 2,
  }
}
