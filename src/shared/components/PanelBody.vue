<template>
  <div class="flex min-h-0 flex-1 flex-col text-shell-text">
    <div
      class="title relative flex h-10 shrink-0 items-center justify-between border-b border-shell-border px-3"
    >
      <h2 class="m-0 text-sm font-semibold">{{ title }}</h2>
      <button type="button" class="close cursor-pointer p-1" :aria-label="t('editor.close')" @click="emit('close')">
        <img src="/assets/icons/close.svg" alt="" class="h-4 w-4" />
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto pt-3 editor-scroll">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>
