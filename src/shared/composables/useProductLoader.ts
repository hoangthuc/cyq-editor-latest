/**
 * Nạp product/editProduct — port checkOb(editProduct) + runEditTemplate từ Editor.vue cũ.
 *
 * Luồng: GET /product/{pid} → xử lý attributes/listPosition →
 * GET /template/{tid}?showData=1 (tid từ query hoặc product.template.publicId) →
 * merge pages + mockup layers.
 */
import { useProductStore } from '@/shared/stores/product'
import { useTemplateLoader } from '@/shared/composables/useTemplateLoader'

export interface LoadProductOptions {
  /** Template override từ ?tid= */
  tid?: string | null
  /** ?attr=optionId1,optionId2 */
  attr?: string | null
}

export function useProductLoader() {
  const product = useProductStore()
  const templateLoader = useTemplateLoader()

  async function load(pid: string, options: LoadProductOptions = {}): Promise<boolean> {
    const detail = await product.loadDetail(pid)
    if (!detail) return false

    product.applyFromDetail(detail, options.attr)

    const templateId = options.tid || detail.template?.publicId
    if (!templateId) {
      console.warn('[useProductLoader] product thiếu template.publicId:', pid)
      return false
    }

    product.setTemplateId(templateId)

    return templateLoader.load(templateId, { productDetail: detail })
  }

  return { load }
}
