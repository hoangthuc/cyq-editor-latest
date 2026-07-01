<template>
  <div class="px-3 pb-6 text-sm text-shell-muted">
    <p class="mb-2">
      {{ t('editor.panel') }} <span class="text-editor-accent">{{ name }}</span>.
    </p>
    <p class="text-shell-subtle">{{ note }}</p>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

defineProps<{ name: string; note: string }>()
</script>
