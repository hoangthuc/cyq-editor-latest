<template>
  <div class="layer-panel-body">
    <div
      v-if="!hideHeader"
      class="sticky top-0 flex items-center justify-between bg-panel-bg px-2.5 py-2"
    >
      <h2 class="m-0 text-sm font-bold">{{ t('editor.layer.title') }}</h2>
      <button
        type="button"
        class="close cursor-pointer px-2"
        :aria-label="t('editor.close')"
        @click="emit('close')"
      >
        <img src="/assets/icons/close.svg" alt="" class="h-4 w-4" />
      </button>
    </div>

    <div class="px-2 pb-4">
      <p v-if="!layers.layers.length" class="px-1 py-3 text-xs text-panel-subtle">
        {{ t('editor.layer.empty') }}
      </p>

      <div
        v-for="(item, index) in layers.layers"
        :key="item.id"
        class="item-layer my-1 flex items-center justify-between rounded border p-1"
        :class="[
          item.id === selection.activeId ? 'border-panel-text' : 'border-panel-border',
          dragOverId === item.id && draggingId !== item.id
            ? 'border-dashed border-editor-active bg-editor-active/10'
            : '',
        ]"
        @click="layers.setActive(canvas, item.id)"
        @dragover.prevent="onDragOver(item.id, $event)"
        @dragleave="onDragLeave(item.id)"
        @drop.stop.prevent="onDrop(index, $event)"
      >
        <img
          :src="item.visible ? '/assets/icons/unhide-icon.svg' : '/assets/icons/hide-icon.svg'"
          class="layer-item-icon h-5 w-5 cursor-pointer p-0.5"
          :alt="item.visible ? t('editor.hide') : t('editor.show')"
          @click.stop="layers.toggleVisible(canvas, item.id)"
        />
        <input
          :value="item.name"
          :placeholder="item.type"
          class="mx-1 min-w-0 flex-1 border-0 bg-transparent text-sm font-bold text-panel-text uppercase outline-none"
          @click.stop
          @change="onRename(item.id, $event)"
        />
        <div class="flex shrink-0 items-center gap-0.5" @click.stop>
          <img
            src="/assets/icons/move-icon.svg"
            class="layer-item-icon h-5 w-5 cursor-grab p-0.5 active:cursor-grabbing"
            :alt="t('editor.move')"
            draggable="true"
            @dragstart.stop="onDragStart(item.id, $event)"
            @dragend="onDragEnd"
          />
          <button
            class="px-0.5 text-xs text-panel-text disabled:opacity-30"
            :title="t('editor.forward')"
            :disabled="index === 0"
            @click="layers.move(canvas, item.id, 'up')"
          >
            ▲
          </button>
          <button
            class="px-0.5 text-xs text-panel-text disabled:opacity-30"
            :title="t('editor.backward')"
            :disabled="index === layers.layers.length - 1"
            @click="layers.move(canvas, item.id, 'down')"
          >
            ▼
          </button>
          <img
            src="/assets/icons/delete-icon.svg"
            class="layer-item-icon h-5 w-5 cursor-pointer p-0.5"
            :alt="t('editor.delete')"
            @click="layers.removeLayer(canvas, item.id)"
          />
          <img
            :src="item.locked ? '/assets/icons/lock-icon.svg' : '/assets/icons/unlock-icon.svg'"
            class="layer-item-icon h-5 w-5 cursor-pointer p-0.5"
            :alt="item.locked ? t('editor.unlock') : t('editor.lock')"
            @click="layers.toggleLockLayer(canvas, item.id)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLayersStore } from '@/shared/stores/layers'
import { useEditorStore } from '@/shared/stores/editor'
import { useSelectionStore } from '@/shared/stores/selection'
import { useI18n } from 'vue-i18n'

defineProps<{ hideHeader?: boolean }>()
const emit = defineEmits<{ close: [] }>()

const draggingId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)
const layers = useLayersStore()
const editor = useEditorStore()
const selection = useSelectionStore()
const { t } = useI18n()

const canvas = computed(() => editor.canvas)

function onRename(id: string, e: Event): void {
  layers.rename(editor.canvas, id, (e.target as HTMLInputElement).value)
}

function onDragStart(id: string, e: DragEvent): void {
  draggingId.value = id
  if (!e.dataTransfer) return
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', id)
}

function onDragOver(id: string, e: DragEvent): void {
  if (!draggingId.value || draggingId.value === id) return
  dragOverId.value = id
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
}

function onDragLeave(id: string): void {
  if (dragOverId.value === id) dragOverId.value = null
}

function onDrop(index: number, e: DragEvent): void {
  const id = draggingId.value || e.dataTransfer?.getData('text/plain')
  if (id) layers.reorder(editor.canvas, id, index)
  onDragEnd()
}

function onDragEnd(): void {
  draggingId.value = null
  dragOverId.value = null
}
</script>

<style scoped>
[data-editor-theme='dark-unified'] .layer-item-icon {
  filter: brightness(0) invert(1);
}
</style>
