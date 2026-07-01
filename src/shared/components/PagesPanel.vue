<template>
  <!-- Desktop: floating button -->
  <div class="component-page-product fixed right-[80px] bottom-[10px] z-[9] hidden text-center md:block">
    <div
      class="editor-fab mx-auto"
      data-tooltip-target="tooltip-pages-fab"
      data-tooltip-placement="top"
      :aria-label="t('editor.pages')"
      @click="desktopOpen = !desktopOpen"
    >
      <img src="/assets/icons/pages.svg" alt="" class="h-6 w-6" aria-hidden="true" />
    </div>
    <div
      id="tooltip-pages-fab"
      role="tooltip"
      class="tooltip invisible absolute z-10 inline-block rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white opacity-0 shadow-xs transition-opacity duration-300 dark:bg-gray-700"
    >
      {{ t('editor.pages') }}
      <div class="tooltip-arrow" data-popper-arrow></div>
    </div>
  </div>

  <!-- Desktop panel -->
  <div
    v-if="!isMobile && desktopOpen"
    class="component-tool tool-edit-page absolute top-[62px] right-[10px] z-20 h-[calc(100vh-64px)] w-[260px] overflow-y-auto rounded bg-panel-bg text-panel-text panel-shadow editor-scroll"
  >
    <PagesPanelBody @close="desktopOpen = false" />
  </div>

  <!-- Mobile bottom sheet -->
  <BottomSheet
    v-if="isMobile"
    :open="mobilePanels.pagesOpen"
    :title="t('editor.pages')"
    show-close
    @close="mobilePanels.closePages()"
  >
    <PagesPanelBody hide-header />
  </BottomSheet>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { initTooltips } from 'flowbite'
import { useI18n } from 'vue-i18n'
import { useBreakpoint } from '@/shared/composables/useBreakpoint'
import { useMobilePanelsStore } from '@/shared/stores/mobilePanels'
import BottomSheet from '@/shared/components/BottomSheet.vue'
import PagesPanelBody from '@/shared/components/PagesPanelBody.vue'

const desktopOpen = ref(false)
const { isMobile } = useBreakpoint()
const mobilePanels = useMobilePanelsStore()
const { t } = useI18n()

onMounted(() => {
  initTooltips()
})
</script>
