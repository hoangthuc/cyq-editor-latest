import { computed, reactive, ref, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSelectionStore } from '@/shared/stores/selection'
import { usePagesStore } from '@/shared/stores/pages'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import {
  align,
  clone,
  copy,
  flip,
  layer,
  nudge,
  opacity,
  paste,
  remove,
  toggleLock,
} from '@/core/canvas/canvasElementOps'
import { moveObjectToPage } from '@/core/canvas/canvasPageOps'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

export interface ToolListItem {
  icon: string
  value: string
}

export interface ToolDropdown {
  display: boolean
  value: string | number | null
  list: ToolListItem[]
}

const ICONS = {
  alignCenter: '/assets/icons/center.svg',
  alignLeft: '/assets/icons/left.svg',
  alignRight: '/assets/icons/right.svg',
  alignTop: '/assets/icons/top.svg',
  alignBottom: '/assets/icons/bottom.svg',
  alignMiddle: '/assets/icons/middle.svg',
  layerUp: '/assets/icons/layer_up.svg',
  layerDown: '/assets/icons/layer_down.svg',
  layerTop: '/assets/icons/layer_top.svg',
  layerBottom: '/assets/icons/layer_bottom.svg',
  flipX: '/assets/icons/flipx.svg',
  flipY: '/assets/icons/flipy.svg',
  flipR: '/assets/icons/flipr45.svg',
  flipL: '/assets/icons/flipl45.svg',
  back: '/assets/icons/back.svg',
  forward: '/assets/icons/forward.svg',
  up: '/assets/icons/up.svg',
  down: '/assets/icons/down.svg',
} as const

export const CLOSE_TOOL_ICON = '/assets/icons/tool_close.svg'

/**
 * State + handlers dùng chung cho element toolbar — port useElementCommonTools.js.
 */
export function useElementCommonTools() {
  const editor = useEditorStore()
  const panels = usePanelsStore()
  const selection = useSelectionStore()
  const pagesStore = usePagesStore()
  const session = useSessionStore()
  const { t } = useI18n()

  const toolAlign = reactive<ToolDropdown>({ display: false, value: null, list: [] })
  const toolLayer = reactive<ToolDropdown>({ display: false, value: null, list: [] })
  const toolFlip = reactive<ToolDropdown>({ display: false, value: null, list: [] })
  const toolOpacity = reactive({ display: false, value: 100 as number, list: [] as ToolListItem[] })
  const toolNudge = reactive<ToolDropdown>({ display: false, value: '', list: [] })
  const toolPages = reactive({
    display: false,
    value: '',
    list: [] as { _id: string; position?: string | number }[],
  })
  const toolLock = ref(false)

  function active(): FabricObject | null {
    return editor.canvas?.getActiveObject() ?? null
  }

  function initCommonTools(): void {
    const obj = active()
    if (!obj) return

    toolAlign.list = [
      { icon: ICONS.alignCenter, value: 'center' },
      { icon: ICONS.alignLeft, value: 'left' },
      { icon: ICONS.alignRight, value: 'right' },
      { icon: ICONS.alignTop, value: 'top' },
      { icon: ICONS.alignMiddle, value: 'middle' },
      { icon: ICONS.alignBottom, value: 'bottom' },
    ]
    toolLayer.list = [
      { icon: ICONS.layerUp, value: 'up' },
      { icon: ICONS.layerDown, value: 'down' },
      { icon: ICONS.layerTop, value: 'top' },
      { icon: ICONS.layerBottom, value: 'bottom' },
    ]
    toolNudge.list = [
      { icon: ICONS.back, value: 'back' },
      { icon: ICONS.forward, value: 'forward' },
      { icon: ICONS.up, value: 'up' },
      { icon: ICONS.down, value: 'down' },
    ]
    toolFlip.list = [
      { icon: ICONS.flipX, value: 'flipX' },
      { icon: ICONS.flipY, value: 'flipY' },
      { icon: ICONS.flipR, value: '45' },
      { icon: ICONS.flipL, value: '-45' },
    ]

    toolOpacity.value = Math.round((obj.opacity ?? 1) * 100)
    toolLock.value = Boolean(obj.lockMovementX)
    toolPages.list =
      session.type === 'editProduct'
        ? pagesStore.pages.map((p) => ({ _id: p._id, position: p.position }))
        : []
  }

  watch(
    () => editor.canvas,
    () => initCommonTools(),
    { immediate: true },
  )

  function redirectTool(event: Event): void {
    const el = (event.target as HTMLElement).closest('[data-tool]')
    const name = el?.getAttribute('data-tool')
    if (!name) return
    const obj = active() as { id?: string } | undefined
    const nextTargetId = obj?.id ?? selection.activeId ?? panels.toolTargetId ?? null
    panels.setTool(name, nextTargetId)
  }

  function showAlign(): void {
    toolAlign.display = !toolAlign.display
  }
  function alignObject(event: Event): void {
    const obj = active()
    if (!obj) return
    const type = (event.target as HTMLElement).getAttribute('data-type') as
      | 'left'
      | 'right'
      | 'top'
      | 'bottom'
      | 'center'
      | 'middle'
    if (type) align(obj, type)
  }

  function showLayer(): void {
    toolLayer.display = !toolLayer.display
  }
  function layerObject(event: Event): void {
    const obj = active()
    if (!obj) return
    const type = (event.target as HTMLElement).getAttribute('data-type') as
      | 'up'
      | 'down'
      | 'top'
      | 'bottom'
    if (type) layer(obj, type)
  }

  function showFlip(): void {
    toolFlip.display = !toolFlip.display
  }
  function flipObject(event: Event): void {
    const obj = active()
    if (!obj) return
    const type = (event.target as HTMLElement).getAttribute('data-type') as
      | 'flipX'
      | 'flipY'
      | '45'
      | '-45'
    if (type) flip(obj, type)
  }

  function showOpacity(): void {
    toolOpacity.display = !toolOpacity.display
  }
  function opacityObject(event: Event): void {
    const obj = active()
    if (!obj) return
    const v = Number((event.target as HTMLInputElement).value)
    toolOpacity.value = v
    opacity(obj, v)
  }

  function showNudge(): void {
    toolNudge.display = !toolNudge.display
  }
  function nudgeObject(type: string): void {
    const obj = active()
    if (!obj) return
    const dir =
      type === 'back' ? 'left' : type === 'forward' ? 'right' : (type as 'up' | 'down')
    nudge(obj, dir)
  }

  function showPages(): void {
    toolPages.display = !toolPages.display
  }
  function movePage(id: string): void {
    const obj = active()
    if (!obj) return
    moveObjectToPage(obj, id, toolPages.list)
  }

  function cloneObject(): void {
    const obj = active()
    if (obj) void clone(obj)
  }
  function copyObject(): void {
    if (editor.canvas) void copy(editor.canvas)
  }
  function pasteObject(): void {
    if (editor.canvas) void paste(editor.canvas)
  }
  function lockObject(): void {
    const obj = active()
    if (obj) toolLock.value = toggleLock(obj)
  }
  function removeObject(): void {
    const obj = active()
    if (obj) remove(obj)
  }

  const actionsBind = computed(() => ({
    closeToolIcon: CLOSE_TOOL_ICON,
    toolAlign,
    toolLayer,
    toolFlip,
    toolOpacity,
    toolNudge,
    toolPages,
    toolLock: toolLock.value,
    t,
    showAlign,
    alignObject,
    showLayer,
    layerObject,
    showFlip,
    flipObject,
    showOpacity,
    opacityObject,
    showNudge,
    nudgeObject,
    showPages,
    movePage,
    cloneObject,
    copyObject,
    pasteObject,
    lockObject,
    removeObject,
  }))

  return {
    closeToolIcon: CLOSE_TOOL_ICON,
    toolAlign,
    toolLayer,
    toolFlip,
    toolOpacity,
    toolNudge,
    toolPages,
    toolLock,
    actionsBind,
    initCommonTools,
    redirectTool,
    showAlign,
    alignObject,
    showLayer,
    layerObject,
    showFlip,
    flipObject,
    showOpacity,
    opacityObject,
    showNudge,
    nudgeObject,
    showPages,
    movePage,
    cloneObject,
    copyObject,
    pasteObject,
    lockObject,
    removeObject,
    t,
  }
}
