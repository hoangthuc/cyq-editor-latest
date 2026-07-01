/**
 * Thao tác background canvas — port Default.vue + ElementPhoto.makeitbackground.
 */
import { FabricImage } from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import { findProductRect } from './canvasObjects'

type BgImage = FabricImage & {
  scaleX?: number
  top?: number
  left?: number
  width?: number
  height?: number
  toDataURL?: (opts?: object) => string
}

export interface BackgroundState {
  color: string | null
  imageUrl: string
  scale: number
  top: number
  left: number
}

const TRANSPARENT = '/assets/images/transparent.svg'

export function readBackgroundState(canvas: Canvas): BackgroundState {
  const bg = canvas.backgroundImage as BgImage | undefined
  const center = canvas.getCenterPoint()
  let color: string | null = null
  const raw = canvas.backgroundColor
  if (raw && raw !== 'transparent' && typeof raw === 'string') color = raw

  let imageUrl = TRANSPARENT
  if (bg) {
    try {
      imageUrl = bg.toDataURL?.() ?? TRANSPARENT
    } catch {
      imageUrl = TRANSPARENT
    }
  }

  return {
    color,
    imageUrl,
    scale: bg?.scaleX ? Number(parseFloat(String(bg.scaleX)).toFixed(2)) : 1,
    top: bg?.top ?? center.y,
    left: bg?.left ?? center.x,
  }
}

export function setBackgroundScale(canvas: Canvas, scale: number): void {
  const bg = canvas.backgroundImage as BgImage | undefined
  if (!bg) return
  const w = canvas.getWidth()
  const h = canvas.getHeight()
  bg.scaleToWidth(w * scale)
  bg.scaleToHeight(h * scale)
  canvas.requestRenderAll()
}

export function setBackgroundPosition(canvas: Canvas, top: number, left: number): void {
  const bg = canvas.backgroundImage as BgImage | undefined
  if (!bg) return
  bg.set({ top, left })
  canvas.requestRenderAll()
}

/** Đặt ảnh đang chọn làm background (ElementPhoto.makeitbackground). */
export function makeImageBackground(canvas: Canvas, obj: FabricObject): void {
  if (obj.type !== 'image') return
  const rect = findProductRect(canvas)
  const width = rect ? rect.getScaledWidth() : canvas.getWidth()
  const height = rect ? rect.getScaledHeight() : canvas.getHeight()
  const img = obj as FabricImage & { width?: number; height?: number }
  const ow = img.width || 1
  const oh = img.height || 1
  const backgroundScale = Math.max(width / ow, height / oh)
  const top = rect ? (rect.top ?? 0) + (rect.height ?? 0) / 2 : canvas.getCenterPoint().y
  const left = rect ? (rect.left ?? 0) + (rect.width ?? 0) / 2 : canvas.getCenterPoint().x

  delete (canvas as Canvas & { backgroundGradient?: unknown }).backgroundGradient
  canvas.backgroundColor = ''
  const clone = img as FabricImage
  clone.set({
    top,
    left,
    originX: 'center',
    originY: 'center',
    scaleX: backgroundScale,
    scaleY: backgroundScale,
  })
  canvas.backgroundImage = clone
  canvas.remove(obj)
  canvas.discardActiveObject()

  const hidden = canvas.getObjects().find(
    (o) => o.type === 'image' && o.selectable === false,
  )
  if (hidden) hidden.set('visible', false)

  canvas.fire('object:modified')
  canvas.requestRenderAll()
}
