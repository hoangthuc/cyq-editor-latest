import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Trạng thái panel phụ trên mobile (Layer / Pages) — điều khiển từ bottom nav. */
export const useMobilePanelsStore = defineStore('mobilePanels', () => {
  const layerOpen = ref(false)
  const pagesOpen = ref(false)

  function closeAuxiliary(): void {
    layerOpen.value = false
    pagesOpen.value = false
  }

  function toggleLayer(): void {
    pagesOpen.value = false
    layerOpen.value = !layerOpen.value
  }

  function togglePages(): void {
    layerOpen.value = false
    pagesOpen.value = !pagesOpen.value
  }

  function closeLayer(): void {
    layerOpen.value = false
  }

  function closePages(): void {
    pagesOpen.value = false
  }

  return {
    layerOpen,
    pagesOpen,
    closeAuxiliary,
    toggleLayer,
    togglePages,
    closeLayer,
    closePages,
  }
})
