<template>
  <Teleport to="body">
    <Transition name="ui-fade">
      <div
        v-if="ui.loading.active && ui.loading.scope === 'fullscreen'"
        class="fixed inset-0 z-[100] flex items-center justify-center bg-shell-bg/80 backdrop-blur-sm"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div
          class="flex flex-col items-center gap-4 rounded-xl bg-panel-bg px-8 py-6 panel-shadow ring-1 ring-panel-border"
        >
          <LoadingSpinner :message="message" size="lg" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/shared/stores/ui'
import { useI18n } from 'vue-i18n'
import LoadingSpinner from '@/shared/components/LoadingSpinner.vue'

const ui = useUiStore()
const { loading: loadingState } = storeToRefs(ui)
const { t } = useI18n()

const message = computed(() => {
  const raw = loadingState.value.message
  return raw ? `${t(raw)}…` : `${t('editor.loading')}…`
})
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
