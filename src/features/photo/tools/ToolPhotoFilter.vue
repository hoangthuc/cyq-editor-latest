<template>
  <div class="space-y-3 px-3 pb-6 text-panel-text">
    <!-- Checkbox filters -->
    <div class="grid grid-cols-2 gap-x-3 gap-y-1">
      <label v-for="item in toggleFilters" :key="item.key" class="flex cursor-pointer items-center gap-1.5 text-xs">
        <input type="checkbox" :checked="item.on" @change="onToggle(item.key, $event)" />
        {{ t(item.labelKey) }}
      </label>
    </div>

    <!-- Preset / colormatrix filters -->
    <div>
      <label class="mb-1 block text-xs font-semibold text-panel-muted">{{ t('tool.photo.filter.colormatrix') }}</label>
      <div class="grid grid-cols-3 gap-1">
        <button
          v-for="p in presetFilters"
          :key="p.key"
          type="button"
          class="rounded border px-2 py-1 text-xs transition"
          :class="activePreset === p.key ? 'border-editor-header bg-editor-header/10' : 'border-panel-border hover:bg-panel-text/5'"
          @click="onPreset(p.key)"
        >
          {{ t(p.labelKey) }}
        </button>
      </div>
    </div>

    <!-- Slider filters -->
    <div v-for="item in sliderFilters" :key="item.key">
      <label class="mb-1 flex justify-between text-xs text-panel-muted">
        <span>{{ t(item.labelKey) }}</span>
        <span class="font-semibold text-panel-text">{{ sliderValues[item.key] }}</span>
      </label>
      <input
        type="range"
        class="w-full"
        :min="item.min"
        :max="item.max"
        :step="item.step"
        :value="sliderValues[item.key]"
        @input="onSlider(item.key, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { filters } from 'fabric'
import { onMounted, reactive, ref } from 'vue'
import type { FabricImage } from '@/core/fabric/fabricAdapter'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'

const {
  Invert, Grayscale, Sepia, BlackWhite, Brownie, Vintage, Kodachrome, Technicolor, Polaroid,
  Brightness, Contrast, Saturation, Blur, Noise, Pixelate,
} = filters

const { t } = useI18n()
const editor = useEditorStore()

// ── Toggle (boolean) filters ────────────────────────────────────────────────
const toggleFilters = reactive([
  { key: 'invert', labelKey: 'tool.photo.filter.invert', on: false },
  { key: 'grayscale', labelKey: 'tool.photo.filter.grayscale', on: false },
  { key: 'sepia', labelKey: 'tool.photo.filter.sepia', on: false },
  { key: 'blackwhite', labelKey: 'tool.photo.filter.blackWhite', on: false },
])

const presetFilters = [
  { key: 'brownie', labelKey: 'tool.photo.filter.brownie' },
  { key: 'vintage', labelKey: 'tool.photo.filter.vintage' },
  { key: 'kodachrome', labelKey: 'tool.photo.filter.kodachrome' },
  { key: 'technicolor', labelKey: 'tool.photo.filter.technicolor' },
  { key: 'polaroid', labelKey: 'tool.photo.filter.polaroid' },
  { key: 'none', labelKey: 'tool.photo.filter.none' },
]

const sliderFilters = [
  { key: 'brightness' as const, labelKey: 'tool.photo.filter.brightness', min: -1, max: 1, step: 0.01 },
  { key: 'contrast' as const, labelKey: 'tool.photo.filter.contrast', min: -1, max: 1, step: 0.01 },
  { key: 'saturation' as const, labelKey: 'tool.photo.filter.saturation', min: -1, max: 1, step: 0.01 },
  { key: 'hue' as const, labelKey: 'tool.photo.filter.hue', min: -1, max: 1, step: 0.01 },
  { key: 'noise' as const, labelKey: 'tool.photo.filter.noise', min: 0, max: 1000, step: 1 },
  { key: 'pixelate' as const, labelKey: 'tool.photo.filter.pixelate', min: 1, max: 90, step: 1 },
  { key: 'blur' as const, labelKey: 'tool.text.effect.blur', min: 0, max: 1, step: 0.01 },
]
const activePreset = ref<string>('none')
const sliderValues = reactive({
  brightness: 0, contrast: 0, saturation: 0, hue: 0,
  noise: 0, pixelate: 1, blur: 0,
})

// ── Mount: read existing filters from image ─────────────────────────────────
onMounted(syncFromImage)

function activeImage(): FabricImage | null {
  const obj = editor.canvas?.getActiveObject()
  return obj?.type === 'image' ? (obj as FabricImage) : null
}

function syncFromImage(): void {
  const img = activeImage()
  if (!img?.filters) return
  for (const f of img.filters) {
    const type = (f as { type: string }).type?.toLowerCase() ?? ''
    if (type === 'invert') toggleFilters.find(x => x.key === 'invert')!.on = true
    if (type === 'grayscale') toggleFilters.find(x => x.key === 'grayscale')!.on = true
    if (type === 'sepia') toggleFilters.find(x => x.key === 'sepia')!.on = true
    if (type === 'blackwhite') toggleFilters.find(x => x.key === 'blackwhite')!.on = true
    if (type === 'brownie' || type === 'vintage' || type === 'kodachrome' || type === 'technicolor' || type === 'polaroid') {
      activePreset.value = type
    }
    const b = f as { brightness?: number; contrast?: number; saturation?: number; rotation?: number; noise?: number; blocksize?: number; blur?: number }
    if (type === 'brightness' && b.brightness !== undefined) sliderValues.brightness = b.brightness
    if (type === 'contrast' && b.contrast !== undefined) sliderValues.contrast = b.contrast
    if (type === 'saturation' && b.saturation !== undefined) sliderValues.saturation = b.saturation
    if (type === 'huerotation' && b.rotation !== undefined) sliderValues.hue = b.rotation
    if (type === 'noise' && b.noise !== undefined) sliderValues.noise = b.noise
    if (type === 'pixelate' && b.blocksize !== undefined) sliderValues.pixelate = b.blocksize
    if (type === 'blur' && b.blur !== undefined) sliderValues.blur = b.blur
  }
}

// ── Build and apply filter array ─────────────────────────────────────────────
function applyFilters(): void {
  const img = activeImage()
  const canvas = editor.canvas
  if (!img || !canvas) return

  const list = []

  for (const tf of toggleFilters) {
    if (!tf.on) continue
    switch (tf.key) {
      case 'invert': list.push(new Invert()); break
      case 'grayscale': list.push(new Grayscale()); break
      case 'sepia': list.push(new Sepia()); break
      case 'blackwhite': list.push(new BlackWhite()); break
    }
  }

  switch (activePreset.value) {
    case 'brownie': list.push(new Brownie()); break
    case 'vintage': list.push(new Vintage()); break
    case 'kodachrome': list.push(new Kodachrome()); break
    case 'technicolor': list.push(new Technicolor()); break
    case 'polaroid': list.push(new Polaroid()); break
  }

  if (sliderValues.brightness !== 0) list.push(new Brightness({ brightness: sliderValues.brightness }))
  if (sliderValues.contrast !== 0) list.push(new Contrast({ contrast: sliderValues.contrast }))
  if (sliderValues.saturation !== 0) list.push(new Saturation({ saturation: sliderValues.saturation }))
  if (sliderValues.hue !== 0) list.push(new filters.HueRotation({ rotation: sliderValues.hue }))
  if (sliderValues.noise !== 0) list.push(new Noise({ noise: sliderValues.noise }))
  if (sliderValues.pixelate > 1) list.push(new Pixelate({ blocksize: sliderValues.pixelate }))
  if (sliderValues.blur > 0) list.push(new Blur({ blur: sliderValues.blur }))

  img.filters = list
  img.applyFilters()
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}

function onToggle(key: string, e: Event): void {
  const on = (e.target as HTMLInputElement).checked
  const item = toggleFilters.find(x => x.key === key)
  if (item) item.on = on
  applyFilters()
}

function onPreset(key: string): void {
  activePreset.value = activePreset.value === key ? 'none' : key
  applyFilters()
}

function onSlider(key: keyof typeof sliderValues, e: Event): void {
  sliderValues[key] = Number((e.target as HTMLInputElement).value)
  applyFilters()
}
</script>
