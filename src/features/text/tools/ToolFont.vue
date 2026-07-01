<template>
  <div class="px-3 pb-6 text-panel-text">
    <div class="mb-3 grid grid-cols-2 gap-2">
      <button
        v-for="item in list"
        :key="item.value"
        type="button"
        class="rounded border px-2 py-3 text-center text-xs transition"
        :class="active === item.value ? 'border-editor-header bg-editor-header/10' : 'border-panel-border hover:bg-panel-text/5'"
        :data-font="item.value"
        :style="{ fontFamily: `'${item.value}'` }"
        @click="setFont"
      >
        {{ t('editor.sampleText') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import { fontService } from '@/core/api/services'
import type { FabricObject } from '@/core/fabric/fabricAdapter'

const FONT_DEFAULT = 'Roboto'
const { t } = useI18n()
const editor = useEditorStore()
const session = useSessionStore()

const list = ref<{ name: string; value: string }[]>([])
const active = ref('')

onMounted(async () => {
  const obj = editor.canvas?.getActiveObject() as { fontFamily?: string } | undefined
  active.value = obj?.fontFamily ?? FONT_DEFAULT
  list.value = session.fonts.length
    ? session.fonts.map((f) => ({ name: f.name, value: f.value }))
    : []
  if (!list.value.length) await loadFonts()
})

async function loadFonts(): Promise<void> {
  const res = await fontService.list()
  if (!res.result || !Array.isArray(res.data)) return
  const fonts = res.data
    .map((item: { name: string; fontFamily: string }) => ({
      name: item.name,
      value: item.fontFamily,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
  fonts.unshift({ name: FONT_DEFAULT, value: FONT_DEFAULT })
  session.setFonts(fonts)
  list.value = fonts
}

function setFont(event: Event): void {
  const canvas = editor.canvas
  const obj = canvas?.getActiveObject() as FabricObject & { fontFamily?: string; id?: string }
  if (!canvas || !obj) return
  const font = (event.target as HTMLElement).getAttribute('data-font')
  if (!font) return
  const linked = canvas.getObjects().filter((i) => (i as { fromId?: string }).fromId === obj.id)
  for (const item of linked) {
    const o = item as { fontFamily?: string; type?: string; set: (k: string, v: unknown) => void }
    if (o.fontFamily) o.set('fontFamily', font)
    if (o.type === 'group' && 'getObjects' in o) {
      ;(o as { getObjects: () => FabricObject[] }).getObjects().forEach((child) => {
        const c = child as { fontFamily?: string; set: (k: string, v: unknown) => void }
        if (c.fontFamily) c.set('fontFamily', font)
      })
    }
  }
  obj.set('fontFamily', font)
  canvas.fire('object:modified')
  canvas.requestRenderAll()
  active.value = font
}
</script>
