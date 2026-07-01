<template>
  <div class="tool-effect-text text-panel-text">
    <!-- Shadow -->
    <section class="border-b border-panel-border px-3 py-3">
      <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('editor.shadow') }}</label>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onEffect('dropShadow')"
        >
          <img
            src="/assets/icons/shadow_drop.svg"
            alt=""
            :class="thumbImgClass(state.textEffect === 'dropShadow')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.drop') }}</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onEffect('lineShadow')"
        >
          <img
            src="/assets/icons/shadow_line.svg"
            alt=""
            :class="thumbImgClass(state.textEffect === 'lineShadow')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.line') }}</span>
        </button>
      </div>
    </section>

    <!-- 3D -->
    <section class="border-b border-panel-border px-3 py-3">
      <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('tool.text.effect.text3d') }}</label>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onEffect('3d')"
        >
          <img
            src="/assets/icons/effect_3d.svg"
            alt=""
            :class="thumbImgClass(state.textEffect === '3d')"
          />
          <span class="block capitalize">{{ t('editor.threeD') }}</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onEffect('3dstroke')"
        >
          <img
            src="/assets/icons/3dstroke.svg"
            alt=""
            :class="thumbImgClass(state.textEffect === '3dstroke')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.threeDStroke') }}</span>
        </button>
      </div>

      <template v-if="state.textEffect">
        <div v-if="state.textEffect === 'dropShadow'" class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.effect.blur') }}</span><span class="font-semibold text-editor-header">{{ state.textBlur }}</span>
          </label>
          <input type="range" min="0" max="30" step="1" class="w-full" :value="state.textBlur" @input="onField('textBlur', $event)" />
        </div>
        <div class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.effect.depth') }}</span><span class="font-semibold text-editor-header">{{ state.textDepth }}</span>
          </label>
          <input type="range" min="0" max="100" step="0.1" class="w-full" :value="state.textDepth" @input="onField('textDepth', $event)" />
        </div>
        <div class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.path.angle') }}</span><span class="font-semibold text-editor-header">{{ state.textAngle }}</span>
          </label>
          <input type="range" min="0" max="360" step="1" class="w-full" :value="state.textAngle" @input="onField('textAngle', $event)" />
        </div>
        <div class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.effect.strokeWidth') }}</span><span class="font-semibold text-editor-header">{{ state.strokeWidth }}</span>
          </label>
          <input type="range" min="0" max="25" step="0.1" class="w-full" :value="state.strokeWidth" @input="onField('strokeWidth', $event)" />
        </div>
        <div class="mt-3 flex items-center justify-between text-xs text-panel-muted">
          <label>{{ t('tool.text.effect.colorShadow') }}</label>
          <input type="color" class="h-[26px] w-[42px] rounded border border-panel-border bg-transparent" :value="state.fillShadow" @input="onColor('fillShadow', $event)" />
        </div>
        <div class="mt-3 flex items-center justify-between text-xs text-panel-muted">
          <label>{{ t('tool.text.effect.colorStroke') }}</label>
          <input type="color" class="h-[26px] w-[42px] rounded border border-panel-border bg-transparent" :value="state.stroke" @input="onColor('stroke', $event)" />
        </div>
      </template>
    </section>

    <!-- Pattern -->
    <section class="px-3 py-3">
      <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('tool.text.effect.pattern') }}</label>
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onPattern('horizontal')"
        >
          <img
            src="/assets/icons/pattern_horizontal.svg"
            alt=""
            :class="thumbImgClass(state.fillStyle === 'horizontal')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.horizontal') }}</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onPattern('cutted')"
        >
          <img
            src="/assets/icons/pattern_cutted.svg"
            alt=""
            :class="thumbImgClass(state.fillStyle === 'cutted')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.cutout') }}</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onPattern('inline')"
        >
          <img
            src="/assets/icons/pattern_inline.svg"
            alt=""
            :class="thumbImgClass(state.fillStyle === 'inline')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.inline') }}</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0 text-xs text-panel-text transition"
          @click="onPattern('fading')"
        >
          <img
            src="/assets/icons/pattern_fading.svg"
            alt=""
            :class="thumbImgClass(state.fillStyle === 'fading')"
          />
          <span class="block capitalize">{{ t('tool.text.effect.fading') }}</span>
        </button>
      </div>

      <template v-if="state.fillStyle">
        <div v-if="state.fillStyle !== 'cutted'" class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.effect.lineWeight') }}</span><span class="font-semibold text-editor-header">{{ state.lineWeight }}</span>
          </label>
          <input type="range" min="1" max="12" step="1" class="w-full" :value="state.lineWeight" @input="onPatternField('lineWeight', $event)" />
        </div>
        <div v-if="state.fillStyle !== 'cutted'" class="mt-3">
          <label class="mb-1 flex justify-between text-xs text-panel-muted">
            <span>{{ t('tool.text.effect.distance') }}</span><span class="font-semibold text-editor-header">{{ state.lineDistance }}</span>
          </label>
          <input type="range" min="1" max="12" step="1" class="w-full" :value="state.lineDistance" @input="onPatternField('lineDistance', $event)" />
        </div>
        <div class="mt-3 flex items-center justify-between text-xs text-panel-muted">
          <label>{{ t('tool.text.effect.lineColor') }}</label>
          <input type="color" class="h-[26px] w-[42px] rounded border border-panel-border bg-transparent" :value="state.fillBackgroundLine" @input="onPatternColor('fillBackgroundLine', $event)" />
        </div>
        <div class="mt-3 flex items-center justify-between text-xs text-panel-muted">
          <label>{{ t('editor.backgroundColor') }}</label>
          <input type="color" class="h-[26px] w-[42px] rounded border border-panel-border bg-transparent" :value="state.fillBackgroundColor" @input="onPatternColor('fillBackgroundColor', $event)" />
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useSelectionStore } from '@/shared/stores/selection'
import { useI18n } from 'vue-i18n'
import {
  setTextEffect,
  setEffectField,
  setPattern,
  setPatternField,
  type TextEffect,
} from '@/features/text/textEffects/textEffects'
import type { FillStyle } from '@/core/fabric/extensions/patternFill'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

const { t } = useI18n()
const editor = useEditorStore()
const selection = useSelectionStore()

type EffectState = {
  textEffect: TextEffect
  textBlur: number
  textDepth: number
  textAngle: number
  strokeWidth: number
  fillShadow: string
  stroke: string
  fillStyle: FillStyle | null
  lineWeight: number
  lineDistance: number
  fillBackgroundLine: string
  fillBackgroundColor: string
}

const state = reactive<EffectState>({
  textEffect: null,
  textBlur: 0,
  textDepth: 10,
  textAngle: 0,
  strokeWidth: 0,
  fillShadow: '#000000',
  stroke: '#ffffff',
  fillStyle: null,
  lineWeight: 1,
  lineDistance: 1,
  fillBackgroundLine: '#ff0000',
  fillBackgroundColor: '#ffffff',
})

type EffectObj = FabricObject & Partial<EffectState> & { shadow?: { blur?: number } | null }

function thumbImgClass(active: boolean): string {
  const base = 'h-[65px] w-[65px] rounded-[5px] border-2 object-cover p-[5px] transition-[border-color]'
  return active
    ? `${base} border-editor-accent`
    : `${base} border-panel-border hover:border-editor-accent`
}

function active(): EffectObj | null {
  return (editor.canvas?.getActiveObject() as EffectObj) ?? null
}

function sync(): void {
  const o = active()
  if (!o) return
  state.textEffect = (o.textEffect as TextEffect) ?? null
  state.textBlur = o.shadow?.blur ?? 0
  state.textDepth = o.textDepth ?? 10
  state.textAngle = o.textAngle ?? 0
  state.strokeWidth = typeof o.strokeWidth === 'number' ? o.strokeWidth : 0
  state.fillShadow = o.fillShadow ?? '#000000'
  state.stroke = typeof o.stroke === 'string' ? o.stroke : '#ffffff'
  state.fillStyle = (o.fillStyle as FillStyle | null) ?? null
  state.lineWeight = o.lineWeight ?? 1
  state.lineDistance = o.lineDistance ?? 1
  state.fillBackgroundLine = o.fillBackgroundLine ?? '#ff0000'
  state.fillBackgroundColor = o.fillBackgroundColor ?? '#ffffff'
}

watch(() => selection.activeId, sync, { immediate: true })

async function onEffect(type: TextEffect): Promise<void> {
  const o = active()
  if (!o) return
  await setTextEffect(o, type)
  sync()
}

function onField(field: string, e: Event): void {
  const o = active()
  if (!o) return
  const value = Number((e.target as HTMLInputElement).value)
  ;(state as Record<string, unknown>)[field] = value
  setEffectField(o, field, value)
}

function onColor(field: 'fillShadow' | 'stroke', e: Event): void {
  const o = active()
  if (!o) return
  const value = (e.target as HTMLInputElement).value
  state[field] = value
  if (field === 'stroke') o.set('strokeWidth', state.strokeWidth)
  setEffectField(o, field, value)
}

function onPattern(style: FillStyle): void {
  const o = active()
  if (!o) return
  setPattern(o, style)
  sync()
}

function onPatternField(field: string, e: Event): void {
  const o = active()
  if (!o) return
  const value = Number((e.target as HTMLInputElement).value)
  ;(state as Record<string, unknown>)[field] = value
  setPatternField(o, field, value)
}

function onPatternColor(field: 'fillBackgroundLine' | 'fillBackgroundColor', e: Event): void {
  const o = active()
  if (!o) return
  const value = (e.target as HTMLInputElement).value
  state[field] = value
  setPatternField(o, field, value)
}
</script>
