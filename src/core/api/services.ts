/**
 * Typed API services — gom toàn bộ endpoint backend hiện tại (trích từ source cũ:
 * App.vue, Header.vue, Template.vue, Picture.vue, Photo.vue, Background.vue,
 * Text.vue, Upload.vue, CreateQR.vue, Editor.vue). Component KHÔNG gọi axios trực tiếp,
 * chỉ dùng các service này (đi qua `apiRequest`).
 */
import type { Method } from 'axios'
import { apiRequest, postFormDataRequest, type ApiResult } from './httpClient'
import { endpoints } from './endpoints'
import { getEnvironmentConfig } from './environment'

/** Tham số phân trang + filter chung cho các list có search/tag. */
export interface ListQuery {
  page?: number
  perPage?: number
}

export interface ListFilter {
  name?: string
  tags?: string[]
  category?: string[]
  parent?: string | null
  isFeatured?: number
  [key: string]: unknown
}

/** Thực thể media/tag dùng chung (lỏng theo backend cũ). */
export interface MediaRef {
  url: string
  [key: string]: unknown
}
export interface MediaListItem {
  _id?: string
  media: MediaRef
  updatedAt?: string
  [key: string]: unknown
}

export interface MediaCreateResult {
  _id: string
  [key: string]: unknown
}
export interface BackgroundColorGroup {
  _id?: string
  name?: string
  data?: string[]
  [key: string]: unknown
}
export interface GradientStop {
  color: string
  offset: number
}
export interface BackgroundGradientItem {
  _id?: string
  name?: string
  data?: GradientStop[]
  [key: string]: unknown
}
export interface TagItem {
  _id: string
  name: string
  [key: string]: unknown
}
export interface TemplateCategory {
  _id: string
  publicId: string
  name: string
  parent?: TemplateCategory | string | null
  [key: string]: unknown
}
export interface TemplateSummary {
  _id: string
  publicId: string
  name?: string
  thumbnail?: string
  [key: string]: unknown
}

function withQuery(path: string, query?: ListQuery): string {
  if (!query) return path
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.perPage != null) params.set('perPage', String(query.perPage))
  const qs = params.toString()
  if (!qs) return path
  return path.includes('?') ? `${path}&${qs}` : `${path}?${qs}`
}

/** URL tuyệt đối tới media service (khác base apiUrl). */
function mediaUrl(path: string): string {
  return getEnvironmentConfig().mediaUrl + path
}

export const authService = {
  signin: (data: { phone?: string; password?: string; [k: string]: unknown }) =>
    apiRequest(endpoints.auth.signin, data),
  checkUser: (data: { phone?: string; phoneCode?: string }) =>
    apiRequest(endpoints.auth.checkUser, data),
}

export const userService = {
  profile: () => apiRequest(endpoints.user.profile, {}),
}

export const fontService = {
  /** URL CSS để nạp bằng <link> (không phải API JSON). */
  cssUrl: () => getEnvironmentConfig().apiUrl + endpoints.font.css,
  list: (perPage = 1000) => apiRequest(withQuery(endpoints.font.list, { perPage })),
}

export const templateService = {
  list: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<TemplateSummary[]>(withQuery(endpoints.template.list, query), filter),
  categoryList: (filter: ListFilter = { parent: null }) =>
    apiRequest<TemplateCategory[]>(endpoints.product.categoryList, filter),
  categoryDetail: (id: string) => apiRequest<TemplateCategory>(endpoints.product.categoryDetail(id), {}, 'GET'),
  detail: (id: string, showData = true) =>
    apiRequest(`${endpoints.template.detail(id)}${showData ? '?showData=1' : ''}`, {}, 'GET'),
  save: (data: unknown) => apiRequest(endpoints.template.base, data),
  update: (id: string, data: unknown) =>
    apiRequest(`${endpoints.template.base}${id}`, data, 'PUT'),
  saveDesign: (data: {
    product: string
    template: string
    thumbnail?: string
    attributeOption: string[]
  }) => apiRequest(endpoints.template.design, data, 'POST'),
}

export const productService = {
  detail: (id: string) => apiRequest(endpoints.product.detail(id), {}, 'GET'),
  update: (id: string, data: unknown) =>
    apiRequest(`${endpoints.product.base}${id}`, data, 'PUT'),
  categoryList: (filter: ListFilter = {}) =>
    apiRequest(endpoints.product.categoryList, filter),
}

export interface StoreSummary {
  publicId: string
  [key: string]: unknown
}

export const storeService = {
  list: (filter: { owner?: string | null } = {}) =>
    apiRequest<StoreSummary[]>(endpoints.store.list, filter),
}

export const photoService = {
  list: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<MediaListItem[]>(withQuery(endpoints.photo.list, query), filter),
  tags: (filter: ListFilter = {}) => apiRequest<TagItem[]>(endpoints.photo.tags, filter),
  userList: () => apiRequest<MediaListItem[]>(endpoints.photo.userList, {}),
  createUserPhoto: (data: { name: string; media: string }) =>
    apiRequest(endpoints.photo.user, data),
  /** Port ToolPhotoReplace.vue — FormData trực tiếp tới /photo/user. */
  uploadUserPhoto: (file: File) => {
    const form = new FormData()
    form.append('name', file.name)
    form.append('data', file, file.name)
    return postFormDataRequest(endpoints.photo.user, form)
  },
  deleteUserPhoto: (id: string) => apiRequest(endpoints.photo.userDelete(id), {}, 'DELETE'),
}

export const pictureService = {
  list: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<MediaListItem[]>(withQuery(endpoints.picture.list, query), filter),
  tags: (filter: ListFilter = {}) => apiRequest<TagItem[]>(endpoints.picture.tags, filter),
}

export const textService = {
  images: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<MediaListItem[]>(withQuery(endpoints.text.images, query), filter),
  tags: (filter: ListFilter = {}) => apiRequest<TagItem[]>(endpoints.text.tags, filter),
}

export const backgroundService = {
  colors: () => apiRequest<BackgroundColorGroup[]>(endpoints.background.colors, {}),
  gradients: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<BackgroundGradientItem[]>(withQuery(endpoints.background.gradients, query), filter),
  patterns: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<MediaListItem[]>(withQuery(endpoints.background.patterns, query), filter),
  images: (filter: ListFilter = {}, query?: ListQuery) =>
    apiRequest<MediaListItem[]>(withQuery(endpoints.background.images, query), filter),
  tags: (filter: ListFilter = {}) => apiRequest<TagItem[]>(endpoints.background.tags, filter),
}

export const mediaService = {
  identification: (data: { mediaID?: string } = {}) =>
    apiRequest(mediaUrl(endpoints.media.identification), data),
  create: (data: unknown) => apiRequest(mediaUrl(endpoints.media.create), data),
  /** Port Upload.vue — upload file lên media service trước khi đăng ký photo. */
  uploadFile: (file: File) => {
    const form = new FormData()
    form.append('fileName', file.name)
    form.append('image', file, file.name)
    return postFormDataRequest<MediaCreateResult>(mediaUrl(endpoints.media.create), form)
  },
  mockup: (id: string, data: unknown, method: Method = 'POST') =>
    apiRequest(mediaUrl(endpoints.media.mockup) + id, data, method),
}

export type { ApiResult }
