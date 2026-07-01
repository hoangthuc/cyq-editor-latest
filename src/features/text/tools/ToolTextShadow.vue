<template>
  <div class="space-y-4 px-3 pb-6 text-panel-text">
    <div v-for="field in shadowFields" :key="field.key">
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t(field.labelKey) }}</span>
        <span class="font-semibold text-panel-text">{{ state[field.key] }}</span>
      </label>
      <input
        type="range"
        class="w-full"
        :min="field.min"
        :max="field.max"
        :step="field.step"
        :value="state[field.key]"
        @input="onShadow(field.key, $event)"
      />
    </div>
    <div>
      <label class="mb-1 block text-xs text-panel-muted">{{ t('editor.color') }}</label>
      <input type="color" class="h-8 w-full" :value="state.color" @input="onColor" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { Shadow } from '@/core/fabric/fabricAdapter'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const editor = useEditorStore()

const state = reactive({ blur: 0, offsetX: 0, offsetY: 0, color: '#000000' })

const shadowFields = [
  { key: 'blur' as const, labelKey: 'tool.text.effect.blur', min: -20, max: 20, step: 0.1 },
  { key: 'offsetX' as const, labelKey: 'tool.text.field.positionX', min: -20, max: 20, step: 0.1 },
  { key: 'offsetY' as const, labelKey: 'tool.text.field.positionY', min: -20, max: 20, step: 0.1 },
]

onMounted(() => {
  const obj = editor.canvas?.getActiveObject() as {
    shadow?: { blur?: number; offsetX?: number; offsetY?: number; color?: string }
    fill?: string
  }
  if (!obj) return
  if (obj.shadow) {
    state.blur = obj.shadow.blur ?? 0
    state.offsetX = obj.shadow.offsetX ?? 0
    state.offsetY = obj.shadow.offsetY ?? 0
    state.color = String(obj.shadow.color ?? '#000000')
  } else if (typeof obj.fill === 'string') {
    state.color = obj.fill
  }
})

function applyShadow(): void {
  const canvas = editor.canvas
  const obj = canvas?.getActiveObject()
  if (!canvas || !obj) return
  obj.set(
    'shadow',
    new Shadow({
      blur: state.blur,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
      color: state.color,
    }),
  )
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

function onShadow(key: keyof typeof state, e: Event): void {
  state[key] = Number((e.target as HTMLInputElement).value) as never
  applyShadow()
}

function onColor(e: Event): void {
  state.color = (e.target as HTMLInputElement).value
  applyShadow()
}
</script>
