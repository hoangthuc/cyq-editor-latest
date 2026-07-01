<template>
  <ElementHeadBar>
    <ItemHead :label="t('editor.text')" title />

    <ItemHead :label="t('editor.color')">
      <span
        class="head-swatch inline-block cursor-pointer rounded border border-[#ccc]"
        :style="{ backgroundColor: toolColor.color }"
        data-tool="ToolColor"
        @click="redirectTool"
      />
    </ItemHead>

    <ItemHead :label="t('editor.effect')" data-tool="ToolTextEffect" @label-click="redirectTool" />
    <ItemHead :label="t('editor.transformation')" data-tool="ToolTextTransformation" @label-click="redirectTool" />

    <ItemHead :label="t('editor.font')">
      <span
        class="cursor-pointer rounded px-1 py-0.5 font-bold transition-colors duration-150 hover:bg-chrome-hover hover:text-editor-active"
        data-tool="ToolFont"
        @click="redirectTool"
      >
        {{ toolFont.value }}
      </span>
    </ItemHead>

    <ItemHead :label="t('editor.edit')" data-tool="ToolEditText" @label-click="redirectTool" />

    <ItemHead :label="t('editor.style')" @label-click="showStyle">
      <template v-if="toolStyle.display">
        <button
          v-for="item in toolStyle.list"
          :key="item.name"
          type="button"
          class="item-head-span"
          :data-type="item.name"
          @click="onStyle"
        >
          <img :data-type="item.name" :src="item.icon" alt="" />
        </button>
        <button type="button" class="item-head-span" @click="showStyle">
          <img :src="closeToolIcon" :alt="t('editor.close')" />
        </button>
      </template>
    </ItemHead>

    <ItemHead :label="t('editor.textAlign')" @label-click="showTextAlign">
      <template v-if="toolTextAlign.display">
        <button
          v-for="item in toolTextAlign.list"
          :key="item.value"
          type="button"
          class="item-head-span"
          :data-type="item.value"
          @click="onTextAlign"
        >
          <img :data-type="item.value" :src="item.icon" alt="" />
        </button>
        <button type="button" class="item-head-span" @click="showTextAlign">
          <img :src="closeToolIcon" :alt="t('editor.close')" />
        </button>
      </template>
    </ItemHead>

    <ItemHead :label="t('editor.shadow')" data-tool="ToolTextShadow" @label-click="redirectTool" />
    <ItemHead :label="t('editor.stroke')" data-tool="ToolTextStroke" @label-click="redirectTool" />

    <ElementCommonActions v-bind="textActionsBind" />
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useSelectionStore } from '@/shared/stores/selection'
import { toggleTextStyle, setTextAlign, removeTextWithLinked } from '@/core/canvas/canvasTextOps'
import { useElementCommonTools } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'
import ElementCommonActions from './ElementCommonActions.vue'

const editor = useEditorStore()
const selection = useSelectionStore()

const common = useElementCommonTools()
const { closeToolIcon, actionsBind, initCommonTools, redirectTool, t } = common

const toolColor = reactive({ color: '#000000' })
const toolFont = reactive({ value: 'Roboto' })
const toolStyle = reactive({
  display: false,
  list: [
    { icon: '/assets/icons/bold.svg', name: 'fontWeight' },
    { icon: '/assets/icons/italic.svg', name: 'fontStyle' },
    { icon: '/assets/icons/underline.svg', name: 'underline' },
    { icon: '/assets/icons/line_all.svg', name: 'lineall' },
    { icon: '/assets/icons/overline.svg', name: 'overline' },
    { icon: '/assets/icons/line_through.svg', name: 'linethrough' },
    { icon: '/assets/icons/upercase.svg', name: 'uppercase' },
    { icon: '/assets/icons/lowercase.svg', name: 'lowercase' },
  ],
})
const toolTextAlign = reactive({
  display: false,
  list: [
    { icon: '/assets/icons/text_center.svg', value: 'center' },
    { icon: '/assets/icons/text_left.svg', value: 'left' },
    { icon: '/assets/icons/text_right.svg', value: 'right' },
    { icon: '/assets/icons/text_justify.svg', value: 'justify' },
  ],
})

const textActionsBind = computed(() => ({
  ...actionsBind.value,
  removeObject: () => {
    const obj = editor.canvas?.getActiveObject()
    if (obj) removeTextWithLinked(obj)
  },
}))

function syncText(): void {
  initCommonTools()
  const obj = editor.canvas?.getActiveObject() as { fill?: string; fontFamily?: string } | undefined
  if (!obj) return
  if (typeof obj.fill === 'string') toolColor.color = obj.fill
  toolFont.value = obj.fontFamily || 'Roboto'
}

onMounted(syncText)
watch(() => selection.activeId, syncText)

function showStyle(): void {
  toolStyle.display = !toolStyle.display
}
function onStyle(e: Event): void {
  const obj = editor.canvas?.getActiveObject()
  const name = (e.target as HTMLElement).getAttribute('data-type')
  if (obj && name) toggleTextStyle(obj, name)
}

function showTextAlign(): void {
  toolTextAlign.display = !toolTextAlign.display
}
function onTextAlign(e: Event): void {
  const obj = editor.canvas?.getActiveObject()
  const value = (e.target as HTMLElement).getAttribute('data-type')
  if (obj && value) setTextAlign(obj, value)
}
</script>
