/**
 * Bộ sinh hoạ tiết (pattern) để tô chữ — port từ textEffectExtension.js cũ
 * (createHorizontalLine / createObliqueLine / createColorCut / createFadingColor)
 * và `buildTextPattern` (gộp logic eventObjectPattern + _updatePatternIfNeeded).
 *
 * Mỗi generator trả về một fabric.Group; group được vẽ lên StaticCanvas rồi bọc thành
 * fabric.Pattern dùng làm `fill` cho text.
 */
import { Group, Line, Pattern, Rect, StaticCanvas } from '@/core/fabric/fabricAdapter'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

export type FillStyle = 'horizontal' | 'cutted' | 'inline' | 'fading'

export interface PatternConfig {
  fillStyle: FillStyle
  fillBackgroundLine: string
  fillBackgroundColor: string
  lineWeight: number
  lineDistance: number
}

export function createHorizontalLine(
  stroke = 'red',
  backgroundColor = 'transparent',
  width = 43,
  height = 75,
  lineWeight = 1,
  distance = 1,
): Group {
  const items: FabricObject[] = [
    new Rect({ width, height, fill: backgroundColor, left: 0, top: 0, selectable: false, evented: false }),
  ]
  const strokeW = (lineWeight / 100) * height
  const space = (distance / 100) * height
  const length = Math.floor(100 / (lineWeight + distance))
  for (let i = 0; i < length; i++) {
    const y = i * (strokeW + space) + strokeW / 2
    items.push(new Line([0, y, width, y], { stroke, strokeWidth: strokeW, selectable: false, evented: false }))
  }
  return new Group(items, { left: 0, top: 0, selectable: false })
}

export function createObliqueLine(
  color = '#D9D9D9',
  backgroundColor = 'transparent',
  width = 43,
  height = 75,
  lineWeight = 1,
  distance = 1,
): Group {
  const hypotenuse = width + height
  const strokeW = (lineWeight / 100) * hypotenuse
  const space = (distance / 100) * hypotenuse
  const length = Math.floor(100 / (lineWeight + distance))
  const items: FabricObject[] = [
    new Rect({ width, height, fill: backgroundColor, left: 0, top: 0, selectable: false, evented: false }),
  ]
  for (let i = 0; i < length; i++) {
    let x1 = width - i * (strokeW + space)
    let y1 = 0
    let x2 = width
    let y2 = i * (strokeW + space)
    if (x1 < 0) {
      y1 = Math.abs(x1)
      x1 = 0
    }
    if (y2 > height) {
      x2 = width - (y2 - height)
      y2 = height
    }
    items.push(new Line([x1, y1, x2, y2], { stroke: color, strokeWidth: strokeW, selectable: false, evented: false }))
  }
  return new Group(items, { left: 0, top: 0, selectable: false })
}

export function createColorCut(colorTop = '#D9D9D9', colorBottom = '#ffffff', width = 43, height = 75): Group {
  const items: FabricObject[] = []
  const strokeW = height / 100
  for (let i = 0; i < 100; i++) {
    const y = i * strokeW + strokeW
    const color = i < 25 ? colorTop : colorBottom
    items.push(new Line([0, y, width, y], { stroke: color, strokeWidth: strokeW * 2, selectable: false, evented: false }))
  }
  return new Group(items, { left: 0, top: 0, selectable: false })
}

export function createFadingColor(
  colorTop = '#D9D9D9',
  colorBottom = '#000000',
  width = 43,
  height = 75,
  lineWeight = 1,
  distance = 3,
): Group {
  const items: FabricObject[] = [
    new Rect({ width, height, fill: colorBottom, left: 0, top: 0, selectable: false, evented: false }),
  ]
  const strokeW = (lineWeight / 100) * height
  const space = (distance / 100) * height
  const length = Math.floor(50 / (lineWeight + distance))
  for (let i = 0; i < length; i++) {
    const y = 2 * i * (strokeW + space) + strokeW
    items.push(new Line([0, y, width, y], { stroke: colorTop, strokeWidth: i * strokeW, selectable: false, evented: false }))
  }
  return new Group(items, { left: 0, top: 0, selectable: false })
}

/** Tạo Group hoạ tiết theo style. */
export function createPatternGroup(cfg: PatternConfig, width: number, height: number): Group {
  const { fillStyle, fillBackgroundLine, fillBackgroundColor, lineWeight } = cfg
  const lineDistance = fillStyle === 'fading' && !cfg.lineDistance ? 3 : cfg.lineDistance
  switch (fillStyle) {
    case 'horizontal':
      return createHorizontalLine(fillBackgroundLine, fillBackgroundColor, width, height, lineWeight, lineDistance)
    case 'inline':
      return createObliqueLine(fillBackgroundLine, fillBackgroundColor, width, height, lineWeight, lineDistance)
    case 'cutted':
      return createColorCut(fillBackgroundLine, fillBackgroundColor, width, height)
    case 'fading':
      return createFadingColor(fillBackgroundLine, fillBackgroundColor, width, height, lineWeight, lineDistance)
    default:
      return createHorizontalLine(fillBackgroundLine, fillBackgroundColor, width, height, lineWeight, lineDistance)
  }
}

/**
 * Dựng fabric.Pattern từ cấu hình + kích thước object (port _updatePatternIfNeeded).
 * scaleX/scaleY dùng để bù patternTransform giữ hoạ tiết đúng tỉ lệ khi scale chữ.
 */
export function buildTextPattern(
  cfg: PatternConfig,
  width: number,
  height: number,
  scaleX = 1,
  scaleY = 1,
): Pattern {
  const group = createPatternGroup(cfg, width, height)
  const source = new StaticCanvas(undefined, { width: Math.max(1, width), height: Math.max(1, height * 2) })
  source.add(group)
  source.renderAll()
  return new Pattern({
    source: source.getElement() as HTMLCanvasElement,
    repeat: 'no-repeat',
    patternTransform: [1 / scaleX, 0, 0, 1 / scaleY, 0, 0],
  })
}
