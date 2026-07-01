/**
 * Patch gradient/pattern fill khi chỉnh distort path (changePathTempBox) —
 * port handleFiller / _applyPatternGradientTransform* từ textEffectExtension.js cũ.
 * Cài lazy cùng installDistort vì chỉ cần khi distort active.
 */
import type { TFiller } from 'fabric'

function isTFiller(filler: TFiller | string): filler is TFiller {
  return !!filler && typeof filler === 'object' && 'toLive' in filler
}

interface PathBox {
  left: number
  top: number
  width: number
  height: number
}

interface DistortFillerText {
  distortEffect?: unknown
  path?: { path?: unknown } | null
  changePathTempBox?: PathBox | null
  width: number
  height: number
  left: number
  top: number
  strokeWidth: number
  handleFiller(
    ctx: CanvasRenderingContext2D,
    property: 'fillStyle' | 'strokeStyle',
    filler: TFiller | string,
  ): { offsetX: number; offsetY: number }
  _applyPatternGradientTransformText(filler: TFiller): CanvasPattern | CanvasGradient
  _applyPatternGradientTransform(
    ctx: CanvasRenderingContext2D,
    filler: TFiller,
  ): { offsetX: number; offsetY: number }
}

function shapeBoxFromPathBox(box: PathBox): PathBox {
  return { left: box.left, top: box.top, width: box.width, height: box.height }
}

function needsDistortFillerPatch(obj: DistortFillerText): boolean {
  return !!(obj.distortEffect && obj.path?.path && obj.changePathTempBox)
}

let installed = false

export function installDistortFillerPatches(prototype: object): void {
  if (installed) return
  installed = true

  const proto = prototype as DistortFillerText & {
    handleFiller: DistortFillerText['handleFiller']
    _applyPatternGradientTransformText: DistortFillerText['_applyPatternGradientTransformText']
    _applyPatternGradientTransform: DistortFillerText['_applyPatternGradientTransform']
  }

  const originalHandleFiller = proto.handleFiller
  proto.handleFiller = function (
    this: DistortFillerText,
    ctx: CanvasRenderingContext2D,
    property: 'fillStyle' | 'strokeStyle',
    filler: TFiller | string,
  ): { offsetX: number; offsetY: number } {
    if (!needsDistortFillerPatch(this)) {
      return originalHandleFiller.call(this, ctx, property, filler)
    }
    let offsetX = 0
    let offsetY = 0
    if (isTFiller(filler)) {
      const changingBox = shapeBoxFromPathBox(this.changePathTempBox!)
      const gradient = filler as TFiller & {
        gradientUnits?: string
        gradientTransform?: number[]
        patternTransform?: number[]
      }
      if (
        gradient.gradientUnits === 'percentage' ||
        gradient.gradientTransform ||
        gradient.patternTransform
      ) {
        const width = changingBox.width + this.strokeWidth
        const height = changingBox.height + this.strokeWidth
        const dx = this.left - changingBox.left
        const dy = this.top - changingBox.top
        offsetX = -this.width / 2 - dx
        offsetY = -this.height / 2 - dy
        ctx.translate(offsetX, offsetY)
        ctx[property] = this._applyPatternGradientTransformText(filler)
        return { offsetX, offsetY }
      }
      ctx[property] = filler.toLive(ctx)!
      return this._applyPatternGradientTransform(ctx, filler)
    }
    ctx[property] = filler as string
    return { offsetX: 0, offsetY: 0 }
  }

  const originalApplyText = proto._applyPatternGradientTransformText
  proto._applyPatternGradientTransformText = function (
    this: DistortFillerText,
    filler: TFiller,
  ): CanvasPattern | CanvasGradient {
    if (!needsDistortFillerPatch(this)) {
      return originalApplyText.call(this, filler)
    }
    const changingBox = shapeBoxFromPathBox(this.changePathTempBox!)
    const pCanvas = document.createElement('canvas')
    const width = changingBox.width + this.strokeWidth
    const height = changingBox.height + this.strokeWidth
    const dx = this.left - changingBox.left
    const dy = this.top - changingBox.top
    pCanvas.width = width
    pCanvas.height = height
    const pCtx = pCanvas.getContext('2d')!
    pCtx.beginPath()
    pCtx.moveTo(0, 0)
    pCtx.lineTo(width, 0)
    pCtx.lineTo(width, height)
    pCtx.lineTo(0, height)
    pCtx.closePath()
    pCtx.translate(this.width / 2 + dx, this.height / 2 + dy)
    pCtx.fillStyle = filler.toLive(pCtx)!
    this._applyPatternGradientTransform(pCtx, filler)
    pCtx.fill()
    return pCtx.createPattern(pCanvas, 'no-repeat')!
  }

  const originalApply = proto._applyPatternGradientTransform
  proto._applyPatternGradientTransform = function (
    this: DistortFillerText,
    ctx: CanvasRenderingContext2D,
    filler: TFiller,
  ): { offsetX: number; offsetY: number } {
    if (!needsDistortFillerPatch(this)) {
      return originalApply.call(this, ctx, filler)
    }
    if (!filler?.toLive) return { offsetX: 0, offsetY: 0 }
    const changingBox = shapeBoxFromPathBox(this.changePathTempBox!)
    const width = changingBox.width + this.strokeWidth
    const height = changingBox.height + this.strokeWidth
    const dx = this.left - changingBox.left
    const dy = this.top - changingBox.top
    const gradient = filler as TFiller & {
      gradientTransform?: number[]
      patternTransform?: number[]
      gradientUnits?: string
      offsetX?: number
      offsetY?: number
    }
    const t = gradient.gradientTransform || gradient.patternTransform
    const offsetX = -this.width / 2 - dx + (gradient.offsetX || 0)
    const offsetY = -this.height / 2 - dy + (gradient.offsetY || 0)
    if (gradient.gradientUnits === 'percentage') {
      ctx.transform(width, 0, 0, height, offsetX, offsetY)
    } else {
      ctx.transform(1, 0, 0, 1, offsetX, offsetY)
    }
    if (t) {
      ctx.transform(t[0], t[1], t[2], t[3], t[4], t[5])
    }
    return { offsetX, offsetY }
  }
}
