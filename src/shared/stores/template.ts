import { defineStore } from 'pinia'
import { ref } from 'vue'
import { templateService } from '@/core/api/services'
import type { ApiResult, TemplateCategory, TemplateSummary } from '@/core/api/services'

/** Một category template kèm danh sách template con (Template.vue cũ: getTemplate). */
export interface TemplateCategoryGroup {
  id: string
  publicId: string
  name: string
  list: TemplateSummary[]
}

/**
 * Store quản lý template list/current — thay cho các biến rời rạc trong
 * Template.vue + globalData (templateId/template) cũ.
 */
export const useTemplateStore = defineStore('template', () => {
  const groups = ref<TemplateCategoryGroup[]>([])
  const categoryGroups = ref<TemplateCategoryGroup[]>([])
  const categoryTemplates = ref<TemplateSummary[]>([])
  const currentCategory = ref<TemplateCategory | null>(null)
  const parentCategory = ref<TemplateCategory | null>(null)
  const loading = ref(false)
  const currentTemplateId = ref<string | null>(null)
  const currentTemplate = ref<Record<string, unknown> | null>(null)

  function categoryFromResponse(res: ApiResult<TemplateCategory>): TemplateCategory | null {
    const category = (res.data ?? res) as TemplateCategory
    return category?._id && category.publicId ? category : null
  }

  async function groupsForCategories(categories: TemplateCategory[]): Promise<TemplateCategoryGroup[]> {
    const previews = await Promise.all(
      categories.map(async (cat) => {
        const listRes = await templateService.list({ category: [cat._id] }, { perPage: 3 })
        const list = (listRes.result ? (listRes.data as TemplateSummary[]) : []) ?? []
        return list.length
          ? { id: cat._id, publicId: cat.publicId, name: cat.name, list }
          : null
      }),
    )
    return previews.filter((item): item is TemplateCategoryGroup => Boolean(item))
  }

  /** Lấy category + vài template mỗi category (logic getTemplate cũ, perPage=3). */
  async function loadList(): Promise<void> {
    loading.value = true
    try {
      currentCategory.value = null
      parentCategory.value = null
      categoryGroups.value = []
      categoryTemplates.value = []
      const catRes = await templateService.categoryList({ parent: null })
      const categories = (catRes.result ? (catRes.data as TemplateCategory[]) : []) ?? []
      groups.value = await groupsForCategories(categories)
    } finally {
      loading.value = false
    }
  }

  /** Lấy category detail + subcategory preview + toàn bộ templates của category. */
  async function loadCategory(publicId: string, perPage = 24): Promise<void> {
    loading.value = true
    try {
      const detailRes = await templateService.categoryDetail(publicId)
      const detail = categoryFromResponse(detailRes)
      if (!detail) {
        currentCategory.value = null
        parentCategory.value = null
        categoryGroups.value = []
        categoryTemplates.value = []
        return
      }

      currentCategory.value = detail
      parentCategory.value = null

      const parent = detail.parent
      const parentPublicId = typeof parent === 'string' ? parent : parent?.publicId
      if (parentPublicId) {
        const parentRes = await templateService.categoryDetail(parentPublicId)
        parentCategory.value = categoryFromResponse(parentRes)
      }

      const childRes = await templateService.categoryList({ parent: detail._id })
      const children = (childRes.result ? (childRes.data as TemplateCategory[]) : []) ?? []
      categoryGroups.value = await groupsForCategories(children)

      const templateRes = await templateService.list({ category: [detail._id] }, { perPage })
      categoryTemplates.value =
        templateRes.result && Array.isArray(templateRes.data)
          ? (templateRes.data as TemplateSummary[])
          : []
    } finally {
      loading.value = false
    }
  }

  async function fetchDetail(publicId: string): Promise<Record<string, unknown> | null> {
    const res = await templateService.detail(publicId)
    if (!res.result) return null
    currentTemplateId.value = publicId
    currentTemplate.value = res as Record<string, unknown>
    return currentTemplate.value
  }

  function setCurrent(publicId: string, template: Record<string, unknown>): void {
    currentTemplateId.value = publicId
    currentTemplate.value = template
  }

  return {
    groups,
    categoryGroups,
    categoryTemplates,
    currentCategory,
    parentCategory,
    loading,
    currentTemplateId,
    currentTemplate,
    loadList,
    loadCategory,
    fetchDetail,
    setCurrent,
  }
})
