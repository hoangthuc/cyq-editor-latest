import type { MediaListItem } from '@/core/api/services'

type MediaData = {
  thumbnail?: string
  full?: string
  [key: string]: unknown
}

/** URL hiển thị thumbnail — port Upload.vue getImage(). */
export function userPhotoThumbnailUrl(item: MediaListItem): string {
  const data = item.media?.data as MediaData | undefined
  const base = data?.thumbnail ?? data?.full ?? item.media?.url ?? ''
  if (!base) return ''
  return `${base}?t=${Date.now()}`
}

/** URL full để insert vào canvas — port setPictureUpload data-image. */
export function userPhotoFullUrl(item: MediaListItem): string {
  const data = item.media?.data as MediaData | undefined
  return data?.full ?? data?.thumbnail ?? item.media?.url ?? ''
}
