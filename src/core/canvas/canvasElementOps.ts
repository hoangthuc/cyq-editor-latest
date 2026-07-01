/**
 * Thao tác element trên canvas — port từ `elementor.js` (cũ) sang API Fabric 7.
 *
 * Khác biệt Fabric 7 chính:
 * - Stacking: bringForward/sendBackwards/... -> bringObjectForward/sendObjectBackwards/
 *   bringObjectToFront/sendObjectToBack/moveObjectTo.
 * - Center: viewportCenterH/V -> canvas.viewportCenterObjectH/V(obj).
 * - clone(cb) -> clone() trả Promise; toggle() -> set thủ công.
 * - toGroup()/toActiveSelection() đã bị bỏ -> tự dựng Group/ActiveSelection.
 *
 * Sau mỗi thao tác fire 'object:modified' để history (canvasHistory) ghi nhận.
 */
import { ActiveSelection, Group, Point } from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import { CUSTOM_FABRIC_PROPS } from '@/core/fabric/fabricTypes'
import { generateTypeId } from './canvasObjectId'

type WithId = FabricObject & { id?: string }
type CanvasWithClipboard = Canvas & { _clipboard?: FabricObject | null }

export type AlignValue = 'left' | 'right' | 'top' | 'bottom' | 'center' | 'middle'
export type LayerValue = 'up' | 'down' | 'top' | 'bottom'
export type FlipValue = 'flipX' | 'flipY' | '45' | '-45'

function commit(canvas: Canvas, _target?: FabricObject): void {
  // History lắng nghe 'object:modified' (không cần payload) để ghi snapshot.
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

/** Căn object theo cạnh/giữa khung (elementor.align cũ). */
export function align(obj: FabricObject, value: AlignValue): void {
  const canvas = obj.canvas
  if (!canvas) return
  const zoom = canvas.getZoom()
  const pos = 10
  const width = canvas.getWidth() / zoom
  const height = canvas.getHeight() / zoom
  const center = obj.getCenterPoint()
  switch (value) {
    case 'left':
      obj.setPositionByOrigin(new Point(pos, center.y), 'left', 'center')
      break
    case 'right':
      obj.setPositionByOrigin(new Point(width - pos, center.y), 'right', 'center')
      break
    case 'top':
      obj.setPositionByOrigin(new Point(center.x, pos), 'center', 'top')
      break
    case 'bottom':
      obj.setPositionByOrigin(new Point(center.x, height - pos), 'center', 'bottom')
      break
    case 'center':
      obj.setPositionByOrigin(new Point(width / 2, center.y), 'center', 'center')
      break
    case 'middle':
      obj.setPositionByOrigin(new Point(center.x, height / 2), 'center', 'center')
      break
  }
  obj.setCoords()
  commit(canvas, obj)
}

/** Đổi thứ tự layer (elementor.layer cũ). */
export function layer(obj: FabricObject, type: LayerValue): void {
  const canvas = obj.canvas
  if (!canvas) return
  switch (type) {
    case 'up':
      canvas.bringObjectForward(obj)
      break
    case 'down':
      canvas.sendObjectBackwards(obj)
      break
    case 'top':
      canvas.bringObjectToFront(obj)
      break
    case 'bottom':
      canvas.sendObjectToBack(obj)
      break
  }
  commit(canvas, obj)
}

/** Lật / xoay 45° (elementor.flip cũ). */
export function flip(obj: FabricObject, type: FlipValue): void {
  const canvas = obj.canvas
  if (!canvas) return
  if (type === 'flipX') obj.set('flipX', !obj.flipX)
  else if (type === 'flipY') obj.set('flipY', !obj.flipY)
  else obj.rotate((obj.angle + Number(type)) % 360)
  obj.setCoords()
  commit(canvas, obj)
}

/** Đổi độ mờ (0..100) (elementor.opacity cũ). */
export function opacity(obj: FabricObject, value: number): void {
  const canvas = obj.canvas
  if (!canvas) return
  obj.set('opacity', value / 100)
  commit(canvas, obj)
}

/** Bật/tắt khoá di chuyển + scale (elementor.lock cũ). */
export function toggleLock(obj: FabricObject): boolean {
  const canvas = obj.canvas
  if (!canvas) return false
  const locked = !obj.lockMovementX
  obj.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockRotation: locked,
  })
  commit(canvas, obj)
  return locked
}

/** Xoá object (elementor.remove cũ). */
export function remove(obj: FabricObject): void {
  const canvas = obj.canvas
  if (!canvas) return
  canvas.remove(obj)
  canvas.discardActiveObject()
  commit(canvas)
}

/** Nhân bản object (elementor.clone cũ) — Fabric 7 clone() trả Promise. */
export async function clone(obj: FabricObject): Promise<FabricObject> {
  const canvas = obj.canvas as Canvas
  const cloned = (await obj.clone([...CUSTOM_FABRIC_PROPS])) as WithId
  canvas.discardActiveObject()
  cloned.set({
    id: generateTypeId(cloned.type),
    left: (cloned.left ?? 0) + (cloned.width ?? 0) * (cloned.scaleX ?? 1) * 0.5,
    evented: true,
  })
  canvas.add(cloned)
  canvas.setActiveObject(cloned)
  commit(canvas, cloned)
  return cloned
}

/** Nudge 1px theo hướng (elementor.nudgeObject cũ). */
export function nudge(obj: FabricObject, dir: 'left' | 'right' | 'up' | 'down'): void {
  const canvas = obj.canvas
  if (!canvas) return
  const zoom = canvas.getZoom()
  const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0
  const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0
  obj.set({ left: (obj.left ?? 0) + dx / zoom, top: (obj.top ?? 0) + dy / zoom })
  obj.setCoords()
  commit(canvas, obj)
}

/** Gộp nhóm từ ActiveSelection (mergeGroup cũ) — Fabric 7 dựng Group thủ công. */
export function group(canvas: Canvas): void {
  const active = canvas.getActiveObject()
  if (!active || active.type !== 'activeselection') return
  const objects = (active as ActiveSelection).getObjects()
  if (objects.length < 2) return
  canvas.discardActiveObject()
  const grp = new Group(objects)
  canvas.remove(...objects)
  canvas.add(grp)
  canvas.setActiveObject(grp)
  commit(canvas, grp)
}

/** Tách nhóm (ungroup cũ) — Fabric 7 dùng removeAll() để khôi phục toạ độ tuyệt đối. */
export function ungroup(canvas: Canvas): void {
  const active = canvas.getActiveObject()
  if (!active || active.type !== 'group') return
  const grp = active as Group
  const objects = grp.removeAll() as FabricObject[]
  canvas.remove(grp)
  objects.forEach((o) => canvas.add(o))
  const sel = new ActiveSelection(objects, { canvas })
  canvas.setActiveObject(sel)
  commit(canvas)
}

/** Copy object đang chọn vào clipboard nội bộ (elementor.Copy cũ). */
export async function copy(canvas: Canvas): Promise<void> {
  const obj = canvas.getActiveObject()
  if (!obj) return
  ;(canvas as CanvasWithClipboard)._clipboard = (await obj.clone([
    ...CUSTOM_FABRIC_PROPS,
  ])) as FabricObject
}

/** Paste từ clipboard nội bộ (elementor.Paste cũ, rút gọn). */
export async function paste(canvas: Canvas): Promise<void> {
  const clipboard = (canvas as CanvasWithClipboard)._clipboard
  if (!clipboard) return
  const cloned = (await clipboard.clone([...CUSTOM_FABRIC_PROPS])) as WithId & {
    forEachObject?: (cb: (o: WithId) => void) => void
  }
  canvas.discardActiveObject()
  const pasted: FabricObject[] = []
  const reset = (o: WithId): void => {
    o.id = generateTypeId(o.type || 'default')
    o.set({ left: (o.left ?? 0) + 15, top: (o.top ?? 0) + 15, evented: true })
  }
  if (cloned.type === 'activeselection' && cloned.forEachObject) {
    ;(cloned as unknown as { canvas: Canvas }).canvas = canvas
    cloned.forEachObject((o) => {
      reset(o)
      canvas.add(o)
      pasted.push(o)
    })
  } else {
    reset(cloned)
    canvas.add(cloned)
    pasted.push(cloned)
  }
  if (pasted.length > 1) {
    canvas.setActiveObject(new ActiveSelection(pasted, { canvas }))
  } else if (pasted[0]) {
    canvas.setActiveObject(pasted[0])
  }
  commit(canvas)
}

export { Point }
