<template>
  <TaggedMediaGridPanel
    :load-items="photoService.list"
    :load-tags="photoService.tags"
    :get-url="getUrl"
    :on-select="onSelect"
    image-fit="cover"
  />
</template>

<script setup lang="ts">
import TaggedMediaGridPanel from '@/shared/components/TaggedMediaGridPanel.vue'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { photoService, type MediaListItem } from '@/core/api/services'
import { addImageFromUrl } from '@/core/canvas/canvasObjects'

const editor = useEditorStore()
const pages = usePagesStore()

const getUrl = (item: MediaListItem): string => item.media?.url ?? ''

async function onSelect(url: string): Promise<void> {
  if (editor.canvas) await addImageFromUrl(editor.canvas, url, pages.currentId)
}
</script>
