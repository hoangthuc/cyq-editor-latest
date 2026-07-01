<template>
  <!-- Desktop -->
  <div
    v-if="!isMobile"
    class="component-tool absolute top-[62px] right-[10px] z-10 h-[calc(100vh-64px)] w-[260px] overflow-y-auto rounded bg-panel-bg text-panel-text panel-shadow editor-scroll"
  >
    <ToolPanelBody :title="title" @close="panels.closeTool()">
      <component :is="toolComponent" v-if="toolComponent" />
    </ToolPanelBody>
  </div>

  <!-- Mobile bottom sheet -->
  <BottomSheet v-else :open="Boolean(panels.toolDisplay)" :title="title" show-close @close="panels.closeTool()">
    <ToolPanelBody hide-header>
      <component :is="toolComponent" v-if="toolComponent" />
    </ToolPanelBody>
  </BottomSheet>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import { usePanelsStore } from '@/shared/stores/panels'
import { useI18n } from 'vue-i18n'
import { useBreakpoint } from '@/shared/composables/useBreakpoint'
import BottomSheet from '@/shared/components/BottomSheet.vue'
import ToolPanelBody from '@/shared/components/ToolPanelBody.vue'
import ToolTextEffect from '@/features/text/tools/ToolTextEffect.vue'
import ToolTextTransformation from '@/features/text/tools/ToolTextTransformation.vue'
import ToolFont from '@/features/text/tools/ToolFont.vue'
import ToolEditText from '@/features/text/tools/ToolEditText.vue'
import ToolTextShadow from '@/features/text/tools/ToolTextShadow.vue'
import ToolTextStroke from '@/features/text/tools/ToolTextStroke.vue'
import ToolColor from '@/features/tools/ToolColor.vue'
import ToolPhotoReplace from '@/features/photo/tools/ToolPhotoReplace.vue'
import ToolPhotoCrop from '@/features/photo/tools/ToolPhotoCrop.vue'
import ToolPhotoFilter from '@/features/photo/tools/ToolPhotoFilter.vue'

const panels = usePanelsStore()
const { t } = useI18n()
const { isMobile } = useBreakpoint()
const name = computed(() => panels.toolDisplay ?? '')

const titleKeys: Record<string, string> = {
  ToolColor: 'editor.color',
  ToolFont: 'editor.font',
  ToolEditText: 'tool.text.editTitle',
  ToolTextShadow: 'editor.shadow',
  ToolTextStroke: 'editor.stroke',
  ToolTextEffect: 'editor.effect',
  ToolTextTransformation: 'editor.transformation',
  ToolPhotoFilter: 'tool.filter',
  ToolPhotoCrop: 'tool.photo.crop',
  ToolPhotoReplace: 'tool.photo.replace',
}

const title = computed(() => {
  const key = titleKeys[name.value]
  return key ? t(key) : name.value
})

const registry: Record<string, Component> = {
  ToolColor,
  ToolFont,
  ToolEditText,
  ToolTextShadow,
  ToolTextStroke,
  ToolTextEffect,
  ToolTextTransformation,
  ToolPhotoFilter,
  ToolPhotoCrop,
  ToolPhotoReplace,
}

const toolComponent = computed(() => registry[name.value] ?? null)
</script>
