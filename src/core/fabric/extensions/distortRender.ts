/**
 * Distort effect (uốn chữ giữa 2 đường cong) — port `_renderChars` / `_renderChar` /
 * `initDimensions` distort từ `textEffectExtension.js` cũ.
 *
 * Yêu cầu: object có `distortEffect = true` và `path.path` gồm ĐÚNG 2 subpath (trên + dưới).
 * Glyph được layout bằng fontkit rồi warp giữa 2 subpath bằng warpjs.
 *
 * Fallback: nếu chưa nạp được font (offline / thiếu /font/css) hoặc path không đủ 2 subpath,
 * sẽ render chữ bình thường (không crash).
 */
import Warp from 'warpjs'
import { splitToSubpaths, type PathCommand } from './pathUtils'
import { getDistortFont } from './distortFont'
import type { FontkitFont } from 'fontkit'

type Ctx = CanvasRenderingContext2D

interface PaintOffsets {
  offsetX?: number
  offsetY?: number
}

interface StyleDecl {
  fill?: unknown
  stroke?: unknown
  strokeWidth?: number
  fontFamily?: string
  fontStyle?: string
  fontWeight?: string | number
  textBackgroundColor?: string
  deltaY?: number
}

interface DistortText {
  distortEffect?: unknown
  path?: { path: PathCommand[]; width: number; height: number; pathOffset: { x: number; y: number } } | null
  fontSize?: number
  charSpacing?: number | string
  direction?: string
  lineHeight: number
  textAlign: string
  _fontSizeFraction: number
  MIN_TEXT_WIDTH?: number
  cursorWidth?: number
  __skipDimension?: boolean
  width: number
  height: number
  _distortFontKey?: string
  _distortLoadedFont?: FontkitFont | null
  _distortCache?: Record<string, DistortCacheEntry>
  canvas?: { requestRenderAll(): void } | null
  _getStyleDeclaration(line: number, char: number): StyleDecl | undefined
  getCompleteStyleDeclaration(line: number, char: number): StyleDecl
  _getFontDeclaration(decl: StyleDecl): string
  _setFillStyles(ctx: Ctx, decl: StyleDecl): PaintOffsets
  _setStrokeStyles(ctx: Ctx, decl: StyleDecl): PaintOffsets
  _removeShadow(ctx: Ctx): void
  getHeightOfLine(lineIndex: number): number
  _renderChar(method: string, ctx: Ctx, lineIndex: number, charIndex: number, ch: string, left: number, top: number): void
  _splitText(): void
  _clearCache(): void
  calcTextWidth(): number
  calcTextHeight(): number
  enlargeSpaces(): void
  dirty: boolean
}

interface DistortCacheEntry {
  pathStr: string
  fontDecl: string
  charSpacing: number | string
  char: string
  offsetPathX: number
  offsetPathY: number
  paintOffsetX?: number
  paintOffsetY?: number
  textPath: Path2D
}

type RenderCharFn = (
  this: DistortText,
  method: string,
  ctx: Ctx,
  lineIndex: number,
  charIndex: number,
  ch: string,
  left: number,
  top: number,
) => void

interface DistortProto {
  _renderChars: (
    this: DistortText,
    method: string,
    ctx: Ctx,
    line: string[],
    left: number,
    top: number,
    lineIndex: number,
  ) => void
  _renderChar: RenderCharFn
  _updatePatternIfNeeded?: (this: DistortText) => void
}

function distortRenderChar(
  this: DistortText,
  method: string,
  ctx: Ctx,
  lineIndex: number,
  charIndex: number,
  _char: string,
  left: number,
  top: number,
  original: RenderCharFn,
): void {
  const path = this.path
  if (!path?.path) return original.call(this, method, ctx, lineIndex, charIndex, _char, left, top)
  const subPaths = splitToSubpaths(path.path)
  if (subPaths.length !== 2) return original.call(this, method, ctx, lineIndex, charIndex, _char, left, top)

  const decl = this._getStyleDeclaration(lineIndex, charIndex)
  const fullDecl = this.getCompleteStyleDeclaration(lineIndex, charIndex)
  const shouldFill = method === 'fillText' && !!fullDecl.fill
  const shouldStroke = method === 'strokeText' && !!fullDecl.stroke && !!fullDecl.strokeWidth
  if (!shouldStroke && !shouldFill) return

  const fontDecl = this._getFontDeclaration(fullDecl)
  const fontKey = `${fullDecl.fontFamily}/${fullDecl.fontStyle}/${fullDecl.fontWeight}`
  if (this._distortFontKey !== fontKey) {
    this._distortFontKey = fontKey
    this._distortLoadedFont = null
    this._distortCache = {}
  }
  if (!this._distortLoadedFont) {
    this._distortLoadedFont = getDistortFont(
      String(fullDecl.fontFamily ?? ''),
      fullDecl.fontWeight ?? '',
      String(fullDecl.fontStyle ?? ''),
      () => this.canvas?.requestRenderAll(),
    )
  }
  // Font chưa sẵn sàng (đang nạp) hoặc lỗi -> render thường (fallback).
  if (!this._distortLoadedFont) {
    return original.call(this, method, ctx, lineIndex, charIndex, _char, left, top)
  }
  const loadedFont = this._distortLoadedFont

  ctx.save()
  let fillOffsets: PaintOffsets | undefined
  let strokeOffsets: PaintOffsets | undefined
  if (shouldFill) fillOffsets = this._setFillStyles(ctx, fullDecl)
  if (shouldStroke) strokeOffsets = this._setStrokeStyles(ctx, fullDecl)
  ctx.font = fontDecl
  if (decl?.textBackgroundColor) this._removeShadow(ctx)
  if (decl?.deltaY) top += decl.deltaY

  if (!this._distortCache) this._distortCache = {}
  const paintOffsets = method === 'fillText' ? fillOffsets : strokeOffsets
  const fullPathStr = path.path.map((cmd) => cmd.join(' ')).join(' ')
  const cached = this._distortCache[method]
  if (
    cached &&
    cached.pathStr === fullPathStr &&
    cached.fontDecl === fontDecl &&
    cached.char === _char &&
    cached.charSpacing === this.charSpacing &&
    cached.offsetPathX === path.pathOffset.x &&
    cached.offsetPathY === path.pathOffset.y &&
    cached.paintOffsetX === paintOffsets?.offsetX &&
    cached.paintOffsetY === paintOffsets?.offsetY &&
    cached.textPath
  ) {
    if (shouldFill) ctx.fill(cached.textPath)
    if (shouldStroke) ctx.stroke(cached.textPath)
    ctx.restore()
    return
  }

  let glyphRun
  try {
    glyphRun = loadedFont.layout(_char)
  } catch {
    ctx.restore()
    return
  }
  const scale = (this.fontSize ?? 16) / loadedFont.unitsPerEm
  const charSpacing = parseFloat(String(this.charSpacing || 0))

  let textSvgPathData = ''
  let x = 0
  let y = 0
  let charSpacingAccumulate = 0
  glyphRun.glyphs.forEach((glyph, i) => {
    const pos = glyphRun.positions[i]
    glyph.path.commands.forEach((cmd) => {
      const a = cmd.args
      switch (cmd.command) {
        case 'moveTo':
          textSvgPathData += `M ${x + a[0] * scale} ${y - a[1] * scale} `
          break
        case 'lineTo':
          textSvgPathData += `L ${x + a[0] * scale} ${y - a[1] * scale} `
          break
        case 'quadraticCurveTo':
          textSvgPathData += `Q ${x + a[0] * scale} ${y - a[1] * scale}, ${x + a[2] * scale} ${y - a[3] * scale} `
          break
        case 'bezierCurveTo':
          textSvgPathData += `C ${x + a[0] * scale} ${y - a[1] * scale}, ${x + a[2] * scale} ${y - a[3] * scale}, ${x + a[4] * scale} ${y - a[5] * scale} `
          break
        case 'closePath':
          textSvgPathData += `Z `
          break
      }
    })
    x += pos.xAdvance * scale + charSpacing
    y += pos.yAdvance * scale
    charSpacingAccumulate += charSpacing
  })
  charSpacingAccumulate -= charSpacing

  const textYShift = glyphRun.bbox.minY * scale
  const textSize = {
    width: Math.max(x - charSpacing, glyphRun.bbox.width * scale + charSpacingAccumulate),
    height: glyphRun.bbox.height * scale,
  }
  const SVG_NS = 'http://www.w3.org/2000/svg'
  const svgElem = document.createElementNS(SVG_NS, 'svg')
  const textPathElem = document.createElementNS(SVG_NS, 'path')
  textPathElem.setAttribute('d', textSvgPathData)
  svgElem.appendChild(textPathElem)

  const distortPathElem = document.createElementNS(SVG_NS, 'path')
  const offsetX = path.pathOffset.x + (paintOffsets?.offsetX || 0)
  const offsetY = path.pathOffset.y + (paintOffsets?.offsetY || 0)

  const warp = new Warp(svgElem)
  warp.interpolate(8)
  warp.transform(([wx, wy]: [number, number]): [number, number] => {
    const t = (textSize.height + wy + textYShift) / textSize.height
    const pathCmds: PathCommand[] = []
    for (let i = 0, n = subPaths[0].length; i < n; ++i) {
      const cmd0 = subPaths[0][i] || []
      const cmd1 = subPaths[1][i] || []
      const cmdT: PathCommand = []
      for (let j = 0, m = cmd0.length; j < m; ++j) {
        if (typeof cmd0[j] === 'string') cmdT.push(cmd0[j])
        else cmdT.push((cmd0[j] as number) + ((cmd1[j] as number) - (cmd0[j] as number)) * t)
      }
      pathCmds.push(cmdT)
    }
    distortPathElem.setAttribute('d', pathCmds.map((cmd) => cmd.join(' ')).join(' '))
    const distortLen = distortPathElem.getTotalLength()
    const len = (wx / textSize.width) * distortLen
    const point = distortPathElem.getPointAtLength(len)
    return [point.x - offsetX, point.y - offsetY]
  })

  const distortedTextPath = new Path2D(textPathElem.getAttribute('d') ?? '')
  if (shouldFill) ctx.fill(distortedTextPath)
  if (shouldStroke) ctx.stroke(distortedTextPath)

  this._distortCache[method] = {
    pathStr: fullPathStr,
    fontDecl,
    charSpacing: this.charSpacing ?? 0,
    char: _char,
    offsetPathX: path.pathOffset.x,
    offsetPathY: path.pathOffset.y,
    paintOffsetX: paintOffsets?.offsetX,
    paintOffsetY: paintOffsets?.offsetY,
    textPath: distortedTextPath,
  }
  ctx.restore()
}

/** Cài các patch phục vụ distort lên FabricText prototype. */
export function installDistort(prototype: object): void {
  const proto = prototype as unknown as DistortProto

  // Khi distort: render cả dòng như 1 chuỗi để warp liền mạch.
  const originalRenderChars = proto._renderChars
  proto._renderChars = function (
    this: DistortText,
    method: string,
    ctx: Ctx,
    line: string[],
    left: number,
    top: number,
    lineIndex: number,
  ): void {
    if (!this.distortEffect || !this.path?.path) {
      return originalRenderChars.call(this, method, ctx, line, left, top, lineIndex)
    }
    const lineHeight = this.getHeightOfLine(lineIndex)
    const isLtr = this.direction === 'ltr'
    const currentDirection = ctx.canvas.getAttribute('dir')
    ctx.save()
    if (currentDirection !== this.direction) {
      ctx.canvas.setAttribute('dir', isLtr ? 'ltr' : 'rtl')
      ctx.direction = isLtr ? 'ltr' : 'rtl'
      ctx.textAlign = isLtr ? 'left' : 'right'
    }
    top -= (lineHeight * this._fontSizeFraction) / this.lineHeight
    this._renderChar(method, ctx, lineIndex, 0, line.join(''), left, top)
    ctx.restore()
  }

  const originalRenderChar = proto._renderChar
  proto._renderChar = function (
    this: DistortText,
    method: string,
    ctx: Ctx,
    lineIndex: number,
    charIndex: number,
    ch: string,
    left: number,
    top: number,
  ): void {
    proto._updatePatternIfNeeded?.call(this)
    if (!this.distortEffect || !this.path?.path) {
      return originalRenderChar.call(this, method, ctx, lineIndex, charIndex, ch, left, top)
    }
    distortRenderChar.call(this, method, ctx, lineIndex, charIndex, ch, left, top, originalRenderChar)
  }
}
