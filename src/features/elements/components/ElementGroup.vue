<template>
  <ElementHeadBar>
    <ItemHead :label="t('editor.group')" title />
    <ItemHead :label="t('editor.ungroup')" @label-click="onUngroup" />
    <ItemHead :label="t('editor.color')">
      <span
        v-for="(item, idx) in toolColor.list"
        :key="idx"
        class="head-swatch inline-block cursor-pointer rounded border border-[#ccc]"
        :style="{ backgroundColor: item }"
        data-tool="ToolColor"
        @click="redirectTool"
      />
      <span
        v-if="toolColor.list.length > 4"
        class="cursor-pointer text-[#276382]"
        data-tool="ToolColor"
        @click="redirectTool"
      >
        {{ t('editor.moreEllipsis') }}
      </span>
    </ItemHead>
    <ElementCommonActions v-bind="actionsBind" />
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { ungroup } from '@/core/canvas/canvasElementOps'
import { collectFillColors } from '@/core/canvas/canvasColorUtils'
import type { Group } from '@/core/fabric/fabricAdapter'
import { useElementCommonTools } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'
import ElementCommonActions from './ElementCommonActions.vue'

const editor = useEditorStore()
const { initCommonTools, redirectTool, actionsBind, t } = useElementCommonTools()
const toolColor = reactive({ list: [] as string[] })

onMounted(() => {
  initCommonTools()
  const group = editor.canvas?.getActiveObject() as Group | undefined
  if (!group || group.type !== 'group') return
  const colors = collectFillColors(group.getObjects())
  toolColor.list = colors.length > 5 ? colors.slice(0, 5) : colors
})

function onUngroup(): void {
  if (editor.canvas) ungroup(editor.canvas)
}
</script>
