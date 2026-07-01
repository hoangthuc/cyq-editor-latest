/**
 * Export text distort/path thành SVG fragment — port textExportSvg.js (longrun-editor).
 */
import type { FontkitFont } from 'fontkit'
import Warp from 'warpjs'
import { splitToSubpaths } from '@/core/fabric/extensions/pathUtils'
import { loadFontForExportStyle } from './exportFonts'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

const SVG_NS = 'http://www.w3.org/2000/svg'

type PathTextObject = FabricObject & {
  distortEffect?: unknown
  path?: { path?: unknown[]; pathOffset?: { x: number; y: number } }
  initDimensions?: () => void
  _textLines?: string[][]
  charSpacing?: number | string
  fontSize?: number
  getCompleteStyleDeclaration?: (line: number, char: number) => {
    fill?: unknown
    stroke?: unknown
    strokeWidth?: number
    fontFamily?: string
    fontStyle?: string
    fontWeight?: string | number
  }
  __charBounds?: Array<Array<{ renderLeft?: number; renderTop?: number; angle?: number; kernedWidth?: number }>>
  calcTransformMatrix?: () => number[]
}

function toSvgColor(value: unknown): string {
  if (!value || value === 'transparent') return 'none'
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value !== null && 'toRgba' in value) {
    return String((value as { toRgba: () => string }).toRgba())
  }
  return '#000000'
}

function glyphRunToPathData(
  glyphRun: ReturnType<FontkitFont['layout']>,
  fontSize: number,
  loadedFont: FontkitFont,
  charSpacing = 0,
) {
  const scale = fontSize / loadedFont.unitsPerEm
  let textSvgPathData = ''
  let x = 0
  let y = 0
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
          textSvgPathData += 'Z '
          break
        default:
          break
      }
    })
    x += pos.xAdvance * scale + charSpacing
    y += pos.yAdvance * scale
  })
  return {
    pathData: textSvgPathData.trim(),
    textYShift: glyphRun.bbox.minY * scale,
    textWidth: Math.max(x - charSpacing, glyphRun.bbox.width * scale),
    textHeight: glyphRun.bbox.height * scale,
  }
}

function warpGlyphPathData(
  pathData: string,
  textSize: { width: number; height: number },
  textYShift: number,
  fabricPath: NonNullable<PathTextObject['path']>,
  paintOffsets: { offsetX?: number; offsetY?: number } | null = null,
): string {
  const subPaths = splitToSubpaths(fabricPath.path as Parameters<typeof splitToSubpaths>[0])
  if (subPaths.length !== 2 || !pathData) return pathData
  const offsetX = (fabricPath.pathOffset?.x ?? 0) + (paintOffsets?.offsetX || 0)
  const offsetY = (fabricPath.pathOffset?.y ?? 0) + (paintOffsets?.offsetY || 0)
  const svgElem = document.createElementNS(SVG_NS, 'svg')
  const textPathElem = document.createElementNS(SVG_NS, 'path')
  textPathElem.setAttribute('d', pathData)
  svgElem.appendChild(textPathElem)
  const distortPathElem = document.createElementNS(SVG_NS, 'path')
  const warp = new Warp(svgElem)
  warp.interpolate(24)
  warp.transform(([wx, wy]: number[]) => {
    const t = (textSize.height + wy + textYShift) / textSize.height
    const pathCmds: unknown[][] = []
    for (let i = 0, n = subPaths[0].length; i < n; ++i) {
      const cmd0 = subPaths[0][i] || []
      const cmd1 = subPaths[1][i] || []
      const cmdT: unknown[] = []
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
  return textPathElem.getAttribute('d') ?? pathData
}

function getFrameRelativeTransform(obj: PathTextObject, frameLeft: number, frameTop: number): string {
  const m = obj.calcTransformMatrix?.() ?? [1, 0, 0, 1, 0, 0]
  return `matrix(${m[0]} ${m[1]} ${m[2]} ${m[3]} ${m[4] - frameLeft} ${m[5] - frameTop})`
}

function wrapPathsInGroup(paths: string[], obj: PathTextObject, frameLeft: number, frameTop: number): string {
  if (!paths.length) return ''
  return `<g transform="${getFrameRelativeTransform(obj, frameLeft, frameTop)}">${paths.join('')}</g>`
}

function buildPathMarkup(pathData: string, fill: string, stroke: string, strokeWidth: number): string {
  if (!pathData) return ''
  const parts = [`<path d="${pathData}"`]
  if (fill && fill !== 'none') parts.push(`fill="${fill}"`)
  else parts.push('fill="none"')
  if (stroke && stroke !== 'none' && strokeWidth > 0) {
    parts.push(`stroke="${stroke}" stroke-width="${strokeWidth}"`)
  } else {
    parts.push('stroke="none"')
  }
  parts.push('/>')
  return parts.join(' ')
}

function buildTransformedPathMarkup(
  pathData: string,
  transform: string,
  fill: string,
  stroke: string,
  strokeWidth: number,
): string {
  if (!pathData) return ''
  return `<g transform="${transform}">${buildPathMarkup(pathData, fill, stroke, strokeWidth)}</g>`
}

export async function exportDistortTextToSvgFragment(
  obj: FabricObject,
  frameLeft: number,
  frameTop: number,
): Promise<string | null> {
  const t = obj as PathTextObject
  if (!t.distortEffect || !t.path?.path) return null
  const subPaths = splitToSubpaths(t.path.path as Parameters<typeof splitToSubpaths>[0])
  if (subPaths.length !== 2) return null
  t.initDimensions?.()
  const paths: string[] = []
  const charSpacing = parseFloat(String(t.charSpacing ?? 0))
  for (let lineIndex = 0; lineIndex < (t._textLines?.length ?? 0); lineIndex++) {
    const line = t._textLines![lineIndex]
    const text = line.join('')
    if (!text) continue
    const fullDecl = t.getCompleteStyleDeclaration!(lineIndex, 0)
    const shouldFill = fullDecl.fill
    const shouldStroke = fullDecl.stroke && fullDecl.strokeWidth
    if (!shouldFill && !shouldStroke) continue
    const loadedFont = await loadFontForExportStyle(fullDecl)
    if (!loadedFont) return null
    let glyphRun: ReturnType<FontkitFont['layout']>
    try {
      glyphRun = loadedFont.layout(text)
    } catch {
      return null
    }
    const { pathData, textYShift, textWidth, textHeight } = glyphRunToPathData(
      glyphRun,
      t.fontSize ?? 16,
      loadedFont,
      charSpacing,
    )
    const textSize = { width: textWidth, height: textHeight }
    if (shouldFill) {
      const fillPath = warpGlyphPathData(pathData, textSize, textYShift, t.path, null)
      paths.push(buildPathMarkup(fillPath, toSvgColor(fullDecl.fill), 'none', 0))
    }
    if (shouldStroke) {
      const strokePath = warpGlyphPathData(pathData, textSize, textYShift, t.path, null)
      paths.push(
        buildPathMarkup(strokePath, 'none', toSvgColor(fullDecl.stroke), fullDecl.strokeWidth || 1),
      )
    }
  }
  return wrapPathsInGroup(paths, t, frameLeft, frameTop)
}

export async function exportPathTextToSvgFragment(
  obj: FabricObject,
  frameLeft: number,
  frameTop: number,
): Promise<string | null> {
  const t = obj as PathTextObject
  if (!t.path?.path || t.distortEffect) return null
  t.initDimensions?.()
  if (!t.__charBounds?.length) return null
  const paths: string[] = []
  const charSpacing = parseFloat(String(t.charSpacing ?? 0))
  for (let lineIndex = 0; lineIndex < (t._textLines?.length ?? 0); lineIndex++) {
    const line = t._textLines![lineIndex]
    for (let charIndex = 0; charIndex < line.length; charIndex++) {
      const char = line[charIndex]
      const charBox = t.__charBounds[lineIndex]?.[charIndex]
      if (!charBox || charBox.renderLeft === undefined) continue
      const fullDecl = t.getCompleteStyleDeclaration!(lineIndex, charIndex)
      const shouldFill = fullDecl.fill
      const shouldStroke = fullDecl.stroke && fullDecl.strokeWidth
      if (!shouldFill && !shouldStroke) continue
      const loadedFont = await loadFontForExportStyle(fullDecl)
      if (!loadedFont) return null
      let glyphRun: ReturnType<FontkitFont['layout']>
      try {
        glyphRun = loadedFont.layout(char)
      } catch {
        continue
      }
      const { pathData } = glyphRunToPathData(glyphRun, t.fontSize ?? 16, loadedFont, charSpacing)
      const angleDeg = ((charBox.angle || 0) * 180) / Math.PI
      const halfWidth = charBox.kernedWidth! / 2
      const transform = `translate(${charBox.renderLeft} ${charBox.renderTop}) rotate(${angleDeg}) translate(${-halfWidth} 0)`
      if (shouldFill) {
        paths.push(
          buildTransformedPathMarkup(pathData, transform, toSvgColor(fullDecl.fill), 'none', 0),
        )
      }
      if (shouldStroke) {
        paths.push(
          buildTransformedPathMarkup(
            pathData,
            transform,
            'none',
            toSvgColor(fullDecl.stroke),
            fullDecl.strokeWidth || 1,
          ),
        )
      }
    }
  }
  return wrapPathsInGroup(paths, t, frameLeft, frameTop)
}
