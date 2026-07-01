/** Chế độ editor, tương đương biến `type` trong App.vue cũ. */
export type EditorType = 'createTemplate' | 'editTemplate' | 'editProduct'

/** Một mục trong menu trái (LeftSidebar). */
export interface MenuItem {
  /** Tên component panel sẽ mở trong ComponentSidebar (componentDisplay cũ). */
  component: string
  /** vue-i18n key, ví dụ `menu.background`. */
  labelKey: string
  icon: string
  /** Chỉ hiển thị ở các chế độ editor này (undefined = luôn hiển thị). */
  onlyTypes?: EditorType[]
}

/** Mục layer demo (Phase 1 chưa gắn canvas). */
export interface LayerItem {
  id: string
  name: string
  type: string
  visible: boolean
  locked: boolean
}

/** Mục page cho chế độ editProduct (tương đương template.data.pages cũ). */
export interface PageItem {
  _id: string
  position?: string
  thumbnail: string | null
  display: boolean
  isDefault?: boolean
  /** Export PNG vùng in (setPage cũ). */
  inFile?: string | null
  /** Export SVG print-file (setPage cũ). */
  printFile?: string | null
}

/** Font item (App.vue cũ: loadFontCSS map). */
export interface FontItem {
  name: string
  value: string
  url?: string
  files?: unknown[]
  language?: string[]
}

