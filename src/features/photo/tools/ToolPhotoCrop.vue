<template>
  <div class="space-y-4 px-3 pb-6 text-panel-text">
    <div class="grid grid-cols-4 gap-2">
      <button
        v-for="item in crops"
        :key="item.type"
        type="button"
        class="rounded border p-1"
        :class="activeType === item.type ? 'border-editor-header' : 'border-panel-border'"
        @click="setCrop(item.type)"
      >
        <img :src="item.img" class="h-10 w-full object-contain" alt="" />
      </button>
    </div>
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.scale') }}</span>
        <span>{{ scale }}</span>
      </label>
      <input type="range" min="0.1" :max="maxScale" step="0.1" :value="scale" @input="onScale" />
    </div>
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.left') }}</span>
        <span>{{ pathLeft }}</span>
      </label>
      <input type="range" :min="minLeft" :max="maxLeft" step="0.1" :value="pathLeft" @input="onLeft" />
    </div>
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.top') }}</span>
        <span>{{ pathTop }}</span>
      </label>
      <input type="range" :min="minTop" :max="maxTop" step="0.1" :value="pathTop" @input="onTop" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Circle, Rect } from '@/core/fabric/fabricAdapter'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const editor = useEditorStore()

const crops = [
  { img: '/assets/images/crop/ellipse.svg', type: 'ellipse' },
  { img: '/assets/images/crop/square.svg', type: 'square' },
  { img: '/assets/images/crop/round.svg', type: 'round' },
]
const activeType = ref('')
const scale = ref(1)
const maxScale = ref(8)
const pathLeft = ref(0)
const pathTop = ref(0)
const minLeft = ref(0)
const maxLeft = ref(0)
const minTop = ref(0)
const maxTop = ref(0)

onMounted(() => {
  const obj = editor.canvas?.getActiveObject() as {
    width?: number
    height?: number
    clipPath?: { scaleX?: number; left?: number; top?: number }
  }
  if (!obj) return
  scale.value = obj.clipPath?.scaleX ?? 1
  minLeft.value = (obj.width ?? 0) * -1
  maxLeft.value = obj.width ?? 0
  minTop.value = (obj.height ?? 0) * -1
  maxTop.value = obj.height ?? 0
  pathLeft.value = Number(obj.clipPath?.left ?? 0)
  pathTop.value = Number(obj.clipPath?.top ?? 0)
})

function setCrop(type: string): void {
  activeType.value = type
  const obj = editor.canvas?.getActiveObject()
  if (!obj) return
  const w = (obj.width ?? 100) / 2
  const h = (obj.height ?? 100) / 2
  const clip =
    type === 'ellipse' || type === 'round'
      ? new Circle({ radius: Math.min(w, h), originX: 'center', originY: 'center' })
      : new Rect({ width: w * 2, height: h * 2, originX: 'center', originY: 'center' })
  clip.set({ scaleX: scale.value, scaleY: scale.value, left: pathLeft.value, top: pathTop.value })
  obj.set('clipPath', clip)
  editor.canvas?.fire('object:modified')
  editor.canvas?.requestRenderAll()
}

function onScale(e: Event): void {
  scale.value = Number((e.target as HTMLInputElement).value)
  const obj = editor.canvas?.getActiveObject()
  if (obj?.clipPath) {
    obj.clipPath.set({ scaleX: scale.value, scaleY: scale.value })
    editor.canvas?.requestRenderAll()
  }
}

function onLeft(e: Event): void {
  pathLeft.value = Number((e.target as HTMLInputElement).value)
  const obj = editor.canvas?.getActiveObject()
  if (obj?.clipPath) {
    obj.clipPath.set('left', pathLeft.value)
    editor.canvas?.requestRenderAll()
  }
}

function onTop(e: Event): void {
  pathTop.value = Number((e.target as HTMLInputElement).value)
  const obj = editor.canvas?.getActiveObject()
  if (obj?.clipPath) {
    obj.clipPath.set('top', pathTop.value)
    editor.canvas?.requestRenderAll()
  }
}
</script>
