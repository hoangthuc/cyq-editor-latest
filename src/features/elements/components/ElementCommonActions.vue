<template>
  <ItemHead :label="t('editor.align')" @label-click="showAlign">
    <template v-if="toolAlign.display">
      <button
        v-for="item in toolAlign.list"
        :key="item.value"
        type="button"
        class="item-head-span"
        :data-type="item.value"
        @click="alignObject"
      >
        <img :data-type="item.value" :src="item.icon" alt="" />
      </button>
      <button type="button" class="item-head-span" @click="showAlign">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead :label="t('editor.layer.title')" @label-click="showLayer">
    <template v-if="toolLayer.display">
      <button
        v-for="item in toolLayer.list"
        :key="item.value"
        type="button"
        class="item-head-span"
        :data-type="item.value"
        @click="layerObject"
      >
        <img :data-type="item.value" :src="item.icon" alt="" />
      </button>
      <button type="button" class="item-head-span" @click="showLayer">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead :label="t('editor.nudge')" @label-click="showNudge">
    <template v-if="toolNudge.display">
      <button
        v-for="item in toolNudge.list"
        :key="item.value"
        type="button"
        class="item-head-span"
        @click="nudgeObject(item.value)"
      >
        <img :src="item.icon" alt="" />
      </button>
      <button type="button" class="item-head-span" @click="showNudge">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead v-if="toolPages.list.length" :label="t('editor.pages')" @label-click="showPages">
    <template v-if="toolPages.display">
      <button
        v-for="item in toolPages.list"
        :key="item._id"
        type="button"
        class="head-page-btn rounded px-1.5 py-0.5 font-bold transition-colors duration-150 hover:bg-chrome-hover hover:text-editor-active"
        @click="movePage(item._id)"
      >
        {{ item.position }}
      </button>
      <button type="button" class="item-head-span" @click="showPages">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead :label="t('editor.flip')" @label-click="showFlip">
    <template v-if="toolFlip.display">
      <button
        v-for="item in toolFlip.list"
        :key="item.value"
        type="button"
        class="item-head-span"
        :data-type="item.value"
        @click="flipObject"
      >
        <img :data-type="item.value" :src="item.icon" alt="" />
      </button>
      <button type="button" class="item-head-span" @click="showFlip">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead :label="t('editor.opacity')" @label-click="showOpacity">
    <span class="head-opacity-value cursor-pointer rounded px-1 py-0.5 transition-colors duration-150 hover:bg-chrome-hover hover:text-editor-active">{{ toolOpacity.value }}</span>
    <template v-if="toolOpacity.display">
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        class="w-[200px]"
        :value="toolOpacity.value"
        @input="opacityObject"
      />
      <button type="button" class="item-head-span" @click="showOpacity">
        <img :src="closeToolIcon" :alt="t('editor.close')" />
      </button>
    </template>
  </ItemHead>

  <ItemHead :label="t('editor.clone')" @label-click="cloneObject" />
  <ItemHead :label="t('editor.copy')" @label-click="copyObject" />
  <ItemHead :label="t('editor.paste')" @label-click="pasteObject" />
  <ItemHead :label="toolLock ? t('editor.unlock') : t('editor.lock')" @label-click="lockObject" />
  <ItemHead :label="t('editor.delete')" @label-click="removeObject" />
</template>

<script setup lang="ts">
import ItemHead from './ItemHead.vue'
import type { ToolDropdown } from '../useElementCommonTools'

defineProps<{
  toolAlign: ToolDropdown
  toolLayer: ToolDropdown
  toolNudge: ToolDropdown
  toolPages: { display: boolean; list: { _id: string; position?: string | number }[] }
  toolFlip: ToolDropdown
  toolOpacity: { display: boolean; value: number }
  toolLock: boolean
  closeToolIcon: string
  t: (text: string) => string
  showAlign: () => void
  alignObject: (e: Event) => void
  showLayer: () => void
  layerObject: (e: Event) => void
  showNudge: () => void
  nudgeObject: (type: string) => void
  showPages: () => void
  movePage: (id: string) => void
  showFlip: () => void
  flipObject: (e: Event) => void
  showOpacity: () => void
  opacityObject: (e: Event) => void
  cloneObject: () => void
  copyObject: () => void
  pasteObject: () => void
  lockObject: () => void
  removeObject: () => void
}>()
</script>
