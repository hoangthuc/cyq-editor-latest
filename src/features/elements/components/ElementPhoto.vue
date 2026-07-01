<template>
  <ElementHeadBar>
    <ItemHead :label="t('editor.photo')" title />
    <ItemHead :label="t('tool.photo.replace')" data-tool="ToolPhotoReplace" @label-click="redirectTool" />
    <ItemHead :label="t('tool.photo.crop')" data-tool="ToolPhotoCrop" @label-click="redirectTool" />
    <ItemHead :label="t('editor.filters')" data-tool="ToolPhotoFilter" @label-click="redirectTool" />
    <ItemHead :label="t('editor.setBackground')" @label-click="onSetBackground" />
    <ElementCommonActions v-bind="actionsBind" />
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { makeImageBackground } from '@/core/canvas/canvasBackgroundOps'
import { useElementCommonTools } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'
import ElementCommonActions from './ElementCommonActions.vue'

const editor = useEditorStore()
const { initCommonTools, redirectTool, actionsBind, t } = useElementCommonTools()

onMounted(() => initCommonTools())

function onSetBackground(): void {
  const canvas = editor.canvas
  const obj = canvas?.getActiveObject()
  if (canvas && obj) makeImageBackground(canvas, obj)
}
</script>
