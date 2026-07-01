<template>
  <div class="flex h-full flex-col">
    <div class="px-3 pb-3">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded bg-editor-active px-3 py-2 text-sm font-medium text-white transition hover:opacity-90"
        @click="onAddText"
      >
        <img src="/assets/icons/text.svg" alt="" class="h-4 w-4 object-contain" />
        {{ t('editor.addTextBox') }}
      </button>
    </div>

    <div class="border-t border-shell-border px-3 py-2 text-xs text-shell-muted">
      {{ t('editor.textImages') }}
    </div>

    <div class="min-h-0 flex-1">
      <TaggedMediaGridPanel
        :load-items="textService.images"
        :load-tags="textService.tags"
        :get-url="getUrl"
        :on-select="onSelect"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import TaggedMediaGridPanel from '@/shared/components/TaggedMediaGridPanel.vue'
import { useI18n } from 'vue-i18n'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { textService, type MediaListItem } from '@/core/api/services'
import { addMediaFromUrl, addTextBox } from '@/core/canvas/canvasObjects'

const { t } = useI18n()
const editor = useEditorStore()
const pages = usePagesStore()

// Text.vue cũ: addTextBox + getData('/text/images', filter).
function onAddText(): void {
  if (editor.canvas) addTextBox(editor.canvas, undefined, pages.currentId)
}

const getUrl = (item: MediaListItem): string => item.media?.url ?? ''

async function onSelect(url: string): Promise<void> {
  if (editor.canvas) await addMediaFromUrl(editor.canvas, url, pages.currentId)
}
</script>
