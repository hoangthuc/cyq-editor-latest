<template>
  <div>
    <div
      v-if="!hideHeader"
      class="title relative mb-3 flex h-[30px] items-center justify-between px-2.5 pt-2.5"
    >
      <h2 class="m-0 text-sm font-bold">{{ t('editor.pages') }}</h2>
      <button type="button" class="close cursor-pointer" :aria-label="t('editor.close')" @click="emit('close')">
        <img src="/assets/icons/close.svg" alt="" class="h-4 w-4" />
      </button>
    </div>

    <div v-for="page in pagesStore.pages" :key="page._id" class="list-page px-3 pb-3 text-center">
      <label class="block text-left text-xs">{{ page.position }}</label>
      <img
        class="mt-1 max-h-[160px] w-full cursor-pointer rounded border-[3px] object-contain"
        :class="page.display ? 'border-editor-active' : 'border-[#595959]'"
        :src="page.thumbnail || thumbnailDefault"
        :alt="String(page.position ?? '')"
        @click="onSelectPage(page._id)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePagesStore } from '@/shared/stores/pages'
import { usePageActions } from '@/shared/composables/usePageActions'
import { useI18n } from 'vue-i18n'

defineProps<{ hideHeader?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const pagesStore = usePagesStore()
const { switchPage } = usePageActions()
const { t } = useI18n()

const thumbnailDefault = '/assets/images/thumbnail-default.png'

async function onSelectPage(pageId: string): Promise<void> {
  if (pagesStore.currentId === pageId) return
  await switchPage(pageId)
}
</script>
