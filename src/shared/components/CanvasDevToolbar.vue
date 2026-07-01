<template>
  <!-- Desktop: FAB góc trái + popover dọc -->
  <div
    ref="rootEl"
    class="dev-toolbar pointer-events-auto absolute top-2 left-2 z-20 hidden md:block"
    @click.stop
  >
    <button
      class="dev-fab"
      type="button"
      :aria-expanded="isOpen"
      :aria-label="t('editor.toggleDevToolsMenu')"
      :title="t('editor.devTools')"
      @click="isOpen = !isOpen"
    >
      ☰
    </button>

    <div v-if="isOpen" class="dev-popover">
      <p class="dev-group-label">{{ t('editor.add') }}</p>
      <button class="dev-menu-item" type="button" @click="run('add-text')">+ {{ t('editor.text') }}</button>
      <button class="dev-menu-item" type="button" @click="run('add-rect')">+ {{ t('editor.rect') }}</button>
      <button class="dev-menu-item" type="button" @click="run('add-circle')">+ {{ t('tool.text.path.circle') }}</button>

      <div class="dev-separator" aria-hidden="true" />

      <p class="dev-group-label">{{ t('editor.view') }}</p>
      <div class="dev-zoom-row">
        <button class="dev-menu-item dev-menu-item--icon" type="button" :title="t('editor.zoomOut')" @click="editor.zoomOut()">
          −
        </button>
        <span class="dev-zoom-value">{{ Math.round(editor.zoom * 100) }}%</span>
        <button class="dev-menu-item dev-menu-item--icon" type="button" :title="t('editor.zoomIn')" @click="editor.zoomIn()">
          +
        </button>
      </div>

      <div class="dev-separator" aria-hidden="true" />

      <p class="dev-group-label">{{ t('editor.history') }}</p>
      <button
        class="dev-menu-item"
        type="button"
        :disabled="!editor.canUndo"
        @click="editor.undo()"
      >
        ↶ {{ t('editor.undo') }}
      </button>
      <button
        class="dev-menu-item"
        type="button"
        :disabled="!editor.canRedo"
        @click="editor.redo()"
      >
        ↷ {{ t('editor.redo') }}
      </button>

      <div class="dev-separator" aria-hidden="true" />

      <p class="dev-group-label">{{ t('editor.file') }}</p>
      <button class="dev-menu-item" type="button" @click="run('import')">{{ t('editor.import') }}</button>
      <button class="dev-menu-item" type="button" @click="run('export-png')">{{ t('editor.imagePng') }}</button>
      <button class="dev-menu-item" type="button" @click="run('export-json')">{{ t('editor.json') }}</button>
      <button class="dev-menu-item dev-menu-item--danger" type="button" @click="run('clear')">
        {{ t('editor.clear') }}
      </button>
    </div>
  </div>

  <!-- Mobile: FAB góc dưới phải + bottom sheet -->
  <div class="dev-toolbar-mobile pointer-events-auto absolute right-3 z-20 md:hidden" @click.stop>
    <button
      class="dev-fab dev-fab--mobile"
      type="button"
      :aria-expanded="isOpen"
      :aria-label="t('editor.toggleDevToolsMenu')"
      :title="t('editor.devTools')"
      @click="isOpen = !isOpen"
    >
      ☰
    </button>
  </div>

  <BottomSheet :open="isMobile && isOpen" :title="t('editor.devTools')" show-close @close="isOpen = false">
    <div class="dev-mobile-sheet">
      <p class="dev-group-label dev-group-label--mobile">{{ t('editor.add') }}</p>
      <div class="dev-mobile-grid">
        <button class="dev-mobile-tile" type="button" @click="run('add-text')">
          <span class="dev-mobile-tile-icon">T</span>
          <span>{{ t('editor.text') }}</span>
        </button>
        <button class="dev-mobile-tile" type="button" @click="run('add-rect')">
          <span class="dev-mobile-tile-icon">□</span>
          <span>{{ t('editor.rect') }}</span>
        </button>
        <button class="dev-mobile-tile" type="button" @click="run('add-circle')">
          <span class="dev-mobile-tile-icon">○</span>
          <span>{{ t('tool.text.path.circle') }}</span>
        </button>
      </div>

      <div class="dev-separator dev-separator--mobile" aria-hidden="true" />

      <p class="dev-group-label dev-group-label--mobile">{{ t('editor.file') }}</p>
      <div class="dev-mobile-grid dev-mobile-grid--2">
        <button class="dev-mobile-tile" type="button" @click="run('import')">
          <span class="dev-mobile-tile-icon">↑</span>
          <span>{{ t('editor.import') }}</span>
        </button>
        <button class="dev-mobile-tile" type="button" @click="run('export-png')">
          <span class="dev-mobile-tile-icon">{{ t('editor.png') }}</span>
          <span>{{ t('editor.imagePng') }}</span>
        </button>
        <button class="dev-mobile-tile" type="button" @click="run('export-json')">
          <span class="dev-mobile-tile-icon">{ }</span>
          <span>{{ t('editor.json') }}</span>
        </button>
        <button class="dev-mobile-tile dev-mobile-tile--danger" type="button" @click="run('clear')">
          <span class="dev-mobile-tile-icon">✕</span>
          <span>{{ t('editor.clear') }}</span>
        </button>
      </div>
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'
import { useBreakpoint } from '@/shared/composables/useBreakpoint'
import BottomSheet from '@/shared/components/BottomSheet.vue'

export type DevToolbarAction =
  | 'add-text'
  | 'add-rect'
  | 'add-circle'
  | 'import'
  | 'export-png'
  | 'export-json'
  | 'clear'

const emit = defineEmits<{ action: [DevToolbarAction] }>()

const editor = useEditorStore()
const { t } = useI18n()
const { isMobile } = useBreakpoint()

const rootEl = ref<HTMLElement | null>(null)
const isOpen = ref(false)

watch(isMobile, (mobile) => {
  if (mobile) isOpen.value = false
})

function run(action: DevToolbarAction): void {
  emit('action', action)
  if (isMobile.value) isOpen.value = false
}

function onDocClick(event: MouseEvent): void {
  if (!isOpen.value || isMobile.value) return
  const target = event.target as HTMLElement | null
  if (rootEl.value?.contains(target)) return
  isOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<style scoped>
.dev-toolbar-mobile {
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
}

.dev-fab {
  display: inline-flex;
  height: 40px;
  width: 40px;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 8px;
  background-color: rgba(255, 255, 255, 0.95);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
  font-size: 16px;
  line-height: 1;
  color: #374151;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.dev-fab:hover {
  background-color: #f0f4f8;
}

.dev-fab--mobile {
  height: 48px;
  width: 48px;
  border-radius: 9999px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
}

.dev-popover {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 10;
  display: flex;
  min-width: 168px;
  flex-direction: column;
  gap: 2px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.98);
  padding: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.dev-group-label {
  margin: 4px 8px 2px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(0, 0, 0, 0.4);
}

.dev-group-label--mobile {
  margin: 0 4px 8px;
  font-size: 11px;
}

.dev-menu-item {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 6px;
  border: none;
  border-radius: 6px;
  background: transparent;
  padding: 8px 10px;
  text-align: left;
  font-size: 12px;
  line-height: 1;
  color: #374151;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.dev-menu-item:hover:not(:disabled) {
  background-color: #f0f4f8;
  color: #266382;
}

.dev-menu-item:disabled {
  opacity: 0.35;
  cursor: default;
}

.dev-menu-item--icon {
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
}

.dev-zoom-row .dev-menu-item--icon {
  flex: 0 0 36px;
  padding: 8px 0;
}

.dev-menu-item--danger {
  color: #b91c1c;
}

.dev-menu-item--danger:hover:not(:disabled) {
  background-color: #fef2f2;
  color: #991b1b;
}

.dev-separator {
  height: 1px;
  margin: 4px 6px;
  background-color: rgba(0, 0, 0, 0.08);
}

.dev-separator--mobile {
  margin: 12px 4px;
}

.dev-zoom-row {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 2px;
}

.dev-zoom-value {
  min-width: 48px;
  flex: 1;
  text-align: center;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.5);
}

.dev-mobile-sheet {
  padding: 0 12px 16px;
}

.dev-mobile-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dev-mobile-grid--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.dev-mobile-tile {
  display: flex;
  min-height: 72px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 10px;
  background: #f8fafc;
  padding: 10px 6px;
  font-size: 11px;
  line-height: 1.2;
  color: #374151;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.dev-mobile-tile:hover {
  background-color: #f0f4f8;
  border-color: rgba(38, 99, 130, 0.25);
}

.dev-mobile-tile--danger {
  color: #b91c1c;
  background-color: #fef2f2;
  border-color: rgba(185, 28, 28, 0.15);
}

.dev-mobile-tile-icon {
  font-size: 18px;
  font-weight: 700;
  line-height: 1;
}
</style>
