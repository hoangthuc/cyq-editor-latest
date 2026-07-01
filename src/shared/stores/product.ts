import { defineStore } from 'pinia'
import { ref } from 'vue'
import { productService } from '@/core/api/services'
import { parseProductDetail } from '@/shared/utils/parseProductDetail'
import type {
  ProductAttribute,
  ProductDetail,
  ProductListPosition,
  SelectedProductAttribute,
} from '@/shared/types/product'

export type { ProductAttribute, ProductDetail, ProductListPosition, SelectedProductAttribute }

/**
 * Store product/editProduct — port globalData product/productId/templateId/listAttribute
 * từ Editor.vue checkOb(editProduct) cũ.
 */
export const useProductStore = defineStore('product', () => {
  const productId = ref<string | null>(null)
  const templateId = ref<string | null>(null)
  const detail = ref<ProductDetail | null>(null)
  const listPosition = ref<ProductListPosition[]>([])
  const listAttribute = ref<ProductAttribute[]>([])
  const selectAttribute = ref<SelectedProductAttribute[]>([])

  async function loadDetail(id: string): Promise<ProductDetail | null> {
    const res = await productService.detail(id)
    const product = parseProductDetail(res as Record<string, unknown>)
    if (!product) return null
    productId.value = product.publicId ?? id
    detail.value = product
    return product
  }

  /**
   * Xử lý listPosition + attributes sau GET product — tương đương block editProduct
   * trong checkOb() (Editor.vue cũ).
   */
  function applyFromDetail(product: ProductDetail, attrParam?: string | null): void {
    const positions = (product.listPosition ?? []).map((item, index) => ({
      ...item,
      display: index === 0,
    }))
    listPosition.value = positions

    const attrIds = attrParam ? attrParam.split(',').filter(Boolean) : []
    let pendingAttr: Array<string | SelectedProductAttribute> = [...attrIds]

    const attributes = product.attributes ?? []
    listAttribute.value = attributes
      .map((item) => ({
        id: item.attribute?._id ?? '',
        name: item.attribute?.name ?? '',
        type: item.attribute?.type,
        options: [] as ProductAttribute['options'],
      }))
      .filter((item, pos, self) => self.findIndex((i) => i.id === item.id) === pos)
      .map((item) => {
        item.options = attributes
          .filter((a) => a.attribute?._id === item.id)
          .map((o) => {
            const check = selectAttribute.value.find(
              (s) => s.attributeOption === o.attributeOption?._id,
            )
            const active = check ? ' active' : ''
            const checkAttr = pendingAttr.findIndex((i) => i === o.attributeOption?._id)
            if (checkAttr > -1 && o.attributeOption?._id) {
              pendingAttr[checkAttr] = {
                attribute: item.id,
                attributeOption: o.attributeOption._id,
                cost: o.cost,
              }
            }
            return {
              id: o.attributeOption?._id ?? '',
              name: o.attributeOption?.name ?? '',
              description: o.attributeOption?.description,
              cost: o.cost,
              active,
            }
          })
        return item
      })

    if (attrIds.length) {
      const parsed = pendingAttr.filter(
        (a): a is SelectedProductAttribute => typeof a !== 'string',
      )
      if (parsed.length) {
        selectAttribute.value = parsed
      }
    }

    if (!selectAttribute.value.length) {
      selectAttribute.value = buildDefaultSelectAttributes(product, listAttribute.value)
    }
  }

  function buildDefaultSelectAttributes(
    product: ProductDetail,
    attrs: ProductAttribute[],
  ): SelectedProductAttribute[] {
    const defaultPosition = product.listPosition?.find((i) => i.isDefault) ?? product.listPosition?.[0]
    const defaultOption = defaultPosition?.listOption?.find((i) => i.default)

    return attrs.map((item) => {
      let optionIndex = 0
      if (defaultOption?.attributeOption?._id) {
        const idx = item.options.findIndex((o) => o.id === defaultOption.attributeOption?._id)
        if (idx >= 0) optionIndex = idx
      }
      const option = item.options[optionIndex]
      return {
        attribute: item.id,
        attributeOption: option?.id ?? '',
        cost: option?.cost,
      }
    })
  }

  function setTemplateId(id: string | null): void {
    templateId.value = id
  }

  function syncPageDisplay(activePageId: string): void {
    listPosition.value = listPosition.value.map((p) => ({
      ...p,
      display: p._id === activePageId,
    }))
    if (detail.value?.listPosition) {
      detail.value = {
        ...detail.value,
        listPosition: detail.value.listPosition.map((p) => ({
          ...p,
          display: p._id === activePageId,
        })),
      }
    }
  }

  /**
   * Đặt listOption.default theo attributeOption — trước khi swap mockup background.
   */
  function setDefaultListOption(attributeOptionId: string, pageId?: string | null): void {
    const patch = (positions: ProductListPosition[]) =>
      positions.map((pos) => {
        if (pageId && pos._id !== pageId) return pos
        return {
          ...pos,
          listOption: pos.listOption?.map((opt) => ({
            ...opt,
            default: opt.attributeOption?._id === attributeOptionId,
          })),
        }
      })

    listPosition.value = patch(listPosition.value)
    if (detail.value?.listPosition) {
      detail.value = {
        ...detail.value,
        listPosition: patch(detail.value.listPosition),
      }
    }
  }

  function reset(): void {
    productId.value = null
    templateId.value = null
    detail.value = null
    listPosition.value = []
    listAttribute.value = []
    selectAttribute.value = []
  }

  return {
    productId,
    templateId,
    detail,
    listPosition,
    listAttribute,
    selectAttribute,
    loadDetail,
    applyFromDetail,
    syncPageDisplay,
    setDefaultListOption,
    setTemplateId,
    reset,
  }
})
