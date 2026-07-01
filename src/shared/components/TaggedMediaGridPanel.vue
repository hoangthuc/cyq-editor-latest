<template>
  <div class="flex h-full flex-col">
    <div class="px-3 pb-2">
      <div class="relative">
        <input
          v-model="keyword"
          type="text"
          :placeholder="t('editor.search')"
          class="w-full rounded bg-shell-field px-3 py-2 pr-8 text-sm text-shell-text outline-none ring-1 ring-shell-border focus:ring-editor-active"
          @input="searchTags"
          @keyup.enter="searchItems"
        />
        <img
          src="/assets/icons/search.svg"
          alt="search"
          class="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 opacity-60"
        />
      </div>
    </div>

    <div v-if="tags.length" class="flex gap-2 overflow-x-auto px-3 pb-2 editor-scroll">
      <button
        v-for="tag in tags"
        :key="tag._id"
        type="button"
        class="shrink-0 rounded border border-shell-border px-2 py-1 text-xs text-shell-text transition hover:border-editor-active hover:text-shell-text"
        @dblclick="selectTag(tag)"
      >
        {{ translateContent(tag.name) }}
      </button>
    </div>

    <div v-if="selectedTags.length" class="flex flex-wrap gap-2 px-3 pb-2">
      <button
        v-for="tag in selectedTags"
        :key="tag._id"
        type="button"
        class="rounded bg-editor-active/20 px-2 py-1 text-xs text-shell-text ring-1 ring-editor-active/60"
        @click="clearTag(tag._id)"
      >
        {{ translateContent(tag.name) }} <span class="text-shell-muted">x</span>
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll" @scroll="onScroll">
      <p v-if="loading" class="py-4 text-center text-sm text-shell-muted">{{ t('editor.loading') }}...</p>
      <p v-else-if="!items.length" class="py-4 text-center text-sm text-shell-subtle">
        {{ t('editor.noData') }}
      </p>
      <div v-else class="grid grid-cols-3 gap-2">
        <button
          v-for="(item, idx) in items"
          :key="item._id ?? idx"
          type="button"
          class="aspect-square overflow-hidden rounded bg-white/5 ring-1 ring-shell-border transition hover:ring-editor-active"
          @click="onPick(item)"
        >
          <img
            :src="getUrl(item)"
            :alt="String(item._id ?? idx)"
            class="h-full w-full"
            :class="imageFit === 'cover' ? 'object-cover' : 'object-contain'"
            loading="lazy"
          />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { translateContent } from '@/shared/i18n/translateContent'
import type {
  ApiResult,
  ListFilter,
  ListQuery,
  MediaListItem,
  TagItem,
} from '@/core/api/services'

const props = withDefaults(
  defineProps<{
    loadItems: (filter: ListFilter, query: ListQuery) => Promise<ApiResult<MediaListItem[]>>
    loadTags: (filter: ListFilter) => Promise<ApiResult<TagItem[]>>
    getUrl: (item: MediaListItem) => string
    onSelect: (url: string, item: MediaListItem) => void | Promise<void>
    imageFit?: 'contain' | 'cover'
  }>(),
  {
    imageFit: 'contain',
  },
)

const { t } = useI18n()
const keyword = ref('')
const querySearch = ref(false)
const items = ref<MediaListItem[]>([])
const tags = ref<TagItem[]>([])
const selectedTags = ref<TagItem[]>([])
const loading = ref(false)
const perPage = ref(30)
const loadMore = ref(true)

function uniqueTags(list: TagItem[]): TagItem[] {
  return Array.from(new Map(list.map((tag) => [tag._id, tag])).values())
}

function responseTags(res: ApiResult<MediaListItem[]>): TagItem[] {
  return Array.isArray(res.tags) ? (res.tags as TagItem[]) : []
}

async function loadVisibleTags(): Promise<void> {
  const lastTag = selectedTags.value[selectedTags.value.length - 1]
  const filter: ListFilter = lastTag ? { parent: lastTag._id } : { isFeatured: 1 }
  const res = await props.loadTags(filter)
  tags.value = res.result && Array.isArray(res.data) ? uniqueTags(res.data) : []
}

async function loadVisibleItems(): Promise<ApiResult<MediaListItem[]>> {
  loading.value = true
  try {
    const filter: ListFilter = {}
    if (keyword.value && querySearch.value) filter.name = keyword.value
    if (selectedTags.value.length) filter.tags = selectedTags.value.map((tag) => tag._id)

    const res = await props.loadItems(filter, { page: 1, perPage: perPage.value })
    items.value = res.result && Array.isArray(res.data) ? res.data : []
    if (!res.result || !Array.isArray(res.data) || !res.data.length) loadMore.value = false
    return res
  } finally {
    loading.value = false
  }
}

function resetPaging(): void {
  perPage.value = 30
  loadMore.value = true
}

async function searchTags(): Promise<void> {
  resetPaging()
  if (!keyword.value) {
    await loadVisibleItems()
    await loadVisibleTags()
    return
  }

  const res = await props.loadTags({ name: keyword.value })
  tags.value = res.result && Array.isArray(res.data) ? uniqueTags(res.data) : []
}

async function searchItems(): Promise<void> {
  resetPaging()
  querySearch.value = true
  const res = await loadVisibleItems()
  const nextTags = responseTags(res)
  if (nextTags.length) tags.value = nextTags
  querySearch.value = false
  await loadVisibleTags()
}

async function selectTag(tag: TagItem): Promise<void> {
  resetPaging()
  if (!selectedTags.value.some((item) => item._id === tag._id)) {
    selectedTags.value.push(tag)
  }
  const res = await loadVisibleItems()
  const nextTags = responseTags(res)
  if (nextTags.length) tags.value = nextTags
  await loadVisibleTags()
}

async function clearTag(id: string): Promise<void> {
  selectedTags.value = selectedTags.value.filter((tag) => tag._id !== id)
  resetPaging()
  const res = await loadVisibleItems()
  const nextTags = responseTags(res)
  if (nextTags.length) tags.value = nextTags
  await loadVisibleTags()
}

async function onPick(item: MediaListItem): Promise<void> {
  const url = props.getUrl(item)
  if (url) await props.onSelect(url, item)
}

async function onScroll(event: Event): Promise<void> {
  const element = event.target as HTMLElement
  if (element.scrollHeight - element.scrollTop <= element.clientHeight && loadMore.value) {
    perPage.value += 10
    await loadVisibleItems()
  }
}

onMounted(async () => {
  await loadVisibleTags()
  await loadVisibleItems()
})
</script>
