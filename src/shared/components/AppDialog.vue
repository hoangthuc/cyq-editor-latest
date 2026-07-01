<template>
  <Teleport to="body">
    <Transition name="ui-fade">
      <div
        v-if="ui.dialog.open"
        class="fixed inset-0 z-[110] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <button
          type="button"
          class="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          :aria-label="t('editor.close')"
          @click="onBackdrop"
        />

        <Transition name="ui-scale" appear>
          <div
            v-if="ui.dialog.open"
            class="relative w-full max-w-md overflow-hidden rounded-lg bg-panel-bg text-panel-text shadow-xl ring-1 ring-panel-border"
          >
            <div class="flex gap-4 p-6">
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                :class="iconBgClass"
                aria-hidden="true"
              >
                <span class="text-lg leading-none" :class="iconTextClass">{{ iconChar }}</span>
              </div>

              <div class="min-w-0 flex-1">
                <h3 :id="titleId" class="text-base font-semibold text-panel-text">
                  {{ displayTitle }}
                </h3>
                <p class="mt-2 whitespace-pre-line text-sm text-panel-muted">{{ ui.dialog.message }}</p>
              </div>
            </div>

            <div class="flex justify-end gap-2 border-t border-panel-border bg-shell-surface/50 px-6 py-4">
              <button
                v-if="ui.dialog.mode === 'confirm'"
                type="button"
                class="rounded-lg border border-panel-border px-4 py-2 text-sm text-panel-text transition hover:bg-shell-hover"
                @click="ui.closeDialog(false)"
              >
                {{ ui.dialog.cancelText ?? t('editor.cancel') }}
              </button>
              <button
                type="button"
                class="rounded-lg px-4 py-2 text-sm font-medium text-white transition"
                :class="confirmBtnClass"
                @click="ui.closeDialog(true)"
              >
                {{ ui.dialog.confirmText ?? t('editor.ok') }}
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUiStore, type DialogVariant } from '@/shared/stores/ui'
import { useI18n } from 'vue-i18n'

const ui = useUiStore()
const { t } = useI18n()

const titleId = 'app-dialog-title'

const displayTitle = computed(() => {
  if (ui.dialog.title) return ui.dialog.title
  const defaults: Record<DialogVariant, string> = {
    info: t('editor.information'),
    success: t('editor.success'),
    warning: t('editor.warning'),
    danger: t('editor.error'),
  }
  return defaults[ui.dialog.variant]
})

const iconChar = computed(() => {
  const icons: Record<DialogVariant, string> = {
    info: 'i',
    success: '✓',
    warning: '!',
    danger: '✕',
  }
  return icons[ui.dialog.variant]
})

const iconBgClass = computed(() => {
  const map: Record<DialogVariant, string> = {
    info: 'bg-editor-active/15',
    success: 'bg-editor-header/15',
    warning: 'bg-editor-accent/25',
    danger: 'bg-red-500/15',
  }
  return map[ui.dialog.variant]
})

const iconTextClass = computed(() => {
  const map: Record<DialogVariant, string> = {
    info: 'text-editor-active font-bold',
    success: 'text-editor-header font-bold',
    warning: 'text-editor-header-dark font-bold',
    danger: 'text-red-600 font-bold',
  }
  return map[ui.dialog.variant]
})

const confirmBtnClass = computed(() => {
  const map: Record<DialogVariant, string> = {
    info: 'bg-editor-active hover:brightness-110',
    success: 'bg-editor-header hover:bg-editor-header-dark',
    warning: 'bg-editor-accent text-editor-header-dark hover:brightness-105',
    danger: 'bg-red-600 hover:bg-red-700',
  }
  return map[ui.dialog.variant]
})

function onBackdrop(): void {
  ui.closeDialog(ui.dialog.mode === 'confirm' ? false : true)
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

.ui-scale-enter-active,
.ui-scale-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}
.ui-scale-enter-from,
.ui-scale-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
</style>
