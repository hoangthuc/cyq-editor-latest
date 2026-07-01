import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import type { LayerItem } from '@/shared/types/editor'
import { layer as layerOp, remove as removeOp, toggleLock } from '@/core/canvas/canvasElementOps'

type WithMeta = FabricObject & {
  id?: string
  name?: string
  objectType?: string | null
  pageId?: string | null
}

/**
 * Store layers — danh sách layer suy ra từ canvas objects (Layer.vue cũ) + thao tác
 * show/hide, lock, delete, rename, reorder, active. Loại bỏ object product/product-area.
 */
export const useLayersStore = defineStore('layers', () => {
  const layers = ref<LayerItem[]>([])

  function find(canvas: Canvas | null, id: string): WithMeta | null {
    if (!canvas) return null
    return (canvas.getObjects() as WithMeta[]).find((o) => o.id === id) ?? null
  }

  function isLayerObject(obj: WithMeta): boolean {
    return obj.objectType !== 'product' && obj.objectType !== 'product-area' && !!obj.id
  }

  /** Đồng bộ list từ canvas (layer trên cùng hiển thị đầu). Lọc theo pageId nếu có (Layer.vue cũ). */
  function refresh(canvas: Canvas | null, pageId?: string | null): void {
    if (!canvas) {
      layers.value = []
      return
    }
    const objs = canvas.getObjects() as WithMeta[]
    layers.value = objs
      .filter(isLayerObject)
      .filter((o) => {
        if (!pageId) return true
        if (o.pageId === undefined || o.pageId === null) return true
        return o.pageId === pageId
      })
      .map((o) => ({
        id: o.id as string,
        name: o.name || o.type || 'object',
        type: o.type ?? 'object',
        visible: o.visible !== false,
        locked: o.lockMovementX === true,
      }))
      .reverse()
  }

  function toggleVisible(canvas: Canvas | null, id: string): void {
    const obj = find(canvas, id)
    if (!obj || !canvas) return
    obj.set('visible', !(obj.visible !== false))
    canvas.fire('object:modified')
    canvas.requestRenderAll()
    refresh(canvas)
  }

  function toggleLockLayer(canvas: Canvas | null, id: string): void {
    const obj = find(canvas, id)
    if (!obj) return
    toggleLock(obj)
    refresh(canvas)
  }

  function removeLayer(canvas: Canvas | null, id: string): void {
    const obj = find(canvas, id)
    if (!obj) return
    removeOp(obj)
    refresh(canvas)
  }

  function rename(canvas: Canvas | null, id: string, name: string): void {
    const obj = find(canvas, id)
    if (!obj) return
    obj.set('name', name)
  }

  function move(canvas: Canvas | null, id: string, dir: 'up' | 'down'): void {
    const obj = find(canvas, id)
    if (!obj) return
    layerOp(obj, dir)
    refresh(canvas)
  }

  function reorder(canvas: Canvas | null, id: string, displayIndex: number): void {
    if (!canvas) return
    const objects = canvas.getObjects() as WithMeta[]
    const layerObjects = objects.filter(isLayerObject)
    const currentDisplayIds = layerObjects
      .map((o) => o.id as string)
      .reverse()
    const fromIndex = currentDisplayIds.indexOf(id)
    if (fromIndex < 0 || fromIndex === displayIndex) return

    const nextDisplayIds = currentDisplayIds.slice()
    const [movedId] = nextDisplayIds.splice(fromIndex, 1)
    nextDisplayIds.splice(displayIndex, 0, movedId)

    const objectById = new Map(layerObjects.map((o) => [o.id as string, o]))
    const targetIndexes = objects
      .map((obj, index) => (isLayerObject(obj) ? index : -1))
      .filter((index) => index >= 0)

    nextDisplayIds
      .slice()
      .reverse()
      .forEach((layerId, index) => {
        const obj = objectById.get(layerId)
        const targetIndex = targetIndexes[index]
        if (obj && targetIndex !== undefined) canvas.moveObjectTo(obj, targetIndex)
      })

    canvas.fire('object:modified')
    canvas.requestRenderAll()
    refresh(canvas)
  }

  function setActive(canvas: Canvas | null, id: string): void {
    const obj = find(canvas, id)
    if (!obj || !canvas) return
    canvas.setActiveObject(obj)
    canvas.requestRenderAll()
  }

  function reset(): void {
    layers.value = []
  }

  return {
    layers,
    refresh,
    toggleVisible,
    toggleLockLayer,
    removeLayer,
    rename,
    move,
    reorder,
    setActive,
    reset,
  }
})
