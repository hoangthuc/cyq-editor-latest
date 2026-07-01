<template>
  <div>
    <div
      v-if="!hideHeader"
      class="title relative mb-4 flex h-[30px] items-center justify-between px-2.5 pt-2.5"
    >
      <h2 class="m-0 text-sm font-bold">{{ title }}</h2>
      <button type="button" class="close cursor-pointer" :aria-label="t('editor.close')" @click="emit('close')">
        <img src="/assets/icons/close.svg" alt="" class="h-4 w-4" />
      </button>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{
  title?: string
  hideHeader?: boolean
}>()

const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
</script>
