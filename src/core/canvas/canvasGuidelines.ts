/**
 * Snap guidelines — port `lib/aligning.guidelines.js` (cũ) sang Fabric 7.
 *
 * Lưu ý: KHÔNG dùng `fabric/extensions` (AligningGuidelines) vì barrel của nó kéo theo
 * `westures` (gesture, không cần) làm vỡ bundle. Port thủ công nhẹ và đủ dùng.
 *
 * Khác biệt Fabric 7:
 * - getBoundingRect() trả toạ độ canvas-space (không nhân zoom) -> bỏ phép chia vpt cũ.
 * - Vẽ trực tiếp trên contextTop, clear ở before:render, vẽ lại ở after:render.
 */
import { Point } from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'

interface VLine {
  x: number
  y1: number
  y2: number
}
interface HLine {
  y: number
  x1: number
  x2: number
}

export function setupGuidelines(canvas: Canvas): () => void {
  const offset = 5
  const margin = 4
  const lineWidth = 1
  const color = 'rgb(0,255,0)'

  let vpt = canvas.viewportTransform
  let zoom = 1
  const vLines: VLine[] = []
  const hLines: HLine[] = []

  const ctx = (): CanvasRenderingContext2D | null => canvas.getSelectionContext()

  const drawLine = (x1: number, y1: number, x2: number, y2: number): void => {
    const c = ctx()
    if (!c) return
    c.save()
    c.lineWidth = lineWidth
    c.strokeStyle = color
    c.beginPath()
    c.moveTo((x1 + vpt[4]) * zoom, (y1 + vpt[5]) * zoom)
    c.lineTo((x2 + vpt[4]) * zoom, (y2 + vpt[5]) * zoom)
    c.stroke()
    c.restore()
  }

  const inRange = (a: number, b: number): boolean => Math.abs(Math.round(a) - Math.round(b)) <= margin

  const onMouseDown = (): void => {
    vpt = canvas.viewportTransform
    zoom = canvas.getZoom()
  }

  const onMoving = (e: { target?: FabricObject }): void => {
    const active = e.target
    if (!active || !(canvas as Canvas & { _currentTransform?: unknown })._currentTransform) return

    const aCenter = active.getCenterPoint()
    const aLeft = aCenter.x
    const aTop = aCenter.y
    const aRect = active.getBoundingRect()
    const aW = aRect.width
    const aH = aRect.height

    let vIn = false
    let hIn = false
    const objects = canvas.getObjects()

    for (let i = objects.length; i--; ) {
      const o = objects[i]
      if (o === active || o.visible === false) continue

      const oc = o.getCenterPoint()
      const oLeft = oc.x
      const oTop = oc.y
      const oRect = o.getBoundingRect()
      const oW = oRect.width
      const oH = oRect.height

      const yTop = oTop < aTop ? oTop - oH / 2 - offset : oTop + oH / 2 + offset
      const yBot = aTop > oTop ? aTop + aH / 2 + offset : aTop - aH / 2 - offset
      const xLeft = oLeft < aLeft ? oLeft - oW / 2 - offset : oLeft + oW / 2 + offset
      const xRight = aLeft > oLeft ? aLeft + aW / 2 + offset : aLeft - aW / 2 - offset

      // Vertical: center / left / right
      if (inRange(oLeft, aLeft)) {
        vIn = true
        vLines.push({ x: oLeft, y1: yTop, y2: yBot })
        active.setPositionByOrigin(new Point(oLeft, aTop), 'center', 'center')
      }
      if (inRange(oLeft - oW / 2, aLeft - aW / 2)) {
        vIn = true
        vLines.push({ x: oLeft - oW / 2, y1: yTop, y2: yBot })
        active.setPositionByOrigin(new Point(oLeft - oW / 2 + aW / 2, aTop), 'center', 'center')
      }
      if (inRange(oLeft + oW / 2, aLeft + aW / 2)) {
        vIn = true
        vLines.push({ x: oLeft + oW / 2, y1: yTop, y2: yBot })
        active.setPositionByOrigin(new Point(oLeft + oW / 2 - aW / 2, aTop), 'center', 'center')
      }

      // Horizontal: middle / top / bottom
      if (inRange(oTop, aTop)) {
        hIn = true
        hLines.push({ y: oTop, x1: xLeft, x2: xRight })
        active.setPositionByOrigin(new Point(aLeft, oTop), 'center', 'center')
      }
      if (inRange(oTop - oH / 2, aTop - aH / 2)) {
        hIn = true
        hLines.push({ y: oTop - oH / 2, x1: xLeft, x2: xRight })
        active.setPositionByOrigin(new Point(aLeft, oTop - oH / 2 + aH / 2), 'center', 'center')
      }
      if (inRange(oTop + oH / 2, aTop + aH / 2)) {
        hIn = true
        hLines.push({ y: oTop + oH / 2, x1: xLeft, x2: xRight })
        active.setPositionByOrigin(new Point(aLeft, oTop + oH / 2 - aH / 2), 'center', 'center')
      }
    }

    if (!hIn) hLines.length = 0
    if (!vIn) vLines.length = 0
  }

  const onBeforeRender = (): void => {
    if (canvas.contextTop) canvas.clearContext(canvas.contextTop)
  }

  const onAfterRender = (): void => {
    for (let i = vLines.length; i--; ) {
      const l = vLines[i]
      drawLine(l.x + 0.5, Math.min(l.y1, l.y2), l.x + 0.5, Math.max(l.y1, l.y2))
    }
    for (let i = hLines.length; i--; ) {
      const l = hLines[i]
      drawLine(Math.min(l.x1, l.x2), l.y + 0.5, Math.max(l.x1, l.x2), l.y + 0.5)
    }
    vLines.length = 0
    hLines.length = 0
  }

  const onMouseUp = (): void => {
    vLines.length = 0
    hLines.length = 0
    canvas.requestRenderAll()
  }

  canvas.on('mouse:down', onMouseDown)
  canvas.on('object:moving', onMoving)
  canvas.on('before:render', onBeforeRender)
  canvas.on('after:render', onAfterRender)
  canvas.on('mouse:up', onMouseUp)

  return () => {
    canvas.off('mouse:down', onMouseDown)
    canvas.off('object:moving', onMoving)
    canvas.off('before:render', onBeforeRender)
    canvas.off('after:render', onAfterRender)
    canvas.off('mouse:up', onMouseUp)
  }
}
