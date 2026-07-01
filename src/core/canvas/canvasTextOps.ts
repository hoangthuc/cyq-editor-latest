/**
 * Thao tác text trên canvas — port từ elementor.js (style, textAlign, setFontField).
 */
import type { FabricObject } from '@/core/fabric/fabricAdapter'

type TextLike = FabricObject & {
  text?: string
  fontFamily?: string
  fontSize?: number
  fontWeight?: string | number
  fontStyle?: string
  underline?: boolean
  overline?: boolean
  linethrough?: boolean
  textAlign?: string
  lineHeight?: number
  charSpacing?: number
  deltaY?: number
  set(key: string, value: unknown): void
  canvas?: { fire(name: string): void; requestRenderAll(): void } | null
}

function asText(obj: FabricObject): TextLike {
  return obj as TextLike
}

function commit(obj: TextLike): void {
  obj.canvas?.fire('object:modified')
  obj.canvas?.requestRenderAll()
}

/** Toggle style bold/italic/underline/... (elementor.style cũ). */
export function toggleTextStyle(obj: FabricObject, styleName: string): void {
  const t = asText(obj)
  switch (styleName) {
    case 'fontWeight':
      t.set('fontWeight', t.fontWeight === 'bold' ? '' : 'bold')
      break
    case 'fontStyle':
      t.set('fontStyle', t.fontStyle === 'italic' ? '' : 'italic')
      break
    case 'underline':
      t.set('underline', !t.underline)
      break
    case 'overline':
      t.set('overline', !t.overline)
      break
    case 'lineall': {
      const on = !(t.underline && t.overline)
      t.set('underline', on)
      t.set('overline', on)
      break
    }
    case 'linethrough':
      t.set('linethrough', !t.linethrough)
      break
    case 'uppercase':
      if (t.text) t.set('text', t.text.toUpperCase())
      break
    case 'lowercase':
      if (t.text) t.set('text', t.text.toLowerCase())
      break
  }
  commit(t)
}

export function setTextAlign(obj: FabricObject, value: string): void {
  const t = asText(obj)
  t.set('textAlign', value)
  commit(t)
}

export function setTextField(obj: FabricObject, field: string, value: number | string): void {
  const t = asText(obj)
  t.set(field, value)
  commit(t)
}

type WithFromId = FabricObject & { id?: string; fromId?: string }

/** Xóa text + object con liên kết fromId (ElementText.remove cũ). */
export function removeTextWithLinked(obj: FabricObject): void {
  const canvas = obj.canvas
  if (!canvas) return
  const id = (obj as WithFromId).id
  if (id) {
    const linked = canvas.getObjects().filter((o) => (o as WithFromId).fromId === id)
    for (const t of linked) canvas.remove(t)
  }
  canvas.remove(obj)
  canvas.discardActiveObject()
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}
