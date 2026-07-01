/**
 * Thu thập màu fill từ group/object — port getColor() từ function.js cũ.
 */
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import type { Group } from '@/core/fabric/fabricAdapter'

type Fillable = FabricObject & { fill?: unknown; getObjects?: () => FabricObject[] }

export function collectFillColors(objs: FabricObject[]): string[] {
  const colors: string[] = []
  for (const item of objs) {
    const o = item as Fillable
    if (o.fill && typeof o.fill === 'string') colors.push(o.fill)
    if (o.type === 'group' && o.getObjects) {
      colors.push(...collectFillColors(o.getObjects()))
    }
  }
  return [...new Set(colors)]
}

export function fillColorOnObject(
  obj: FabricObject,
  color: string,
  oldColor: string | null,
): string[] {
  const canvas = obj.canvas
  if (!canvas) return []
  if (obj.type !== 'group') {
    obj.set('fill', color)
    canvas.fire('object:modified')
    return [color]
  }
  const grp = obj as Group
  fillColorInGroup(grp, oldColor, color)
  canvas.fire('object:modified')
  return collectFillColors(grp.getObjects())
}

function fillColorInGroup(obj: Group, oldColor: string | null, color: string): void {
  for (const item of obj.getObjects()) {
    const o = item as Fillable
    if (!oldColor || o.fill === oldColor) o.set('fill', color)
    if (o.type === 'group' && o.getObjects) {
      fillColorInGroup(o as Group, oldColor, color)
    }
  }
}
