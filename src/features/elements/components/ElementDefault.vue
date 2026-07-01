<template>
  <ElementHeadBar>
    <ItemHead :label="t('menu.background')" title />

    <ItemHead :label="t('editor.color')">
      <span
        class="head-swatch inline-block cursor-pointer rounded border border-[#ccc]"
        :style="swatchStyle"
        @click="openBackground"
      />
    </ItemHead>

    <ItemHead :label="t('editor.image')">
      <button type="button" class="item-head-span" @click="openBackground">
        <img :src="state.imageUrl" class="thumbnail-image object-contain" alt="" />
      </button>
    </ItemHead>

    <ItemHead :label="t('editor.copy')" @label-click="onCopy" />
    <ItemHead :label="t('editor.paste')" @label-click="onPaste" />

    <ItemHead :label="t('editor.scale')" @label-click="toggleScale">
      <span>{{ state.scale }}</span>
      <input
        v-if="scaleOpen"
        type="range"
        min="0"
        max="10"
        step="0.001"
        class="w-[200px]"
        :value="state.scale"
        @input="onScale"
      />
      <button v-if="scaleOpen" type="button" class="item-head-span" @click="toggleScale">
        <img :src="CLOSE_TOOL_ICON" :alt="t('editor.close')" />
      </button>
    </ItemHead>

    <ItemHead :label="t('editor.top')">
      <input
        type="number"
        min="0"
        step="1"
        class="w-[50px] border-0 bg-transparent text-center text-chrome-muted outline-none"
        :value="state.top"
        @input="onTop"
      />
    </ItemHead>

    <ItemHead :label="t('editor.left')">
      <input
        type="number"
        min="0"
        step="1"
        class="w-[50px] border-0 bg-transparent text-center text-chrome-muted outline-none"
        :value="state.left"
        @input="onLeft"
      />
    </ItemHead>
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { usePanelsStore } from '@/shared/stores/panels'
import { useI18n } from 'vue-i18n'
import { copy, paste } from '@/core/canvas/canvasElementOps'
import {
  readBackgroundState,
  setBackgroundPosition,
  setBackgroundScale,
} from '@/core/canvas/canvasBackgroundOps'
import { CLOSE_TOOL_ICON } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'

const { t } = useI18n()
const editor = useEditorStore()
const panels = usePanelsStore()

const scaleOpen = ref(false)
const state = reactive({ color: null as string | null, imageUrl: '', scale: 1, top: 0, left: 0 })

const swatchStyle = computed(() =>
  state.color
    ? { backgroundColor: state.color }
    : { backgroundImage: 'url(/assets/images/transparent.svg)', backgroundSize: 'cover' },
)

function sync(): void {
  if (!editor.canvas) return
  const s = readBackgroundState(editor.canvas)
  state.color = s.color
  state.imageUrl = s.imageUrl
  state.scale = s.scale
  state.top = Math.round(s.top)
  state.left = Math.round(s.left)
}

onMounted(() => {
  if (panels.toolDisplay && panels.toolDisplay !== 'ToolTextTransformation') {
    panels.closeTool()
  }
  sync()
})

watch(() => editor.canvas, sync)

function openBackground(): void {
  panels.setComponent('menu.background')
}

function toggleScale(): void {
  scaleOpen.value = !scaleOpen.value
}

function onScale(e: Event): void {
  if (!editor.canvas) return
  const v = Number((e.target as HTMLInputElement).value)
  state.scale = v
  setBackgroundScale(editor.canvas, v)
}

function onTop(e: Event): void {
  if (!editor.canvas) return
  const v = Number((e.target as HTMLInputElement).value)
  state.top = v
  setBackgroundPosition(editor.canvas, v, state.left)
}

function onLeft(e: Event): void {
  if (!editor.canvas) return
  const v = Number((e.target as HTMLInputElement).value)
  state.left = v
  setBackgroundPosition(editor.canvas, state.top, v)
}

function onCopy(): void {
  if (editor.canvas) void copy(editor.canvas)
}

function onPaste(): void {
  if (editor.canvas) void paste(editor.canvas)
}
</script>
