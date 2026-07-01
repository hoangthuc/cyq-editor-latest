<template>
  <div class="flex h-full flex-col">
    <!-- Search (giống .search-form trong Picture/Photo/Text cũ) -->
    <div v-if="searchable" class="px-3 pb-2">
      <div class="relative">
        <input
          v-model="keyword"
          type="text"
          :placeholder="t('editor.search')"
          class="w-full rounded bg-shell-field px-3 py-2 pr-8 text-sm text-shell-text outline-none ring-1 ring-shell-border focus:ring-editor-active"
          @keyup.enter="reload"
        />
        <img
          src="/assets/icons/search.svg"
          alt="search"
          class="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 opacity-60"
        />
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll">
      <p v-if="loading" class="py-4 text-center text-sm text-shell-muted">{{ t('editor.loading') }}…</p>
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
            class="h-full w-full object-contain"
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
import type { ApiResult, MediaListItem } from '@/core/api/services'

const props = defineProps<{
  load: (keyword: string) => Promise<ApiResult<MediaListItem[]>>
  getUrl: (item: MediaListItem) => string
  onSelect: (url: string) => void | Promise<void>
  searchable?: boolean
}>()

const { t } = useI18n()
const keyword = ref('')
const items = ref<MediaListItem[]>([])
const loading = ref(false)

async function reload(): Promise<void> {
  loading.value = true
  try {
    const res = await props.load(keyword.value)
    items.value = res.result && Array.isArray(res.data) ? res.data : []
  } finally {
    loading.value = false
  }
}

async function onPick(item: MediaListItem): Promise<void> {
  const url = props.getUrl(item)
  if (url) await props.onSelect(url)
}

onMounted(reload)
</script>
