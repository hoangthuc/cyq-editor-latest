import { i18n } from '@/shared/i18n'
import { slugifyContent } from '@/shared/i18n/contentSlug'

/**
 * Dịch chuỗi động từ API (category/tag name) qua namespace `content.*`.
 * Không có key → trả nguyên text.
 */
export function translateContent(text: string): string {
  if (!text) return text
  const slug = slugifyContent(text)
  if (!slug) return text
  const key = `content.${slug}`
  if (i18n.global.te(key)) {
    return (i18n.global.t as (k: string) => string)(key)
  }
  return text
}
