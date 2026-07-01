/**
 * Phím tắt canvas — port `runKeyBoard` (function.js) sang Fabric 7 + ops mới.
 *
 * - Delete / Backspace: xoá object đang chọn (khi không sửa text).
 * - Escape: bỏ chọn.
 * - Ctrl/Cmd+Z: undo, Ctrl/Cmd+Shift+Z: redo.
 * - Ctrl/Cmd+Shift+C / V: copy / paste. Ctrl/Cmd+D: clone.
 * - Ctrl/Cmd+G / Shift+G: group / ungroup.
 * - Mũi tên: nudge 1px (Shift: 10px) khi đang chọn object (không sửa text).
 */
import type { Canvas, FabricObject } from '@/core/fabric/fabricAdapter'
import { clone, copy, group, nudge, paste, ungroup } from './canvasElementOps'

type EditableObject = FabricObject & { isEditing?: boolean }

export interface KeyboardHandlers {
  undo?: () => void
  redo?: () => void
}

export function setupKeyboard(canvas: Canvas, handlers: KeyboardHandlers = {}): () => void {
  const isTypingTarget = (target: EventTarget | null): boolean => {
    const el = target as HTMLElement | null
    if (!el) return false
    const tag = el.tagName?.toLowerCase()
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true
    return Boolean(el.isContentEditable)
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase()
    const mod = event.ctrlKey || event.metaKey
    const active = canvas.getActiveObject() as EditableObject | null
    const editing = Boolean(active?.isEditing)

    // Undo/redo
    if (mod && key === 'z') {
      event.preventDefault()
      if (event.shiftKey) handlers.redo?.()
      else handlers.undo?.()
      return
    }

    if (mod && key === 'd') {
      event.preventDefault()
      if (active) void clone(active)
      return
    }
    if (mod && event.shiftKey && key === 'c') {
      event.preventDefault()
      void copy(canvas)
      return
    }
    if (mod && event.shiftKey && key === 'v') {
      event.preventDefault()
      void paste(canvas)
      return
    }
    if (mod && key === 'g') {
      event.preventDefault()
      if (event.shiftKey) ungroup(canvas)
      else group(canvas)
      return
    }

    if (key === 'escape') {
      canvas.discardActiveObject()
      canvas.requestRenderAll()
      return
    }

    if ((key === 'delete' || key === 'backspace') && !editing) {
      if (isTypingTarget(event.target)) return
      const targets = canvas.getActiveObjects()
      if (!targets.length) return
      event.preventDefault()
      targets.forEach((obj) => canvas.remove(obj))
      canvas.discardActiveObject()
      canvas.requestRenderAll()
      return
    }

    if (!editing && active && key.startsWith('arrow')) {
      if (isTypingTarget(event.target)) return
      const dir =
        key === 'arrowleft'
          ? 'left'
          : key === 'arrowright'
            ? 'right'
            : key === 'arrowup'
              ? 'up'
              : 'down'
      event.preventDefault()
      const steps = event.shiftKey ? 10 : 1
      for (let i = 0; i < steps; i++) nudge(active, dir)
    }
  }

  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)
}
