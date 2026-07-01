<template>
  <div class="flex flex-col items-center gap-3" :class="wrapperClass">
    <div
      class="animate-spin rounded-full border-4 border-shell-border border-t-editor-active"
      :class="sizeClass"
      role="status"
      :aria-label="t('editor.loading')"
    />
    <p v-if="message" class="text-sm text-panel-muted">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    message?: string
    size?: 'sm' | 'md' | 'lg'
    wrapperClass?: string
  }>(),
  { size: 'md' },
)

const sizeClass = computed(() => {
  if (props.size === 'sm') return 'h-6 w-6'
  if (props.size === 'lg') return 'h-12 w-12'
  return 'h-10 w-10'
})
</script>
