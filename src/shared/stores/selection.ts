import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SelectionInfo } from '@/core/canvas/canvasEvents'

/**
 * Trạng thái selection của canvas — tách từ `objectActive`/`elementDisplay` logic
 * trong Editor.vue cũ (onObjectCreated/onObjectCleared).
 */
export const useSelectionStore = defineStore('selection', () => {
  const type = ref<string | null>(null)
  const activeId = ref<string | null>(null)
  const count = ref(0)

  function set(info: SelectionInfo): void {
    type.value = info.type
    activeId.value = info.activeId
    count.value = info.count
  }

  function clear(): void {
    type.value = null
    activeId.value = null
    count.value = 0
  }

  return { type, activeId, count, set, clear }
})
