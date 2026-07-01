<template>
  <div class="space-y-4 px-3 pb-6 text-panel-text">
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.width') }}</span>
        <span class="font-semibold">{{ strokeWidth }}</span>
      </label>
      <input type="range" class="w-full" min="0" max="20" step="0.1" :value="strokeWidth" @input="onWidth" />
    </div>
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.dash') }}</span>
        <span class="font-semibold">{{ strokeDash }}</span>
      </label>
      <input type="range" class="w-full" min="0" max="5" step="0.1" :value="strokeDash" @input="onDash" />
    </div>
    <div>
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t('editor.gap') }}</span>
        <span class="font-semibold">{{ strokeGap }}</span>
      </label>
      <input type="range" class="w-full" min="0" max="5" step="0.1" :value="strokeGap" @input="onGap" />
    </div>
    <div>
      <label class="mb-1 block text-xs text-panel-muted">{{ t('tool.text.effect.colorStroke') }}</label>
      <input type="color" class="h-8 w-full" :value="stroke" @input="onStrokeColor" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const editor = useEditorStore()

const strokeWidth = ref(0)
const strokeDash = ref(0)
const strokeGap = ref(0)
const stroke = ref('#ffffff')

onMounted(() => {
  const obj = editor.canvas?.getActiveObject() as {
    strokeWidth?: number
    strokeDashArray?: number[]
    stroke?: string
    fill?: string
  }
  if (!obj) return
  strokeWidth.value = obj.strokeWidth ?? 0
  if (obj.strokeDashArray?.length) {
    strokeDash.value = obj.strokeDashArray[0] ?? 0
    strokeGap.value = obj.strokeDashArray[1] ?? 0
  }
  stroke.value = String(obj.stroke ?? obj.fill ?? '#ffffff')
})

function commit(): void {
  const canvas = editor.canvas
  const obj = canvas?.getActiveObject()
  if (!canvas || !obj) return
  obj.set({
    strokeWidth: strokeWidth.value,
    strokeDashArray: [strokeDash.value, strokeGap.value],
    stroke: stroke.value,
  })
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

function onWidth(e: Event): void {
  strokeWidth.value = Number((e.target as HTMLInputElement).value)
  commit()
}
function onDash(e: Event): void {
  strokeDash.value = Number((e.target as HTMLInputElement).value)
  commit()
}
function onGap(e: Event): void {
  strokeGap.value = Number((e.target as HTMLInputElement).value)
  commit()
}
function onStrokeColor(e: Event): void {
  stroke.value = (e.target as HTMLInputElement).value
  commit()
}
</script>
