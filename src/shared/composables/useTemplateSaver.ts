/**
 * Lưu template — port saveTemplate từ Header.vue cũ.
 */
import { templateService } from '@/core/api/services'
import { serializeCanvas } from '@/core/canvas/canvasSerialization'
import { exportCanvasPng } from '@/core/export/exportPng'
import { useEditorStore } from '@/shared/stores/editor'
import { useSessionStore } from '@/shared/stores/session'
import { useTemplateStore } from '@/shared/stores/template'
import type { Canvas } from '@/core/fabric/fabricAdapter'

type CanvasWithGradient = Canvas & { backgroundGradient?: unknown }

async function buildSavePayload(canvas: Canvas): Promise<Record<string, unknown>> {
  const postData = serializeCanvas(canvas) as Record<string, unknown>
  const scale = Math.max(600 / canvas.getHeight(), 600 / canvas.getWidth())
  postData.thumbnail = await exportCanvasPng(canvas, { scale })
  const grad = (canvas as CanvasWithGradient).backgroundGradient
  if (grad) postData.backgroundGradient = grad
  return postData
}

export function useTemplateSaver() {
  const session = useSessionStore()
  const editor = useEditorStore()
  const templateStore = useTemplateStore()

  async function save(): Promise<boolean> {
    const canvas = editor.canvas
    if (!canvas) return false

    const payload = await buildSavePayload(canvas)
    const templateId = templateStore.currentTemplateId

    if (!templateId) {
      const created = await templateService.save({ data: payload })
      if (!created.result) return false
      const publicId = String((created as Record<string, unknown>).publicId ?? '')
      if (publicId) templateStore.setCurrent(publicId, created as Record<string, unknown>)
      session.setOwner(true)
      session.setType('editTemplate')
      return true
    }

    const updated = await templateService.update(templateId, { data: payload })
    return Boolean(updated.result)
  }

  return { save }
}
