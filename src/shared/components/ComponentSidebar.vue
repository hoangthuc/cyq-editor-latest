<template>
  <!-- Desktop: sidebar trái -->
  <aside
    v-if="!isMobile"
    class="component-sidebar absolute top-0 left-[110px] z-[9] flex h-screen w-[361px] flex-col bg-shell-surface text-shell-text"
  >
    <PanelBody :title="title" @close="panels.closeComponent()">
      <component :is="panel" v-bind="panelProps" />
    </PanelBody>
  </aside>

  <!-- Mobile: bottom sheet -->
  <BottomSheet
    v-else
    :open="Boolean(panels.componentDisplay)"
    :title="title"
    show-close
    @close="onClose"
  >
    <div class="bg-shell-surface px-1 pb-4 text-shell-text">
      <component :is="panel" v-bind="panelProps" />
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { usePanelsStore } from '@/shared/stores/panels'
import { useI18n } from 'vue-i18n'
import { useBreakpoint } from '@/shared/composables/useBreakpoint'
import { useMobilePanelsStore } from '@/shared/stores/mobilePanels'
import BottomSheet from '@/shared/components/BottomSheet.vue'
import PanelBody from '@/shared/components/PanelBody.vue'
import TemplatePanel from '@/features/template/components/TemplatePanel.vue'
import BackgroundPanel from '@/features/background/components/BackgroundPanel.vue'
import ElementsPanel from '@/features/elements/components/ElementsPanel.vue'
import UploadPanel from '@/features/upload/components/UploadPanel.vue'
import NotMigratedPanel from '@/shared/components/NotMigratedPanel.vue'

const panels = usePanelsStore()
const mobilePanels = useMobilePanelsStore()
const { t } = useI18n()
const { isMobile } = useBreakpoint()

const name = computed(() => panels.componentDisplay ?? '')

const titleKeys: Record<string, string> = {
  ProductEdit: 'menu.product',
  Template: 'menu.templates',
  Background: 'menu.background',
  Elements: 'menu.elements',
  AI: 'menu.ai',
  Upload: 'menu.upload',
}
const title = computed(() => {
  const key = titleKeys[name.value]
  return key ? t(key) : name.value
})

const registry: Record<string, unknown> = {
  Template: TemplatePanel,
  Background: BackgroundPanel,
  Elements: ElementsPanel,
  Upload: UploadPanel,
}

const panel = computed(() => registry[name.value] ?? NotMigratedPanel)

const panelProps = computed(() =>
  registry[name.value]
    ? {}
    : { name: title.value, note: t('editor.notMigratedNote') },
)

function onClose(): void {
  panels.closeComponent()
}

watch(
  () => panels.componentDisplay,
  (value) => {
    if (value && isMobile.value) mobilePanels.closeAuxiliary()
  },
)
</script>
