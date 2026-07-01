import type { ProductDetail } from '@/shared/types/product'

/** Chuẩn hoá response GET /product/{id} — tương đương postData trả entity cũ. */
export function parseProductDetail(res: Record<string, unknown>): ProductDetail | null {
  if (res.result === false) return null

  const nested = res.data
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    const entity = nested as Record<string, unknown>
    if (entity.publicId || entity.listPosition || entity.template) {
      return entity as ProductDetail
    }
  }

  if (res.publicId || res.listPosition || res.template) {
    return res as ProductDetail
  }

  return null
}
