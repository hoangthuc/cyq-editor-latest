/**
 * Layer helpers — port bringForwardSkip / sendBackwardsSkip từ elementor.js.
 * Bỏ qua object con có fromId khi đổi z-index.
 */
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'

type WithFromId = FabricObject & { fromId?: string }

export function bringForwardSkip(obj: FabricObject): void {
  const canvas = obj.canvas as Canvas | undefined
  if (!canvas) return
  const objects = canvas.getObjects()
  let index = objects.indexOf(obj) + 1
  while (objects[index] && (objects[index] as WithFromId).fromId) {
    index++
    canvas.bringObjectForward(obj)
  }
  canvas.bringObjectForward(obj)
  index++
  if (objects[index] && (objects[index] as WithFromId).fromId) {
    canvas.bringObjectForward(obj)
  }
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

export function sendBackwardsSkip(obj: FabricObject): void {
  const canvas = obj.canvas as Canvas | undefined
  if (!canvas) return
  const objects = canvas.getObjects()
  let index = objects.indexOf(obj) - 1
  while (objects[index] && (objects[index] as WithFromId).fromId) {
    index--
    canvas.sendObjectBackwards(obj)
  }
  canvas.sendObjectBackwards(obj)
  index--
  while (objects[index] && (objects[index] as WithFromId).fromId) {
    index--
    canvas.sendObjectBackwards(obj)
  }
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

/** Layer cho path — dùng skip khi up/down, bringToFront/sendToBack khi top/bottom. */
export function layerPath(
  obj: FabricObject,
  type: 'up' | 'down' | 'top' | 'bottom',
): void {
  const canvas = obj.canvas as Canvas | undefined
  if (!canvas) return
  switch (type) {
    case 'up':
      bringForwardSkip(obj)
      return
    case 'down':
      sendBackwardsSkip(obj)
      return
    case 'top':
      canvas.bringObjectToFront(obj)
      break
    case 'bottom':
      canvas.sendObjectToBack(obj)
      break
  }
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}
