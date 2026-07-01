<template>
  <ElementHeadBar>
    <ItemHead :label="t('editor.path')" title />
    <ItemHead :label="t('editor.color')">
      <span
        class="head-swatch inline-block cursor-pointer rounded border border-[#ccc]"
        :style="{ backgroundColor: toolColor.color }"
        data-tool="ToolColor"
        @click="redirectTool"
      />
    </ItemHead>
    <ElementCommonActions v-bind="pathActionsBind" />
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { layerPath } from '@/core/canvas/canvasLayerOps'
import { useElementCommonTools } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'
import ElementCommonActions from './ElementCommonActions.vue'

const editor = useEditorStore()
const { initCommonTools, redirectTool, actionsBind, t } = useElementCommonTools()
const toolColor = reactive({ color: 'transparent' })

const pathActionsBind = computed(() => ({
  ...actionsBind.value,
  layerObject: (e: Event) => {
    const obj = editor.canvas?.getActiveObject()
    const type = (e.target as HTMLElement).getAttribute('data-type') as
      | 'up'
      | 'down'
      | 'top'
      | 'bottom'
    if (obj && type) layerPath(obj, type)
  },
}))

onMounted(() => {
  initCommonTools()
  const obj = editor.canvas?.getActiveObject() as { fill?: unknown } | undefined
  if (obj?.fill && typeof obj.fill === 'string') toolColor.color = obj.fill
})
</script>
