/** Biến thể mockup theo từng listPosition (màu/size…). */
export interface ProductListOption {
  default?: boolean
  cost?: number
  attributeOption?: { _id: string; name?: string; description?: string }
  backgroundImage?: { url?: string; data?: { full?: string } }
}

/** Một mặt/trang sản phẩm (front/back…) — từ product.listPosition cũ. */
export interface ProductListPosition {
  _id: string
  position?: string | number
  display?: boolean
  isDefault?: boolean
  top?: number
  left?: number
  width?: number
  height?: number
  printWidth?: number
  printHeight?: number
  listOption?: ProductListOption[]
  template?: { _id?: string; publicId?: string }
}

export interface ProductAttributeRaw {
  attribute?: { _id: string; name?: string; type?: string }
  attributeOption?: { _id: string; name?: string; description?: string }
  cost?: number
  isDisabled?: boolean
}

/** Mockup preset gắn với canvas/page (product.listMockup cũ). */
export interface ProductMockupItem {
  _id: string
  canvas?: string
  media?: { url?: string }
}

/** Entity product từ GET /product/{publicId}. */
export interface ProductDetail {
  _id?: string
  publicId?: string
  slug?: string
  name?: string
  thumbnail?: string
  description?: string
  template?: { _id?: string; publicId?: string }
  listPosition?: ProductListPosition[]
  listMockup?: ProductMockupItem[]
  attributes?: ProductAttributeRaw[]
  [key: string]: unknown
}

export interface SelectedProductAttribute {
  attribute: string
  attributeOption: string
  cost?: number
}

export interface ProductAttributeOption {
  id: string
  name: string
  description?: string
  cost?: number
  active?: string
}

export interface ProductAttribute {
  id: string
  name: string
  type?: string
  options: ProductAttributeOption[]
}
