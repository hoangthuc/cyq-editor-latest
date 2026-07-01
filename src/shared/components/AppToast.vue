<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed top-14 right-4 left-4 z-[105] flex flex-col items-end gap-2 md:top-4 md:left-auto md:w-full md:max-w-sm"
      aria-live="polite"
      aria-relevant="additions"
    >
      <TransitionGroup name="toast">
        <div
          v-for="item in ui.toasts"
          :key="item.id"
          class="pointer-events-auto flex w-full items-start gap-3 rounded-lg bg-panel-bg p-4 text-panel-text shadow-lg ring-1 ring-panel-border"
          role="status"
        >
          <div
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
            :class="iconBgClass(item.variant)"
            aria-hidden="true"
          >
            <span class="text-sm leading-none" :class="iconTextClass(item.variant)">
              {{ iconChar(item.variant) }}
            </span>
          </div>

          <div class="min-w-0 flex-1 pt-0.5">
            <p v-if="item.title" class="text-sm font-semibold text-panel-text">{{ item.title }}</p>
            <p
              class="text-sm text-panel-muted"
              :class="{ 'mt-0.5 whitespace-pre-line': item.title, 'whitespace-pre-line': !item.title }"
            >
              {{ item.message }}
            </p>
          </div>

          <button
            type="button"
            class="shrink-0 rounded p-1 text-panel-muted transition hover:bg-shell-hover hover:text-panel-text"
            :aria-label="t('editor.close')"
            @click="ui.dismissToast(item.id)"
          >
            ×
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useUiStore, type DialogVariant } from '@/shared/stores/ui'
import { useI18n } from 'vue-i18n'

const ui = useUiStore()
const { t } = useI18n()

function iconChar(variant: DialogVariant): string {
  const icons: Record<DialogVariant, string> = {
    info: 'i',
    success: '✓',
    warning: '!',
    danger: '✕',
  }
  return icons[variant]
}

function iconBgClass(variant: DialogVariant): string {
  const map: Record<DialogVariant, string> = {
    info: 'bg-editor-active/15',
    success: 'bg-editor-header/15',
    warning: 'bg-editor-accent/25',
    danger: 'bg-red-500/15',
  }
  return map[variant]
}

function iconTextClass(variant: DialogVariant): string {
  const map: Record<DialogVariant, string> = {
    info: 'text-editor-active font-bold',
    success: 'text-editor-header font-bold',
    warning: 'text-editor-header-dark font-bold',
    danger: 'text-red-600 font-bold',
  }
  return map[variant]
}
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(1rem);
}
.toast-move {
  transition: transform 0.25s ease;
}
</style>
