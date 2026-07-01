<template>
  <div class="tool-transformation text-panel-text" @mousedown.stop>
    <section class="px-3 py-3">
      <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('editor.transformation') }}</label>
      <div class="grid grid-cols-4 gap-0">
        <button
          v-for="preset in normalPresets"
          :key="preset.value"
          type="button"
          class="flex min-w-0 flex-col items-center gap-[3px] p-[5px] text-[10px] leading-tight text-panel-muted transition"
          :class="{ 'font-semibold text-[#1f5b52]': activePreset === preset.value }"
          :title="t(preset.labelKey)"
          @click="onPreset(preset.value)"
        >
          <svg
            viewBox="0 0 100 60"
            aria-hidden="true"
            :class="[tfPreviewClass(activePreset === preset.value), tfSvgClass]"
          >
            <path :d="preset.preview" />
          </svg>
          <span>{{ t(preset.labelKey) }}</span>
        </button>

        <button
          v-for="preset in distortPresets"
          :key="preset.value"
          type="button"
          class="flex min-w-0 flex-col items-center gap-[3px] p-[5px] text-[10px] leading-tight text-panel-muted transition"
          :class="{ 'font-semibold text-[#1f5b52]': activePreset === preset.value }"
          :title="t(preset.labelKey)"
          @click="onDistort(preset.value)"
        >
          <img :src="preset.icon" alt="" :class="tfPreviewClass(activePreset === preset.value)" />
          <span>{{ t(preset.labelKey) }}</span>
        </button>
      </div>
    </section>

    <section
      v-if="activePreset && (pathEditState.curveNodeType != null || pathEditState.curveSegmentType != null)"
      class="border-t border-panel-border px-3 py-3"
    >
      <div v-if="pathEditState.curveNodeType != null" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.nodeType') }}</span></label>
        <div class="my-2 flex flex-col items-start gap-1 text-xs text-panel-muted">
          <label class="flex items-center gap-1.5 font-normal"><input type="radio" class="accent-[#5bd3c1]" name="curveNodeType" value="smooth" :checked="pathEditState.curveNodeType === 'smooth'" @change="onNodeType('smooth')" /> {{ t('editor.smooth') }}</label>
          <label class="flex items-center gap-1.5 font-normal"><input type="radio" class="accent-[#5bd3c1]" name="curveNodeType" value="symmetric" :checked="pathEditState.curveNodeType === 'symmetric'" @change="onNodeType('symmetric')" /> {{ t('editor.symmetric') }}</label>
          <label class="flex items-center gap-1.5 font-normal"><input type="radio" class="accent-[#5bd3c1]" name="curveNodeType" value="corner" :checked="pathEditState.curveNodeType === 'corner'" @change="onNodeType('corner')" /> {{ t('editor.corner') }}</label>
        </div>
      </div>

      <div v-if="pathEditState.curveSegmentType != null" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.segmentType') }}</span></label>
        <div class="my-2 flex flex-col items-start gap-1 text-xs text-panel-muted">
          <label class="flex items-center gap-1.5 font-normal"><input type="radio" class="accent-[#5bd3c1]" name="curveSegmentType" value="L" :checked="pathEditState.curveSegmentType === 'L'" @change="onSegmentType('L')" /> {{ t('editor.straight') }}</label>
          <label class="flex items-center gap-1.5 font-normal"><input type="radio" class="accent-[#5bd3c1]" name="curveSegmentType" value="C" :checked="pathEditState.curveSegmentType === 'C'" @change="onSegmentType('C')" /> {{ t('tool.text.curved') }}</label>
        </div>
      </div>
    </section>

    <section v-if="activePreset" class="border-t border-panel-border px-3 py-3">
      <div v-if="showField('position')" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.position') }}</span><span class="font-medium text-panel-text/80">{{ fields.position }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.position" :min="0" :max="maxWidth" step="1" @input="onRange('position', $event)" />
      </div>

      <div v-if="showField('curve')" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('tool.text.curve') }}</span><span class="font-medium text-panel-text/80">{{ fields.curve }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.curve" :min="-maxWidth" :max="maxWidth" step="1" @input="onRange('curve', $event)" />
      </div>

      <div v-if="showField('radius')" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.radius') }}</span><span class="font-medium text-panel-text/80">{{ fields.radius }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.radius" :min="minRadius" :max="maxWidth * 2" step="1" @input="onRange('radius', $event)" />
      </div>

      <div v-if="showField('square')" class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.square') }}</span><span class="font-medium text-panel-text/80">{{ fields.square }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.square" :min="0" :max="maxWidth" step="1" @input="onRange('square', $event)" />
      </div>

      <div class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.fontSize') }}</span><span class="font-medium text-panel-text/80">{{ fields.fontSize }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.fontSize" min="10" max="250" step="1" @input="onRange('fontSize', $event)" />
      </div>

      <div class="mb-3">
        <label class="mb-1 flex justify-between text-xs font-semibold text-panel-muted"><span>{{ t('editor.spacing') }}</span><span class="font-medium text-panel-text/80">{{ fields.charSpacing }}</span></label>
        <input type="range" class="w-full accent-[#5bd3c1]" :value="fields.charSpacing" min="0" max="200" step="1" @input="onRange('charSpacing', $event)" />
      </div>
    </section>

    <section class="border-t border-panel-border px-3 py-3">
      <p class="mb-3 text-[11px] leading-snug text-panel-subtle">
        {{ t('editor.distortFontNotice') }}
      </p>
      <div class="flex justify-center gap-2">
        <button
          type="button"
          class="min-w-[72px] rounded-md border border-[#eeb840] bg-[#eeb840] px-3 py-[7px] text-xs font-semibold text-white hover:enabled:opacity-85 disabled:cursor-not-allowed disabled:opacity-45"
          :disabled="!activePreset"
          @click="onReset"
        >
          {{ t('editor.reset') }}
        </button>
        <button
          type="button"
          class="min-w-[72px] rounded-md border border-[#eeb840] bg-[#eeb840] px-3 py-[7px] text-xs font-semibold text-white hover:enabled:opacity-85 disabled:cursor-not-allowed disabled:opacity-45"
          :disabled="!activePreset"
          @click="onRemove"
        >
          {{ t('editor.clear') }}
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSelectionStore } from '@/shared/stores/selection'
import { useI18n } from 'vue-i18n'
import {
  defaultTextPathSettings,
  isDistortPreset,
  normalizePathPreset,
  NORMAL_PATH_PRESETS,
  readTextPathSettings,
  removeTextPath,
  setDistortPath,
  setTextPath,
  updateTextPath,
  type DistortPathPreset,
  type NormalPathPreset,
  type PathPreset,
  type TextPathSettings,
} from '@/features/text/textPath/textPath'
import {
  applyCurveNodeType,
  applyCurveSegmentType,
  clearPathHandles,
  pathEditState,
  setupPathHandles,
} from '@/features/text/textPath/pathHandles'
import { ensureDistortInstalled } from '@/core/fabric/extensions/distortLoader'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

const { t } = useI18n()
const editor = useEditorStore()
const panels = usePanelsStore()
const selection = useSelectionStore()

const tfSvgClass =
  '[&_path]:fill-none [&_path]:stroke-[#2d3340] [&_path]:[stroke-width:5] [&_path]:[stroke-linecap:round] [&_path]:[stroke-linejoin:round]'

function tfPreviewClass(active: boolean): string {
  const base =
    'h-[50px] w-full border-2 bg-[#f3f5f7] object-contain p-[5px] transition-[border-color,background-color,box-shadow]'
  return active
    ? `${base} border-[#5bd3c1] bg-[#67e0ca]/30 shadow-[inset_0_0_0_2px_#fff]`
    : `${base} border-[#e2e6ed] hover:border-[#5bd3c1] hover:bg-[#67e0ca]/30 hover:shadow-[inset_0_0_0_2px_#fff]`
}

type TextPathObject = FabricObject & {
  typePath?: PathPreset
  transformation?: PathPreset
  width: number
  fontSize?: number
}
type FieldKey = keyof TextPathSettings

const normalPresets: Array<{ value: NormalPathPreset; labelKey: string; preview: string }> = [
  { value: 'flag', labelKey: 'tool.text.path.flag', preview: 'M 8 30 C 28 8 45 52 92 30' },
  { value: 'custom', labelKey: 'tool.text.path.custom', preview: 'M 8 42 C 18 42 25 18 50 18 C 75 18 82 42 92 42' },
  { value: 'arch', labelKey: 'tool.text.path.arch', preview: 'M 8 45 C 22 12 78 12 92 45' },
  { value: 'circle', labelKey: 'tool.text.path.circle', preview: 'M 50 10 A 20 20 0 1 1 49.9 10 Z' },
  { value: 'angel', labelKey: 'tool.text.path.angle', preview: 'M 8 45 L 92 15' },
  { value: 'rise', labelKey: 'tool.text.path.rise', preview: 'M 8 48 C 36 8 66 28 92 12' },
  { value: 'wave', labelKey: 'tool.text.path.wave', preview: 'M 8 40 C 28 8 52 55 92 24' },
  { value: 'square', labelKey: 'editor.square', preview: 'M 24 16 L 76 16 L 76 48 L 24 48 Z' },
]

const distortPresets: Array<{ value: DistortPathPreset; labelKey: string; icon: string }> = [
  { value: 'distort-arrow-down', labelKey: 'tool.text.path.arrowDown', icon: '/assets/icons/distort-arrow-down.svg' },
  { value: 'distort-diamond', labelKey: 'tool.text.path.diamond', icon: '/assets/icons/distort-diamond.svg' },
  { value: 'distort-arrow-up', labelKey: 'tool.text.path.arrowUp', icon: '/assets/icons/distort-arrow-up.svg' },
  { value: 'distort-curve', labelKey: 'tool.text.curve', icon: '/assets/icons/distort-curve.svg' },
]

const activePreset = ref<PathPreset>(null)
const fields = reactive<TextPathSettings>({
  position: 0,
  curve: 60,
  radius: 60,
  square: 0,
  fontSize: 20,
  charSpacing: 0,
})
const maxWidth = ref(100)
const minRadius = ref(20)
/** Giữ id text đang chỉnh khi Fabric bỏ activeObject (click panel/tool). */
const targetId = ref<string | null>(null)

function readObjectPathPreset(o: TextPathObject): PathPreset {
  const getter = o as FabricObject & { get?(key: string): unknown }
  const raw =
    getter.get?.('typePath') ??
    o.typePath ??
    getter.get?.('transformation') ??
    o.transformation ??
    null
  return normalizePathPreset(raw as PathPreset)
}

/** Lấy text đang chỉnh — fallback theo targetId khi Fabric bỏ activeObject. */
function resolveObject(): TextPathObject | null {
  const canvas = editor.canvas
  if (!canvas) return null
  const activeObj = canvas.getActiveObject() as TextPathObject | undefined
  if (activeObj) {
    const id = (activeObj as { id?: string }).id
    if (id) targetId.value = id
    return activeObj
  }
  const id = targetId.value ?? panels.toolTargetId ?? selection.activeId
  if (!id) return null
  targetId.value = id
  const found = canvas
    .getObjects()
    .find((o) => (o as { id?: string }).id === id) as TextPathObject | undefined
  return found ?? null
}

function active(): TextPathObject | null {
  return resolveObject()
}

function sync(): void {
  const o = resolveObject()
  if (!o) {
    activePreset.value = null
    return
  }
  activePreset.value = readObjectPathPreset(o)
  Object.assign(fields, readTextPathSettings(o))
  maxWidth.value = Math.max(40, Math.round(o.width || 100))
  minRadius.value = Math.max(10, Math.round(o.fontSize || 20))
}

function applyFieldsFromObject(o: TextPathObject, preset: PathPreset): void {
  activePreset.value = preset
  Object.assign(fields, readTextPathSettings(o))
  maxWidth.value = Math.max(40, Math.round(o.width || 100))
  minRadius.value = Math.max(10, Math.round(o.fontSize || 20))
}

function ensureHandles(): void {
  const o = resolveObject()
  if (o && readObjectPathPreset(o)) {
    setupPathHandles(o)
  }
}

watch(
  () => selection.activeId,
  (id) => {
    if (id) targetId.value = id
    sync()
    ensureHandles()
  },
  { immediate: true },
)

watch(
  () => panels.toolTargetId,
  (id) => {
    if (id) targetId.value = id
    sync()
    ensureHandles()
  },
)

onMounted(() => {
  targetId.value =
    panels.toolTargetId ?? selection.activeId ?? targetId.value
  const o = resolveObject()
  if (o && (o as { id?: string }).id) targetId.value = (o as { id?: string }).id!
  void ensureDistortInstalled()
  ensureHandles()
  sync()
})
onBeforeUnmount(() => {
  clearPathHandles(active())
})

function onNodeType(value: 'smooth' | 'symmetric' | 'corner'): void {
  const o = active()
  if (o) applyCurveNodeType(o, value)
}

function onSegmentType(value: 'L' | 'C'): void {
  const o = active()
  if (o) applyCurveSegmentType(o, value)
}

function showField(field: 'position' | 'curve' | 'radius' | 'square'): boolean {
  switch (field) {
    case 'curve':
      return ['flag', 'custom', 'arch', 'rise', 'wave'].includes(String(activePreset.value))
    case 'position':
      return ['angel', 'rise'].includes(String(activePreset.value))
    case 'radius':
      return activePreset.value === 'circle'
    case 'square':
      return activePreset.value === 'square'
  }
}

function applyDefaultSettings(preset: PathPreset): void {
  const o = active()
  if (!o) return
  Object.assign(fields, defaultTextPathSettings(o, preset))
}

function onPreset(preset: NormalPathPreset): void {
  activePreset.value = preset
  const o = resolveObject()
  if (!o) return
  applyDefaultSettings(preset)
  setTextPath(o, preset)
  applyFieldsFromObject(o, preset)
}

async function onDistort(preset: DistortPathPreset): Promise<void> {
  activePreset.value = preset
  const o = resolveObject()
  if (!o) return
  applyDefaultSettings(preset)
  await setDistortPath(o, preset)
  applyFieldsFromObject(o, preset)
}

async function applyCurrent(): Promise<void> {
  const o = active()
  const preset = normalizePathPreset(activePreset.value)
  if (!o) return
  if (!preset) {
    await updateTextPath(o, { ...fields })
    sync()
    return
  }
  if (isDistortPreset(preset)) {
    await setDistortPath(o, preset, { ...fields })
  } else if (NORMAL_PATH_PRESETS.includes(preset as NormalPathPreset)) {
    setTextPath(o, preset, { ...fields })
  }
  sync()
}

function onRange(field: FieldKey, event: Event): void {
  fields[field] = Math.round(Number((event.target as HTMLInputElement).value))
  void applyCurrent()
}

function onReset(): void {
  const preset = activePreset.value
  if (!preset) return
  applyDefaultSettings(preset)
  void applyCurrent()
}

function onRemove(): void {
  const o = active()
  if (!o) return
  removeTextPath(o)
  activePreset.value = null
  sync()
}
</script>
