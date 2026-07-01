/**
 * Zoom & Pan cho canvas — port từ `zoom()` (functionHeader.js) và phần pan/`initWheel`
 * trong setup() của Editor.vue cũ.
 *
 * - Zoom: Shift + cuộn chuột, hoặc gọi zoomBy/setZoom (nút Header).
 * - Pan : cuộn 2 ngón (trackpad), chuột giữa / Alt+chuột trái / Space+chuột trái khi zoom>1,
 *         và vuốt 1 ngón trên vùng trống (cảm ứng).
 */
import { Point } from '@/core/fabric/fabricAdapter'
import type { Canvas } from '@/core/fabric/fabricAdapter'

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 15
const ZOOM_STEP = 0.05

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export interface ZoomPanController {
  zoomBy(delta: number): void
  setZoom(value: number): void
  resetZoom(): void
  getZoom(): number
  teardown(): void
}

export function setupZoomPan(
  canvas: Canvas,
  onZoomChange?: (zoom: number) => void,
): ZoomPanController {
  const applyZoom = (value: number): void => {
    const z = clamp(value, MIN_ZOOM, MAX_ZOOM)
    const center = canvas.getCenterPoint()
    canvas.zoomToPoint(center, z)
    canvas.requestRenderAll()
    onZoomChange?.(z)
  }

  const zoomBy = (delta: number): void => applyZoom(canvas.getZoom() + delta)

  // ---- Wheel: shift = zoom, còn lại = pan ----
  const onWheel = (opt: { e: WheelEvent }): void => {
    const e = opt.e
    if (e.shiftKey) {
      if (e.deltaY === 0) return
      zoomBy(e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP)
      e.preventDefault()
      e.stopPropagation()
      return
    }
    // Bỏ qua pinch-zoom của trackpad (ctrl/meta + wheel)
    if (e.ctrlKey || e.metaKey) return
    if (Math.abs(e.deltaX) < 1e-6 && Math.abs(e.deltaY) < 1e-6) return
    canvas.relativePan(new Point(-e.deltaX, -e.deltaY))
    canvas.requestRenderAll()
    e.preventDefault()
    e.stopPropagation()
  }
  canvas.on('mouse:wheel', onWheel)

  // ---- Pan bằng chuột (chỉ khi đã zoom > 1) ----
  let isPanning = false
  let lastPosX = 0
  let lastPosY = 0
  let spaceForPan = false
  const canPanViewport = (): boolean => canvas.getZoom() > 1

  const isTypingTarget = (target: EventTarget | null): boolean => {
    const el = target as HTMLElement | null
    if (!el) return false
    const tag = el.tagName?.toLowerCase()
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
    return Boolean(el.isContentEditable)
  }

  const endPan = (): void => {
    if (!isPanning) return
    isPanning = false
    canvas.selection = true
    canvas.skipTargetFind = false
    window.removeEventListener('mouseup', endPan)
    const showGrab = spaceForPan && canPanViewport()
    canvas.defaultCursor = showGrab ? 'grab' : 'default'
    canvas.setCursor(showGrab ? 'grab' : 'default')
    canvas.requestRenderAll()
  }

  const startPan = (e: MouseEvent): void => {
    isPanning = true
    lastPosX = e.clientX
    lastPosY = e.clientY
    canvas.selection = false
    canvas.skipTargetFind = true
    canvas.defaultCursor = 'grabbing'
    canvas.setCursor('grabbing')
    window.addEventListener('mouseup', endPan)
    e.preventDefault()
    e.stopPropagation()
  }

  const onMouseDown = (opt: { e: Event }): void => {
    if (!canPanViewport()) return
    const e = opt.e as MouseEvent
    if (typeof e.button !== 'number') return
    if (e.button === 1 || (e.button === 0 && (spaceForPan || e.altKey))) {
      startPan(e)
    }
  }

  const onMouseMove = (opt: { e: Event }): void => {
    if (!isPanning) return
    const e = opt.e as MouseEvent
    canvas.relativePan(new Point(e.clientX - lastPosX, e.clientY - lastPosY))
    lastPosX = e.clientX
    lastPosY = e.clientY
    canvas.requestRenderAll()
  }

  canvas.on('mouse:down', onMouseDown)
  canvas.on('mouse:move', onMouseMove)
  canvas.on('mouse:up', endPan)

  // ---- Space để bật chế độ "grab" ----
  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.code !== 'Space' && e.key !== ' ') return
    if (!canPanViewport() || isTypingTarget(e.target)) return
    spaceForPan = true
    e.preventDefault()
    if (!isPanning) {
      canvas.defaultCursor = 'grab'
      canvas.setCursor('grab')
    }
  }
  const onKeyUp = (e: KeyboardEvent): void => {
    if (e.code !== 'Space' && e.key !== ' ') return
    spaceForPan = false
    if (!isPanning) {
      canvas.defaultCursor = 'default'
      canvas.setCursor('default')
    }
  }
  document.addEventListener('keydown', onKeyDown)
  document.addEventListener('keyup', onKeyUp)

  const teardown = (): void => {
    canvas.off('mouse:wheel', onWheel)
    canvas.off('mouse:down', onMouseDown)
    canvas.off('mouse:move', onMouseMove)
    canvas.off('mouse:up', endPan)
    document.removeEventListener('keydown', onKeyDown)
    document.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('mouseup', endPan)
  }

  return {
    zoomBy,
    setZoom: applyZoom,
    resetZoom: () => applyZoom(1),
    getZoom: () => canvas.getZoom(),
    teardown,
  }
}
