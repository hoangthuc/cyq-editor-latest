<template>
  <!-- Tương đương src/layout/Preview.vue (#tool-show-preview). Hiển thị preview PNG + tải xuống. -->
  <Teleport to="body">
    <Transition name="ui-fade">
      <div
        v-if="preview.open"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        :aria-label="t('editor.preview')"
        @click.self="preview.close()"
      >
        <div
          class="relative max-h-[85vh] max-w-[85vw] overflow-auto rounded-lg bg-panel-bg p-6 text-panel-text shadow-xl ring-1 ring-panel-border"
        >
          <button
            type="button"
            class="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-shell-surface text-panel-muted transition hover:bg-shell-hover hover:text-panel-text"
            :aria-label="t('editor.close')"
            @click="preview.close()"
          >
            ×
          </button>

          <div v-if="preview.loading" class="flex min-w-[240px] items-center justify-center px-8 py-12">
            <LoadingSpinner :message="`${t('editor.creatingPreview')}…`" size="lg" />
          </div>

          <template v-else-if="preview.dataUrl">
            <div
              class="flex max-h-[60vh] items-center justify-center overflow-auto rounded border border-panel-border bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:20px_20px] p-2"
            >
              <img :src="preview.dataUrl" :alt="t('editor.preview')" class="max-h-[55vh] max-w-full object-contain" />
            </div>
            <div class="mt-4 flex justify-end gap-2">
              <button
                class="rounded-lg bg-editor-header px-4 py-2 text-sm text-white transition hover:bg-editor-header-dark"
                @click="onDownloadPng"
              >
                {{ t('editor.downloadPng') }}
              </button>
              <button
                class="rounded-lg border border-editor-header px-4 py-2 text-sm text-editor-header transition hover:bg-editor-header/10"
                @click="onDownloadSvg"
              >
                {{ t('editor.downloadSvg') }}
              </button>
            </div>
          </template>

          <p v-else class="px-8 py-12 text-center text-sm text-panel-muted">
            {{ t('editor.canvasEmpty') }}
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { usePreviewStore } from '@/shared/stores/preview'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'
import { downloadDataUrl } from '@/core/export/exportShared'
import { downloadCanvasSvg } from '@/core/export/exportSvg'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'

const preview = usePreviewStore()
const editor = useEditorStore()
const { t } = useI18n()

function onDownloadPng(): void {
  if (preview.dataUrl) downloadDataUrl(preview.dataUrl, 'Image.png')
}

function onDownloadSvg(): void {
  if (editor.canvas) downloadCanvasSvg(editor.canvas, 'Image.svg')
}
</script>

<style scoped>
.ui-fade-enter-active,
.ui-fade-leave-active {
  transition: opacity 0.2s ease;
}
.ui-fade-enter-from,
.ui-fade-leave-to {
  opacity: 0;
}
</style>
