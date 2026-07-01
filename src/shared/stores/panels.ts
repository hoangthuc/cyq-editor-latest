import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useMobilePanelsStore } from '@/shared/stores/mobilePanels'

export type ElementsTab = 'picture' | 'photo' | 'text' | 'qr'

/**
 * Quản lý hiển thị panel — thay cho `componentDisplay`, `toolDisplay`,
 * `elementDisplay` trong App.vue cũ (trước đây dùng globalData + event bus mitt).
 *
 * - componentDisplay: panel feature bên trái (Template, Background, Text, ...)
 * - elementDisplay  : thanh công cụ object phía trên canvas (component-head cũ)
 * - toolDisplay     : panel công cụ bên phải (component-tool cũ)
 */
export const usePanelsStore = defineStore('panels', () => {
  const componentDisplay = ref<string | null>(null)
  const elementDisplay = ref<string>('Default')
  const toolDisplay = ref<string | null>(null)
  const elementsTab = ref<ElementsTab>('picture')
  /** Object id đang chỉnh khi mở tool panel (Transformation, Effect, ...). */
  const toolTargetId = ref<string | null>(null)

  function setComponent(name: string | null): void {
    componentDisplay.value = name
  }

  function toggleComponent(name: string): void {
    if (componentDisplay.value === name) {
      componentDisplay.value = null
    } else {
      componentDisplay.value = name
      toolDisplay.value = null
    }
  }

  function closeComponent(): void {
    componentDisplay.value = null
  }

  function setElementsTab(tab: ElementsTab): void {
    elementsTab.value = tab
  }

  function setElement(name: string | null): void {
    elementDisplay.value = name ?? 'Default'
  }

  function setTool(name: string | null, targetId: string | null = null): void {
    toolDisplay.value = name
    if (name && targetId) {
      toolTargetId.value = targetId
    } else if (!name) {
      toolTargetId.value = null
    }
    if (name) useMobilePanelsStore().closeAuxiliary()
  }

  function closeTool(): void {
    toolDisplay.value = null
    toolTargetId.value = null
  }

  /** Bỏ chọn object: hiện Default toolbar + đóng tool panel (longrun onObjectCleared). */
  function clearSelection(): void {
    elementDisplay.value = 'Default'
    toolDisplay.value = null
    toolTargetId.value = null
  }

  return {
    componentDisplay,
    elementDisplay,
    toolDisplay,
    toolTargetId,
    elementsTab,
    setComponent,
    toggleComponent,
    closeComponent,
    setElementsTab,
    setElement,
    setTool,
    closeTool,
    clearSelection,
  }
})
