import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { Canvas } from '@/core/fabric/fabricAdapter'
import type { ZoomPanController } from '@/core/canvas/canvasZoomPan'
import type { CanvasHistory } from '@/core/canvas/canvasHistory'

/**
 * Store giữ tham chiếu canvas Fabric + zoom + history (undo/redo).
 * Thay cho `globalData.canvas` + zoom + mementoConfig rời rạc trong source cũ.
 *
 * Dùng shallowRef cho canvas/controller/history để Vue KHÔNG bọc proxy reactive lên
 * instance Fabric. Trạng thái selection tách sang `useSelectionStore`.
 */
export const useEditorStore = defineStore('editor', () => {
  const canvas = shallowRef<Canvas | null>(null)
  const zoomPan = shallowRef<ZoomPanController | null>(null)
  const history = shallowRef<CanvasHistory | null>(null)
  const zoom = ref(1)
  const canUndo = ref(false)
  const canRedo = ref(false)

  function syncHistory(): void {
    canUndo.value = history.value?.canUndo() ?? false
    canRedo.value = history.value?.canRedo() ?? false
  }

  function attach(instance: Canvas, controller: ZoomPanController, hist: CanvasHistory): void {
    canvas.value = instance
    zoomPan.value = controller
    history.value = hist
    zoom.value = instance.getZoom()
    syncHistory()
  }

  function detach(): void {
    canvas.value = null
    zoomPan.value = null
    history.value = null
    zoom.value = 1
    canUndo.value = false
    canRedo.value = false
  }

  function undo(): void {
    void history.value?.undo()
  }
  function redo(): void {
    void history.value?.redo()
  }

  function onZoomChanged(value: number): void {
    zoom.value = value
  }

  function zoomIn(): void {
    zoomPan.value?.zoomBy(0.1)
  }

  function zoomOut(): void {
    zoomPan.value?.zoomBy(-0.1)
  }

  function resetZoom(): void {
    zoomPan.value?.resetZoom()
  }

  return {
    canvas,
    zoomPan,
    history,
    zoom,
    canUndo,
    canRedo,
    syncHistory,
    attach,
    detach,
    onZoomChanged,
    zoomIn,
    zoomOut,
    resetZoom,
    undo,
    redo,
  }
})
