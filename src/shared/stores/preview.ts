import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * Store điều khiển PreviewModal (Preview.vue cũ) — giữ dataURL PNG đã render để xem trước
 * trước khi tải về. Tách khỏi component để Header có thể mở preview.
 */
export const usePreviewStore = defineStore('preview', () => {
  const open = ref(false)
  const dataUrl = ref<string | null>(null)
  const loading = ref(false)

  function show(url: string | null): void {
    dataUrl.value = url
    open.value = true
    loading.value = false
  }

  function startLoading(): void {
    loading.value = true
    open.value = true
    dataUrl.value = null
  }

  function close(): void {
    open.value = false
  }

  return { open, dataUrl, loading, show, startLoading, close }
})
