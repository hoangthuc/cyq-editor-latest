<template>
  <Teleport to="body">
    <Transition name="sheet-fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[60] flex flex-col justify-end md:hidden"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <button
          type="button"
          class="absolute inset-0 bg-black/40"
          :aria-label="t('editor.close')"
          @click="emit('close')"
        />

        <Transition name="sheet-slide">
          <div
            v-if="open"
            class="relative z-10 flex max-h-[min(75vh,640px)] flex-col rounded-t-2xl bg-white text-black shadow-2xl"
          >
            <div class="flex shrink-0 items-center justify-center pt-2 pb-1">
              <span class="h-1 w-10 rounded-full bg-black/15" aria-hidden="true" />
            </div>

            <div
              v-if="title || showClose"
              class="flex shrink-0 items-center justify-between border-b border-black/10 px-4 pb-2"
            >
              <h2 v-if="title" class="m-0 text-sm font-bold">{{ title }}</h2>
              <span v-else class="flex-1" />
              <button
                v-if="showClose"
                type="button"
                class="cursor-pointer p-1"
                :aria-label="t('editor.close')"
                @click="emit('close')"
              >
                <img src="/assets/icons/close.svg" alt="" class="h-4 w-4" />
              </button>
            </div>

            <div class="min-h-0 flex-1 overflow-y-auto editor-scroll">
              <slot />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  open: boolean
  title?: string
  showClose?: boolean
}>()

const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>

<style scoped>
.sheet-fade-enter-active,
.sheet-fade-leave-active {
  transition: opacity 0.2s ease;
}
.sheet-fade-enter-from,
.sheet-fade-leave-to {
  opacity: 0;
}

.sheet-slide-enter-active,
.sheet-slide-leave-active {
  transition: transform 0.25s ease;
}
.sheet-slide-enter-from,
.sheet-slide-leave-to {
  transform: translateY(100%);
}
</style>
