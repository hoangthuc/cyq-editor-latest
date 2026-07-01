/**
 * Giữ credential cho HTTP client (token / apiKey / mediaID) — tách khỏi Pinia store
 * để lớp `core/api` không phụ thuộc `shared/stores`. Session store sẽ cập nhật vào đây.
 *
 * Tương đương việc `getData` cũ đọc token/apiKey/mediaID từ globalData (function.js).
 */
export interface ApiCredentials {
  token: string | null
  apiKey: string | null
  mediaID: string | null
}

const credentials: ApiCredentials = {
  token: null,
  apiKey: null,
  mediaID: null,
}

export function setApiCredentials(next: Partial<ApiCredentials>): void {
  Object.assign(credentials, next)
}

export function getApiCredentials(): ApiCredentials {
  return credentials
}
