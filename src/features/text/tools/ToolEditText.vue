<template>
  <div class="space-y-4 px-3 pb-6 text-panel-text">
    <div v-for="field in fields" :key="field.key">
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t(field.labelKey) }}</span>
        <span class="font-semibold text-panel-text">{{ values[field.key] }}</span>
      </label>
      <input
        type="range"
        class="w-full"
        :min="field.min"
        :max="field.max"
        :step="field.step"
        :value="values[field.key]"
        @input="onField(field.key, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'
import { setTextField } from '@/core/canvas/canvasTextOps'

const { t } = useI18n()
const editor = useEditorStore()

const values = reactive({
  fontSize: 40,
  fontWeight: 400,
  lineHeight: 1,
  charSpacing: 0,
  deltaY: 0,
})

const fields = [
  { key: 'fontSize' as const, labelKey: 'tool.text.field.size', min: 12, max: 200, step: 1 },
  { key: 'fontWeight' as const, labelKey: 'tool.text.field.weight', min: 100, max: 700, step: 100 },
  { key: 'lineHeight' as const, labelKey: 'tool.text.field.lineHeight', min: 1, max: 100, step: 1 },
  { key: 'deltaY' as const, labelKey: 'tool.text.field.deltaY', min: 0, max: 100, step: 1 },
  { key: 'charSpacing' as const, labelKey: 'editor.spacing', min: 0, max: 1000, step: 10 },
]

onMounted(() => {
  const obj = editor.canvas?.getActiveObject() as typeof values | undefined
  if (!obj) return
  values.fontSize = Number(obj.fontSize ?? 40)
  values.fontWeight = Number(obj.fontWeight ?? 400)
  values.lineHeight = Number(obj.lineHeight ?? 1)
  values.charSpacing = Number(obj.charSpacing ?? 0)
  values.deltaY = Number(obj.deltaY ?? 0)
})

function onField(key: keyof typeof values, e: Event): void {
  const obj = editor.canvas?.getActiveObject()
  if (!obj) return
  const v = Number((e.target as HTMLInputElement).value)
  values[key] = v
  setTextField(obj, key, v)
}
</script>
