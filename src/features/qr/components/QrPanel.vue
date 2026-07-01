<template>
  <div class="px-3 pb-6">
    <label class="mb-1 block text-xs text-shell-muted">{{ t('editor.content') }}</label>
    <input
      v-model="content"
      type="text"
      :placeholder="t('editor.enterContent')"
      class="mb-3 w-full rounded bg-shell-field px-3 py-2 text-sm text-shell-text outline-none ring-1 ring-shell-border focus:ring-editor-active"
      @input="generate"
    />

    <div v-if="image">
      <label class="mb-1 block text-xs text-shell-muted">{{ t('menu.qr') }}</label>
      <div class="relative inline-block rounded bg-white p-2">
        <img :src="image" :alt="t('menu.qr')" class="h-32 w-32" />
      </div>
      <button
        type="button"
        class="mt-3 block w-full rounded bg-editor-active px-3 py-2 text-sm font-medium text-white transition hover:opacity-90"
        @click="onInsert"
      >
        + {{ t('editor.insert') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import QRCode from 'qrcode'
import { useI18n } from 'vue-i18n'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { addImageFromUrl } from '@/core/canvas/canvasObjects'

const { t } = useI18n()
const editor = useEditorStore()
const pages = usePagesStore()

const content = ref('')
const image = ref<string | null>(null)

// CreateQR.vue cũ: QRCode.toDataURL(content) -> ảnh -> add vào canvas.
async function generate(): Promise<void> {
  if (!content.value) {
    image.value = null
    return
  }
  image.value = await QRCode.toDataURL(content.value)
}

async function onInsert(): Promise<void> {
  if (editor.canvas && image.value) {
    await addImageFromUrl(editor.canvas, image.value, pages.currentId)
  }
}
</script>
