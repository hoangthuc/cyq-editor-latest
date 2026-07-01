<template>
  <div class="px-3 pb-6 text-panel-text">
    <div v-if="listColor.length" class="mb-3 grid grid-cols-5 gap-2">
      <button
        v-for="c in listColor"
        :key="c"
        type="button"
        class="aspect-square rounded border-2"
        :class="oldColor === c ? 'border-panel-text' : 'border-transparent'"
        :style="{ backgroundColor: c }"
        :data-color="c"
        @click="selectSwatch"
      />
    </div>

    <select v-if="palettes.length" class="mb-3 w-full rounded border border-panel-border px-2 py-1 text-xs" @change="onPalette">
      <option v-for="p in palettes" :key="p._id" :value="p._id">{{ translateContent(p.name) }}</option>
    </select>

    <div class="mb-3 grid grid-cols-5 gap-2">
      <button
        v-for="c in paletteColors"
        :key="c"
        type="button"
        class="aspect-square rounded border border-panel-border"
        :style="{ backgroundColor: c }"
        :data-color="c"
        @click="applyColor"
      />
    </div>

    <div class="flex items-center gap-2">
      <input type="color" class="h-8 w-12" :value="color" @input="onPicker" />
      <input type="text" class="flex-1 rounded border border-panel-border px-2 py-1 text-xs" :value="color" readonly />
    </div>
    <div class="mt-3">
      <label class="mb-1 block text-xs text-panel-muted">{{ t('editor.opacity') }}</label>
      <input type="range" min="0" max="1" step="0.01" :value="opacity" @input="onOpacity" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'
import { translateContent } from '@/shared/i18n/translateContent'
import { backgroundService } from '@/core/api/services'
import { collectFillColors, fillColorOnObject } from '@/core/canvas/canvasColorUtils'
import type { Group } from '@/core/fabric/fabricAdapter'

const { t } = useI18n()
const editor = useEditorStore()

const listColor = ref<string[]>([])
const oldColor = ref<string | null>(null)
const color = ref('#000000')
const opacity = ref(1)
const palettes = ref<{ _id: string; name: string; data: string[] }[]>([])
const paletteColors = ref<string[]>([])

onMounted(async () => {
  const obj = editor.canvas?.getActiveObject()
  if (!obj) return
  if (obj.type === 'group') {
    listColor.value = collectFillColors((obj as Group).getObjects())
  } else {
    const fill = obj.fill
    listColor.value = typeof fill === 'string' ? [fill] : []
  }
  if (listColor.value.length) {
    oldColor.value = listColor.value[0]
    color.value = listColor.value[0]
  }
  opacity.value = obj.opacity ?? 1
  await loadPalettes()
})

async function loadPalettes(): Promise<void> {
  const res = await backgroundService.colors()
  if (!res.result || !Array.isArray(res.data)) return
  palettes.value = res.data as { _id: string; name: string; data: string[] }[]
  if (palettes.value[0]?.data) paletteColors.value = palettes.value[0].data
}

function onPalette(e: Event): void {
  const id = (e.target as HTMLSelectElement).value
  const p = palettes.value.find((x) => x._id === id)
  if (p) paletteColors.value = p.data
}

function selectSwatch(e: Event): void {
  oldColor.value = (e.target as HTMLElement).getAttribute('data-color')
}

function applyColor(e: Event): void {
  const c = (e.target as HTMLElement).getAttribute('data-color')
  if (!c) return
  color.value = c
  fill()
}

function onPicker(e: Event): void {
  color.value = (e.target as HTMLInputElement).value
  fill()
}

function fill(): void {
  const obj = editor.canvas?.getActiveObject()
  if (!obj) return
  listColor.value = fillColorOnObject(obj, color.value, oldColor.value)
  oldColor.value = color.value
  editor.canvas?.requestRenderAll()
}

function onOpacity(e: Event): void {
  const obj = editor.canvas?.getActiveObject()
  if (!obj) return
  opacity.value = Number((e.target as HTMLInputElement).value)
  obj.set('opacity', opacity.value)
  editor.canvas?.fire('object:modified')
  editor.canvas?.requestRenderAll()
}
</script>
