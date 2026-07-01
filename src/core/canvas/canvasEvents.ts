/**
 * Gắn các sự kiện canvas cơ bản (Phase 2) — rút gọn từ `setup()` trong Editor.vue cũ.
 *
 * Bao gồm:
 * - object:added  -> gán id nếu chưa có + ẩn control giữa cạnh (resetObjectsIds cũ).
 * - selection:created/updated -> báo loại object đang chọn (onObjectCreated cũ).
 * - selection:cleared -> bỏ chọn (onObjectCleared cũ).
 * - object:modified -> báo có thay đổi (cho history/save ở phase sau).
 *
 * History (memento), text effect, product sync... sẽ port ở Phase 3/4/6.
 */
import { applyObjectControlDefaults } from '@/core/fabric/fabricAdapter'
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import { ensureProductMockupStack } from '@/core/canvas/canvasProductOps'
import { generateTypeId } from './canvasObjectId'

type WithId = FabricObject & { id?: string; pageId?: string | null; objectType?: string | null }

export interface SelectionInfo {
  /** type của object đơn lẻ, hoặc 'selected' khi chọn nhiều. */
  type: string
  /** id của object đơn lẻ (null nếu chọn nhiều/không có). */
  activeId: string | null
  count: number
}

export interface CanvasEventHandlers {
  onSelectionChange?: (info: SelectionInfo) => void
  onSelectionCleared?: () => void
  onModified?: () => void
  /** Gọi khi tập object thay đổi (added/removed/modified) — dùng refresh layer list. */
  onChange?: () => void
  /** Page active trong editProduct — gán pageId cho object mới (Editor.vue cũ). */
  getCurrentPageId?: () => string | null
  /** editProduct: restack mockup sau add (setBackgroundProduct cũ). */
  shouldRestackProductMockup?: () => boolean
}

export function bindCanvasEvents(
  canvas: Canvas,
  handlers: CanvasEventHandlers,
): () => void {
  const handleAdded = (e: { target?: FabricObject }): void => {
    const target = e.target as WithId | undefined
    if (!target) return
    if (target.type && !target.id) {
      target.id = generateTypeId(target.type)
    }
    const pageId = handlers.getCurrentPageId?.()
    if (
      pageId &&
      (target.pageId === undefined || target.pageId === null) &&
      target.objectType !== 'product' &&
      target.objectType !== 'product-area'
    ) {
      target.pageId = pageId
    }
    applyObjectControlDefaults(target)
    if (
      handlers.shouldRestackProductMockup?.() &&
      target.objectType !== 'product' &&
      target.objectType !== 'product-area'
    ) {
      ensureProductMockupStack(canvas)
    }
    handlers.onChange?.()
  }

  const handleRemoved = (): void => {
    handlers.onChange?.()
  }

  const handleSelection = (): void => {
    const selected = canvas.getActiveObjects() as WithId[]
    if (!selected.length) return
    const type = selected.length === 1 ? selected[0].type : 'selected'
    const activeId = selected.length === 1 ? (selected[0].id ?? null) : null
    handlers.onSelectionChange?.({ type, activeId, count: selected.length })
    if (handlers.shouldRestackProductMockup?.()) {
      ensureProductMockupStack(canvas)
    }
  }

  const handleCleared = (): void => {
    handlers.onSelectionCleared?.()
  }

  const handleModified = (): void => {
    handlers.onModified?.()
    handlers.onChange?.()
  }

  canvas.on('object:added', handleAdded)
  canvas.on('object:removed', handleRemoved)
  canvas.on('selection:created', handleSelection)
  canvas.on('selection:updated', handleSelection)
  canvas.on('selection:cleared', handleCleared)
  canvas.on('object:modified', handleModified)

  return () => {
    canvas.off('object:added', handleAdded)
    canvas.off('object:removed', handleRemoved)
    canvas.off('selection:created', handleSelection)
    canvas.off('selection:updated', handleSelection)
    canvas.off('selection:cleared', handleCleared)
    canvas.off('object:modified', handleModified)
  }
}
