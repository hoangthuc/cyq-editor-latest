/**
 * Mở rộng prototype của Fabric Text cho text effects — port `textEffectExtension.js` cũ.
 *
 * Theo yêu cầu promtText.md: nếu buộc mở rộng prototype Fabric thì GOM tại
 * `core/fabric/extensions/` và giải thích lý do. Lý do: long-shadow / 3D / 3D-stroke và
 * pattern-fill phải can thiệp vào pipeline vẽ chữ của Fabric (rasterise nhiều lớp), không
 * thể làm hoàn toàn qua thuộc tính công khai.
 *
 * Đã port (Fabric 7):
 * - _render: lineShadow / 3d / 3dstroke (textShadowRenderFunction).
 * - willDrawShadow: ép vẽ shadow cho các effect trên.
 * - _getCacheCanvasDimensions: nới cache canvas để không bị cắt.
 * - _renderChar + _updatePatternIfNeeded: pattern fill (horizontal/cutted/inline/fading).
 *
 * FALLBACK (chưa port — cần fontkit + warpjs, để lại cho bản sau):
 * - distortEffect (uốn chữ theo path) chỉ render bình thường, KHÔNG crash khi load template cũ.
 * - path text (transformation) giữ thuộc tính `path` nhưng không bẻ cong nâng cao.
 */
import { FabricText } from '@/core/fabric/fabricAdapter'
import { buildTextPattern, type FillStyle, type PatternConfig } from './patternFill'

const EFFECTS_3D = ['lineShadow', '3d', '3dstroke']

interface EffectText {
  textEffect?: string | null
  textDepth?: number
  textAngle?: number
  fillShadow?: string
  stroke?: string | null
  fill?: unknown
  fillStyle?: FillStyle | null
  fillBackgroundLine?: string
  fillBackgroundColor?: string
  lineWeight?: number
  lineDistance?: number
  scaleX: number
  scaleY: number
  width: number
  height: number
  left: number
  top: number
  fontSize?: number
  fontFamily?: string
  strokeWidth?: number
  lineShadowWidth?: number
  distortEffect?: unknown
  path?: { path?: unknown } | null
  editPath?: boolean
  changePathTempBox?: { left: number; top: number; width: number; height: number } | null
  _shapeRasterizeCtx?: CanvasRenderingContext2D
  _shadowMaskCtx?: CanvasRenderingContext2D
  _shadowCtx?: CanvasRenderingContext2D
  _cachedFillParams?: string
  set(key: string, value: unknown): void
  canvas?: { requestRenderAll(): void }
}

type Ctx = CanvasRenderingContext2D
type RenderFn = (this: EffectText, ctx: Ctx) => void
type CacheDims = { width: number; height: number } & Record<string, number>

interface TextProto {
  _render: RenderFn
  willDrawShadow: (this: EffectText) => boolean
  _getCacheCanvasDimensions: (this: EffectText) => CacheDims
  _renderChar: (
    this: EffectText,
    method: string,
    ctx: Ctx,
    lineIndex: number,
    charIndex: number,
    ch: string,
    left: number,
    top: number,
  ) => void
  _updatePatternIfNeeded?: (this: EffectText) => void
}

function createOffScreenCtx(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(width || 300))
  canvas.height = Math.max(1, Math.floor(height || 150))
  return canvas.getContext('2d') as Ctx
}

function getRasterPadding(text: EffectText): number {
  const fontSize = Number(text.fontSize || 0)
  const isOverflowFont = /stafish|starfish/i.test(text.fontFamily || '')
  const fontPadding = Math.ceil(fontSize * (isOverflowFont ? 0.8 : 0.25))
  const effectPadding = Math.ceil(Number(text.textDepth || 0) + Number(text.strokeWidth || 0) + 8)
  return Math.max(fontPadding, effectPadding)
}

/** Vẽ long-shadow / line-shadow bằng cách rasterise chữ rồi dịch nhiều lớp tạo khối. */
function textShadowRenderFunction(this: EffectText, ctx: Ctx, originalTextRenderFunc: RenderFn): void {
  const distance = this.textDepth || 0
  const angleRad = ((this.textAngle || 0) / 180) * Math.PI
  const shadowColor = this.fillShadow || '#000000'
  const that = this

  const scale = Math.max(Math.abs(that.scaleX), Math.abs(that.scaleY)) * (distance > 60 ? 1 : 2)
  let width = this.width
  let height = this.height
  const rasterPadding = getRasterPadding(this)
  width += rasterPadding * 2
  height += rasterPadding * 2

  const scaledWidth = Math.max(1, width * scale)
  const scaledHeight = Math.max(1, height * scale)
  const originX = width / 2
  const originY = height / 2

  let shapeCtx = that._shapeRasterizeCtx
  if (!shapeCtx || shapeCtx.canvas.width !== scaledWidth || shapeCtx.canvas.height !== scaledHeight) {
    shapeCtx = createOffScreenCtx(scaledWidth, scaledHeight)
    that._shapeRasterizeCtx = shapeCtx
  }
  shapeCtx.save()
  shapeCtx.clearRect(0, 0, shapeCtx.canvas.width, shapeCtx.canvas.height)
  shapeCtx.globalAlpha = 1
  shapeCtx.fillStyle = '#000'
  shapeCtx.scale(scale, scale)
  shapeCtx.translate(originX, originY)
  originalTextRenderFunc.call(that, shapeCtx)
  shapeCtx.restore()

  const strideX = Math.cos(angleRad)
  const strideY = Math.sin(angleRad)
  const offsetX = distance * strideX
  const offsetY = distance * strideY
  const shadowWidth = width + Math.abs(offsetX)
  const shadowHeight = height + Math.abs(offsetY)
  const scaledShadowWidth = shadowWidth * scale
  const scaledShadowHeight = shadowHeight * scale

  let maskCtx = that._shadowMaskCtx
  if (!maskCtx || maskCtx.canvas.width !== scaledShadowWidth || maskCtx.canvas.height !== scaledShadowHeight) {
    maskCtx = createOffScreenCtx(scaledShadowWidth, scaledShadowHeight)
    that._shadowMaskCtx = maskCtx
  }
  maskCtx.save()
  maskCtx.clearRect(0, 0, scaledShadowWidth, scaledShadowHeight)
  const scaledDistance = distance * scale
  if (this.textEffect === 'lineShadow') {
    const lineThickness = Math.max(1, Number(this.lineShadowWidth || this.strokeWidth || 1)) * scale
    const nearDistance = Math.max(0, scaledDistance - lineThickness)
    maskCtx.drawImage(
      shapeCtx.canvas,
      strideX * nearDistance - Math.min(0, offsetX * scale),
      strideY * nearDistance - Math.min(0, offsetY * scale),
    )
    maskCtx.globalCompositeOperation = 'source-out'
    maskCtx.drawImage(
      shapeCtx.canvas,
      strideX * scaledDistance - Math.min(0, offsetX * scale),
      strideY * scaledDistance - Math.min(0, offsetY * scale),
    )
  } else {
    for (let i = 1; i < scaledDistance; ++i) {
      maskCtx.drawImage(
        shapeCtx.canvas,
        strideX * i - Math.min(0, offsetX * scale),
        strideY * i - Math.min(0, offsetY * scale),
      )
    }
  }
  maskCtx.restore()

  let shadowCtx = that._shadowCtx
  if (!shadowCtx || shadowCtx.canvas.width !== scaledShadowWidth || shadowCtx.canvas.height !== scaledShadowHeight) {
    shadowCtx = createOffScreenCtx(scaledShadowWidth, scaledShadowHeight)
    that._shadowCtx = shadowCtx
  }
  shadowCtx.save()
  shadowCtx.clearRect(0, 0, scaledShadowWidth, scaledShadowHeight)
  shadowCtx.fillStyle = shadowColor
  shadowCtx.fillRect(0, 0, scaledShadowWidth, scaledShadowHeight)
  shadowCtx.globalCompositeOperation = 'destination-in'
  shadowCtx.drawImage(maskCtx.canvas, 0, 0, scaledShadowWidth, scaledShadowHeight)
  shadowCtx.restore()

  ctx.drawImage(
    shadowCtx.canvas,
    -originX + Math.min(0, offsetX),
    -originY + Math.min(0, offsetY),
    shadowWidth,
    shadowHeight,
  )

  originalTextRenderFunc.call(this, ctx)
}

let installed = false

/** Cài đặt 1 lần các mở rộng prototype text effect. */
export function installTextEffects(): void {
  if (installed) return
  installed = true

  const proto = FabricText.prototype as unknown as TextProto

  const originalRender = proto._render
  proto._render = function (this: EffectText, ctx: Ctx): void {
    if (EFFECTS_3D.includes(this.textEffect ?? '')) {
      let renderFn: RenderFn = originalRender
      if (this.textEffect === '3dstroke') {
        renderFn = function (this: EffectText, c: Ctx): void {
          const savedStroke = this.stroke
          const savedFill = this.fill
          this.stroke = this.fillShadow ?? null
          originalRender.call(this, c)
          this.fill = 'transparent'
          this.stroke = savedStroke
          c.save()
          const angleRad = ((this.textAngle || 0) / 180) * Math.PI
          c.translate(-Math.cos(angleRad), -Math.sin(angleRad))
          originalRender.call(this, c)
          c.restore()
          this.fill = savedFill
        }
      }
      textShadowRenderFunction.call(this, ctx, renderFn)
      return
    }
    originalRender.call(this, ctx)
  }

  const originalWillDraw = proto.willDrawShadow
  proto.willDrawShadow = function (this: EffectText): boolean {
    if (EFFECTS_3D.includes(this.textEffect ?? '')) return true
    return originalWillDraw.call(this)
  }

  const originalCacheDims = proto._getCacheCanvasDimensions
  proto._getCacheCanvasDimensions = function (this: EffectText): CacheDims {
    const dims = originalCacheDims.call(this)
    if (EFFECTS_3D.includes(this.textEffect ?? '')) {
      const scale = Math.max(Math.abs(this.scaleX), Math.abs(this.scaleY))
      const distance = this.textDepth || 0
      const angleRad = ((this.textAngle || 0) / 180) * Math.PI
      const lineThickness =
        this.textEffect === 'lineShadow'
          ? Math.max(1, Number(this.lineShadowWidth || this.strokeWidth || 1))
          : 0
      const rasterPadding = getRasterPadding(this) * scale
      const extraPadding = 8 + lineThickness
      const offsetX = (distance + extraPadding) * Math.cos(angleRad) * scale
      const offsetY = (distance + extraPadding) * Math.sin(angleRad) * scale
      dims.width += 2 * (Math.abs(offsetX) + rasterPadding)
      dims.height += 2 * (Math.abs(offsetY) + rasterPadding)
    }
    return dims
  }

  // Pattern fill: dựng lại Pattern khi cấu hình/kích thước đổi (port _updatePatternIfNeeded).
  proto._updatePatternIfNeeded = function (this: EffectText): void {
    if (!this.fillStyle) return
    const cfg: PatternConfig = {
      fillStyle: this.fillStyle,
      fillBackgroundLine: this.fillBackgroundLine || '#ff0000',
      fillBackgroundColor: this.fillBackgroundColor || '#ffffff',
      lineWeight: this.lineWeight || 1,
      lineDistance: this.lineDistance || 1,
    }
    const width = this.width * this.scaleX
    const height = this.height * this.scaleY
    const cacheKey = JSON.stringify({ ...cfg, width: Math.round(width), height: Math.round(height) })
    const fillSource = (this.fill as { source?: unknown } | null)?.source
    if (this._cachedFillParams === cacheKey && fillSource) return
    this._cachedFillParams = cacheKey
    const pattern = buildTextPattern(cfg, width, height, this.scaleX, this.scaleY)
    this.set('fill', pattern)
  }

  // Pattern fill chạy ở thời điểm render từng char. Distort (fontkit/warpjs) được nạp lazy
  // qua ensureDistortInstalled() để không phình main bundle; nó sẽ bọc lại _renderChar này.
  const originalRenderChar = proto._renderChar
  proto._renderChar = function (
    this: EffectText,
    method: string,
    ctx: Ctx,
    lineIndex: number,
    charIndex: number,
    ch: string,
    left: number,
    top: number,
  ): void {
    proto._updatePatternIfNeeded?.call(this)
    return originalRenderChar.call(this, method, ctx, lineIndex, charIndex, ch, left, top)
  }
}
