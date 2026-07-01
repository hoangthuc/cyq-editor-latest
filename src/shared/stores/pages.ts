import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { PageItem } from '@/shared/types/editor'
import type { PageCanvasMeta } from '@/core/canvas/canvasPageOps'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'

type WithPage = FabricObject & { pageId?: string | null }

/**
 * Store pages cho chế độ editProduct — tương đương template.data.pages + Pages.vue cũ.
 */
export const usePagesStore = defineStore('pages', () => {
  const pages = ref<PageItem[]>([])

  const current = computed(() => pages.value.find((p) => p.display) ?? null)
  const currentId = computed(() => current.value?._id ?? null)

  function setPages(list: PageItem[]): void {
    const prevById = new Map(pages.value.map((p) => [p._id, p]))
    pages.value = list.map((item) => {
      const prev = prevById.get(item._id)
      if (!prev) return item
      return {
        ...item,
        thumbnail: item.thumbnail ?? prev.thumbnail,
      }
    })
  }

  function selectPage(id: string): void {
    pages.value = pages.value.map((p) => ({ ...p, display: p._id === id }))
  }

  /** Cập nhật thumbnail/inFile từ kết quả setPage(). */
  function mergeSetPageResults(list: PageCanvasMeta[]): void {
    pages.value = pages.value.map((p) => {
      const meta = list.find((m) => m._id === p._id)
      if (!meta) return p
      return {
        ...p,
        position: meta.position != null ? String(meta.position) : p.position,
        ...(meta.thumbnail !== undefined ? { thumbnail: meta.thumbnail } : {}),
        inFile: meta.inFile,
        printFile: meta.printFile,
        display: meta.display ?? p.display,
        isDefault: meta.isDefault ?? p.isDefault,
      }
    })
  }

  /**
   * Ẩn/hiện object theo pageId (Pages.vue cũ: selectPage).
   */
  function applyVisibility(canvas: Canvas | null, id: string): void {
    if (!canvas) return
    for (const obj of canvas.getObjects() as WithPage[]) {
      if (obj.pageId === undefined || obj.pageId === null) continue
      obj.set('visible', obj.pageId === id)
    }
    canvas.discardActiveObject()
    canvas.fire('object:modified')
    canvas.requestRenderAll()
  }

  /** @deprecated Dùng usePageActions().switchPage — giữ cho tương thích ngắn hạn. */
  function applyToCanvas(canvas: Canvas | null, id: string): void {
    selectPage(id)
    applyVisibility(canvas, id)
  }

  function reset(): void {
    pages.value = []
  }

  return {
    pages,
    current,
    currentId,
    setPages,
    selectPage,
    mergeSetPageResults,
    applyVisibility,
    applyToCanvas,
    reset,
  }
})
