<template>
  <!-- Tương đương #Kcontent (top 50px = 40px head + 10px gap, left 110px) -->
  <div
    id="Kcontent"
    ref="containerEl"
    class="absolute top-[84px] right-0 bottom-[calc(56px+env(safe-area-inset-bottom,0px))] left-0 z-[8] touch-none overflow-hidden bg-editor-canvas-bg md:top-[40px] md:bottom-0 md:left-[110px] md:h-[calc(100vh-40px)] md:w-[calc(100%-110px)] md:touch-auto"
    data-off="Kcontent"
    @click="onClickOutside"
  >
    <div
      v-if="templateStore.loading || canvasLoading"
      class="absolute inset-0 z-30 flex items-center justify-center bg-shell-bg/40 backdrop-blur-[1px]"
    >
      <div class="rounded-xl bg-panel-bg/95 px-6 py-5 panel-shadow ring-1 ring-panel-border">
        <LoadingSpinner :message="`${t('editor.loading')}…`" />
      </div>
    </div>
    <!-- Menu công cụ tạm thời để kiểm thử add/select/move/scale/rotate. -->
    <CanvasDevToolbar @action="onDevToolbarAction" />

    <canvas ref="canvasEl" />
    <input
      ref="importInputEl"
      type="file"
      accept=".json,.svg,application/json,image/svg+xml"
      class="hidden"
      @change="onImportFile"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { usePanelsStore } from '@/shared/stores/panels'
import { useEditorStore } from '@/shared/stores/editor'
import { useSelectionStore } from '@/shared/stores/selection'
import { useLayersStore } from '@/shared/stores/layers'
import { usePagesStore } from '@/shared/stores/pages'
import { usePreviewStore } from '@/shared/stores/preview'
import { useTemplateStore } from '@/shared/stores/template'
import { useUiStore } from '@/shared/stores/ui'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import {
  IText,
  Rect,
  Circle,
  elementPanelFor,
} from '@/core/fabric/fabricAdapter'
import type { Canvas } from '@/core/fabric/fabricAdapter'
import { createEditorCanvas } from '@/core/canvas/createCanvas'
import { getNewObjectCenter, importLayersFromFile } from '@/core/canvas/canvasObjects'
import { bindCanvasEvents } from '@/core/canvas/canvasEvents'
import { setupZoomPan } from '@/core/canvas/canvasZoomPan'
import { setupKeyboard } from '@/core/canvas/canvasKeyboard'
import { setupGuidelines } from '@/core/canvas/canvasGuidelines'
import { CanvasHistory } from '@/core/canvas/canvasHistory'
import { serializeCanvasToString } from '@/core/canvas/canvasSerialization'
import { exportCanvasPng } from '@/core/export/exportPng'
import { downloadText } from '@/core/export/exportShared'
import CanvasDevToolbar, { type DevToolbarAction } from '@/shared/components/CanvasDevToolbar.vue'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'

const panels = usePanelsStore()
const editor = useEditorStore()
const selection = useSelectionStore()
const layers = useLayersStore()
const pagesStore = usePagesStore()
const session = useSessionStore()
const preview = usePreviewStore()
const templateStore = useTemplateStore()
const ui = useUiStore()
const { loading: uiLoading } = storeToRefs(ui)
const { t } = useI18n()

const canvasLoading = computed(
  () => uiLoading.value.active && uiLoading.value.scope === 'canvas',
)

const containerEl = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const importInputEl = ref<HTMLInputElement | null>(null)

let canvas: Canvas | null = null
let history: CanvasHistory | null = null
let teardownEvents: (() => void) | null = null
let teardownZoomPan: (() => void) | null = null
let teardownKeyboard: (() => void) | null = null
let teardownGuidelines: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  const container = containerEl.value
  const el = canvasEl.value
  if (!container || !el) return

  canvas = createEditorCanvas(el, {
    width: container.clientWidth,
    height: container.clientHeight,
  })

  const zoomPan = setupZoomPan(canvas, (z) => editor.onZoomChanged(z))
  teardownZoomPan = zoomPan.teardown

  teardownEvents = bindCanvasEvents(canvas, {
    onSelectionChange: (info) => {
      selection.set(info)
      panels.setElement(elementPanelFor(info.type))
    },
    onSelectionCleared: () => {
      selection.clear()
      // Giữ tool panel mở khi bỏ chọn canvas (giống longrun onObjectCleared).
      panels.setElement('Default')
    },
    onChange: () => layers.refresh(canvas, pagesStore.currentId),
    getCurrentPageId: () => pagesStore.currentId,
    shouldRestackProductMockup: () => session.type === 'editProduct',
  })

  canvas.on('mouse:up', () => {
    if (!canvas?.getActiveObject()) {
      panels.setElement('Default')
    }
  })

  panels.setElement('Default')

  history = new CanvasHistory(canvas, () => {
    editor.syncHistory()
    layers.refresh(canvas, pagesStore.currentId)
  })
  teardownGuidelines = setupGuidelines(canvas)
  teardownKeyboard = setupKeyboard(canvas, {
    undo: () => editor.undo(),
    redo: () => editor.redo(),
  })
  editor.attach(canvas, zoomPan, history)

  // Giữ canvas khớp kích thước container khi resize (thay cho việc cố định w/h cũ).
  resizeObserver = new ResizeObserver(() => {
    if (!canvas || !container) return
    canvas.setDimensions({
      width: container.clientWidth,
      height: container.clientHeight,
    })
    canvas.requestRenderAll()
  })
  resizeObserver.observe(container)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  teardownEvents?.()
  teardownZoomPan?.()
  teardownKeyboard?.()
  teardownGuidelines?.()
  history?.dispose()
  canvas?.dispose()
  editor.detach()
  selection.clear()
  layers.reset()
  canvas = null
  history = null
})

function centerPoint(): { left: number; top: number } {
  if (!canvas) return { left: 100, top: 100 }
  const c = getNewObjectCenter(canvas, pagesStore.currentId)
  return { left: c.x, top: c.y }
}

function addText(): void {
  if (!canvas) return
  const { left, top } = centerPoint()
  const text = new IText(t('editor.doubleClickToEdit'), {
    left,
    top,
    originX: 'center',
    originY: 'center',
    fontSize: 40,
    fill: '#222222',
    fontFamily: 'Arial',
  })
  canvas.add(text)
  canvas.setActiveObject(text)
  canvas.requestRenderAll()
}

function addRect(): void {
  if (!canvas) return
  const { left, top } = centerPoint()
  const rect = new Rect({
    left,
    top,
    originX: 'center',
    originY: 'center',
    width: 160,
    height: 110,
    fill: '#3b82f6',
  })
  canvas.add(rect)
  canvas.setActiveObject(rect)
  canvas.requestRenderAll()
}

function addCircle(): void {
  if (!canvas) return
  const { left, top } = centerPoint()
  const circle = new Circle({
    left,
    top,
    originX: 'center',
    originY: 'center',
    radius: 70,
    fill: '#f97316',
  })
  canvas.add(circle)
  canvas.setActiveObject(circle)
  canvas.requestRenderAll()
}

function onImport(): void {
  importInputEl.value?.click()
}

async function onImportFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !canvas) return

  try {
    const added = await importLayersFromFile(canvas, file, pagesStore.currentId)
    if (added.length) {
      layers.refresh(canvas, pagesStore.currentId)
      const last = added[added.length - 1] as { id?: string; type?: string }
      selection.set({
        type: last.type ?? 'object',
        activeId: last.id ?? null,
        count: 1,
      })
      panels.setElement(elementPanelFor(last.type))
    }
  } catch (err) {
    console.error('[CanvasWorkspace] import lỗi:', err)
  }
}

// exportImage cũ: render PNG rồi mở preview để xem trước/tải về.
async function onExportPng(): Promise<void> {
  if (!canvas) return
  preview.startLoading()
  try {
    const data = await exportCanvasPng(canvas, { scale: 2 })
    preview.show(data)
  } catch (err) {
    console.error('[CanvasWorkspace] export PNG lỗi:', err)
    preview.show(null)
  }
}

function onExportJson(): void {
  if (!canvas) return
  const json = serializeCanvasToString(canvas)
  downloadText(json, 'design.json', 'application/json')
}

function clearCanvas(): void {
  if (!canvas) return
  canvas.remove(...canvas.getObjects())
  canvas.discardActiveObject()
  canvas.requestRenderAll()
}

function onDevToolbarAction(action: DevToolbarAction): void {
  switch (action) {
    case 'add-text':
      addText()
      break
    case 'add-rect':
      addRect()
      break
    case 'add-circle':
      addCircle()
      break
    case 'import':
      onImport()
      break
    case 'export-png':
      void onExportPng()
      break
    case 'export-json':
      onExportJson()
      break
    case 'clear':
      clearCanvas()
      break
  }
}

/** Bấm ra vùng nền => bỏ chọn (giống onClickOutside trong Editor.vue cũ). */
function onClickOutside(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (target?.getAttribute('data-off') === 'Kcontent') {
    canvas?.discardActiveObject()
    canvas?.requestRenderAll()
  }
}

</script>
