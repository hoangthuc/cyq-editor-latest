import axios, { type AxiosInstance, type Method } from 'axios'
import { getEnvironmentConfig } from './environment'
import { getApiCredentials } from './credentials'

/**
 * HTTP client tập trung — thay cho việc gọi axios trực tiếp trong component.
 *
 * Interceptor gắn header giống `getData` cũ (function.js):
 *   x-access-token, x-apikey, x-access-media-id.
 * `apiRequest` chuẩn hoá response về `ApiResult<T>` (giữ convention `result` của backend cũ).
 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: getEnvironmentConfig().apiUrl,
  headers: { 'Content-Type': 'application/json' },
})

httpClient.interceptors.request.use((config) => {
  const { token, apiKey, mediaID } = getApiCredentials()
  if (token) config.headers.set('x-access-token', token)
  if (apiKey) config.headers.set('x-apikey', apiKey)
  if (mediaID) config.headers.set('x-access-media-id', mediaID)
  return config
})

/** Kết quả API đã chuẩn hoá (giữ convention `result` của backend cũ). */
export interface ApiResult<T = unknown> {
  result: boolean
  data?: T
  message?: string
  /** Backend cũ đôi khi trả thêm field (vd tags, total...). */
  [key: string]: unknown
}

/**
 * Gọi API và chuẩn hoá kết quả — tương đương `getData(url, data, method)` cũ.
 * `url` có thể là path tương đối (đi qua baseURL) hoặc URL tuyệt đối.
 */
export async function apiRequest<T = unknown>(
  url: string,
  data?: unknown,
  method: Method = 'POST',
): Promise<ApiResult<T>> {
  try {
    const response = await httpClient.request<Record<string, unknown>>({
      url,
      method,
      // GET không gửi body để tránh một số backend từ chối.
      data: method.toUpperCase() === 'GET' ? undefined : (data ?? {}),
    })
    const payload = (response.data ?? {}) as Record<string, unknown>
    return { ...payload, result: true } as ApiResult<T>
  } catch (error) {
    return normalizeApiError(error)
  }
}

function normalizeApiError(error: unknown): ApiResult<never> {
  const err = error as {
    response?: { data?: { message?: string; resulf?: unknown } }
  }
  return {
    result: false,
    message: err.response?.data?.message,
    type: err.response?.data?.resulf ?? null,
  }
}

/**
 * POST multipart/form-data — port `postFormData` cũ (Upload.vue, ToolPhotoReplace.vue).
 * Không set Content-Type để browser tự gắn boundary.
 */
export async function postFormDataRequest<T = unknown>(
  url: string,
  formData: FormData,
): Promise<ApiResult<T>> {
  try {
    const response = await httpClient.request<T>({
      url,
      method: 'POST',
      data: formData,
      headers: { 'Content-Type': false as unknown as string },
    })
    const payload = (response.data ?? {}) as Record<string, unknown>
    if (typeof payload === 'object' && payload !== null && !Array.isArray(payload)) {
      return { ...payload, result: true } as ApiResult<T>
    }
    return { result: true, data: response.data as T }
  } catch (error) {
    return normalizeApiError(error)
  }
}
