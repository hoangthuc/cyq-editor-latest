<template>
  <!-- Desktop: floating button -->
  <div class="component-layer-product fixed right-[10px] bottom-[10px] z-[9] hidden text-center md:block">
    <div
      class="editor-fab mx-auto"
      data-tooltip-target="tooltip-layer-fab"
      data-tooltip-placement="top"
      :aria-label="t('editor.layer.title')"
      @click="toggleDesktop"
    >
      <img src="/assets/icons/layer-icon.svg" alt="" class="h-6 w-6" aria-hidden="true" />
    </div>
    <div
      id="tooltip-layer-fab"
      role="tooltip"
      class="tooltip invisible absolute z-10 inline-block rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white opacity-0 shadow-xs transition-opacity duration-300 dark:bg-gray-700"
    >
      {{ t('editor.layer.title') }}
      <div class="tooltip-arrow" data-popper-arrow></div>
    </div>
  </div>

  <!-- Desktop panel -->
  <div
    v-if="!isMobile && desktopOpen"
    class="component-tool tool-edit-layer absolute top-[62px] right-[10px] z-20 h-[calc(100vh-64px)] w-[280px] overflow-y-auto rounded bg-panel-bg text-panel-text panel-shadow editor-scroll"
  >
    <LayerPanelBody @close="desktopOpen = false" />
  </div>

  <!-- Mobile bottom sheet -->
  <BottomSheet
    v-if="isMobile"
    :open="mobilePanels.layerOpen"
    :title="t('editor.layer.title')"
    show-close
    @close="mobilePanels.closeLayer()"
  >
    <LayerPanelBody hide-header />
  </BottomSheet>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { initTooltips } from 'flowbite'
import { useI18n } from 'vue-i18n'
import { useBreakpoint } from '@/shared/composables/useBreakpoint'
import { useMobilePanelsStore } from '@/shared/stores/mobilePanels'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { useLayersStore } from '@/shared/stores/layers'
import BottomSheet from '@/shared/components/BottomSheet.vue'
import LayerPanelBody from '@/shared/components/LayerPanelBody.vue'

const desktopOpen = ref(false)
const { isMobile } = useBreakpoint()
const mobilePanels = useMobilePanelsStore()
const editor = useEditorStore()
const pagesStore = usePagesStore()
const layers = useLayersStore()
const { t } = useI18n()

onMounted(() => {
  initTooltips()
})

function toggleDesktop(): void {
  desktopOpen.value = !desktopOpen.value
  if (desktopOpen.value) layers.refresh(editor.canvas, pagesStore.currentId)
}

watch(
  () => mobilePanels.layerOpen,
  (open) => {
    if (open) layers.refresh(editor.canvas, pagesStore.currentId)
  },
)
</script>
