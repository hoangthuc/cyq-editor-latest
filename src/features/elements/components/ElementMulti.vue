<template>
  <ElementHeadBar>
    <ItemHead :label="t('editor.selected')" title />
    <ItemHead :label="t('editor.group')" @label-click="onGroup" />
    <ElementCommonActions v-bind="multiActionsBind" />
  </ElementHeadBar>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { group } from '@/core/canvas/canvasElementOps'
import { CUSTOM_FABRIC_PROPS } from '@/core/fabric/fabricTypes'
import type { ActiveSelection, FabricObject } from '@/core/fabric/fabricAdapter'
import { setTextEffect } from '@/features/text/textEffects/textEffects'
import { moveObjectToPage } from '@/core/canvas/canvasPageOps'
import { useElementCommonTools } from '../useElementCommonTools'
import ElementHeadBar from './ElementHeadBar.vue'
import ItemHead from './ItemHead.vue'
import ElementCommonActions from './ElementCommonActions.vue'

const editor = useEditorStore()
const common = useElementCommonTools()
const { initCommonTools, toolAlign, toolPages, actionsBind, t } = common

type WithFromId = FabricObject & { id?: string; fromId?: string; textEffect?: string }

const multiActionsBind = computed(() => ({
  ...actionsBind.value,
  nudgeObject: (type: string) => {
    toolAlign.value = type
    common.nudgeObject(type)
  },
  movePage: (id: string) => {
    const canvas = editor.canvas
    const sel = canvas?.getActiveObject() as ActiveSelection | undefined
    if (!sel || sel.type !== 'activeselection') return
    for (const obj of sel.getObjects()) {
      moveObjectToPage(obj, id, toolPages.list)
    }
  },
  cloneObject: () => void multiClone(),
  removeObject: () => multiRemove(),
}))

onMounted(() => initCommonTools())

function onGroup(): void {
  if (editor.canvas) group(editor.canvas)
}

async function multiClone(): Promise<void> {
  const canvas = editor.canvas
  const objs = canvas?.getActiveObject()
  if (!canvas || !objs) return
  const cloned = (await objs.clone([...CUSTOM_FABRIC_PROPS])) as FabricObject & {
    forEachObject?: (cb: (o: FabricObject) => void) => void
    canvas?: typeof canvas
  }
  canvas.discardActiveObject()
  const listCloned: FabricObject[] = []
  cloned.set({
    left: (cloned.left ?? 0) + ((cloned.width ?? 0) * (cloned.scaleX ?? 1)) / 2,
    evented: true,
  })
  if (cloned.type === 'activeselection' && cloned.forEachObject) {
    cloned.canvas = canvas
    cloned.forEachObject((o) => {
      const item = o as WithFromId
      if (!item.fromId) {
        canvas.add(o)
        listCloned.push(o)
      }
    })
    cloned.setCoords()
  } else {
    canvas.add(cloned)
  }
  canvas.setActiveObject(cloned)
  canvas.requestRenderAll()
  for (const obj of listCloned) {
    const te = (obj as WithFromId).textEffect
    if (te) await setTextEffect(obj, te as Parameters<typeof setTextEffect>[1])
  }
}

function multiRemove(): void {
  const canvas = editor.canvas
  if (!canvas) return
  const list = canvas.getActiveObjects()
  const all = canvas.getObjects()
  for (const object of list) {
    canvas.remove(object)
    const id = (object as WithFromId).id
    if (id) {
      for (const linked of all.filter((i) => (i as WithFromId).fromId === id)) {
        canvas.remove(linked)
      }
    }
  }
  canvas.discardActiveObject()
  canvas.fire('object:modified')
  canvas.requestRenderAll()
}
</script>
