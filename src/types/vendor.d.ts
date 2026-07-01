/**
 * Khai báo type tối thiểu cho các lib không có type declaration (distort effect).
 * Chỉ phục vụ tầng `core/fabric/extensions` — giữ loose nhưng đủ dùng.
 */
declare module 'fontkit' {
  interface FontkitGlyphPathCommand {
    command: 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'bezierCurveTo' | 'closePath'
    args: number[]
  }
  interface FontkitGlyph {
    path: { commands: FontkitGlyphPathCommand[] }
  }
  interface FontkitGlyphRun {
    glyphs: FontkitGlyph[]
    positions: { xAdvance: number; yAdvance: number }[]
    bbox: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number }
  }
  interface FontkitFont {
    unitsPerEm: number
    variationAxes: Record<string, { min: number; max: number; default: number }>
    getVariation(settings: Record<string, number>): FontkitFont
    layout(text: string): FontkitGlyphRun
  }
  export function create(buffer: Uint8Array): FontkitFont
}

declare module 'warpjs' {
  export default class Warp {
    constructor(element: SVGElement)
    interpolate(threshold: number): void
    transform(fn: (point: [number, number]) => [number, number]): void
  }
}
