<template>
  <TaggedMediaGridPanel
    :load-items="pictureService.list"
    :load-tags="pictureService.tags"
    :get-url="getUrl"
    :on-select="onSelect"
  />
</template>

<script setup lang="ts">
import TaggedMediaGridPanel from '@/shared/components/TaggedMediaGridPanel.vue'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { pictureService, type MediaListItem } from '@/core/api/services'
import { addMediaFromUrl } from '@/core/canvas/canvasObjects'

const editor = useEditorStore()
const pages = usePagesStore()

const getUrl = (item: MediaListItem): string => item.media?.url ?? ''

async function onSelect(url: string): Promise<void> {
  if (editor.canvas) await addMediaFromUrl(editor.canvas, url, pages.currentId)
}
</script>
