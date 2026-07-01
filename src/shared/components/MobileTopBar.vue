<template>
  <header
    class="mobile-top-bar fixed top-0 right-0 left-0 z-50 flex h-11 items-center gap-2 border-b border-shell-border bg-shell-bg px-2 text-shell-text md:hidden"
  >
    <a :href="logoHref" class="shrink-0">
      <img alt="CYQ2023" :src="logoSrc" class="h-7 w-auto" />
    </a>

    <div class="mobile-zoom-group min-w-0 flex-1">
      <button
        type="button"
        class="mobile-top-btn mobile-zoom-btn"
        :title="t('editor.zoomOut')"
        @click="editor.zoomOut()"
      >
        −
      </button>
      <span class="mobile-zoom-value">{{ Math.round(editor.zoom * 100) }}%</span>
      <button
        type="button"
        class="mobile-top-btn mobile-zoom-btn"
        :title="t('editor.zoomIn')"
        @click="editor.zoomIn()"
      >
        +
      </button>
    </div>

    <button
      type="button"
      class="mobile-top-btn"
      :disabled="!editor.canUndo"
      :title="t('editor.undo')"
      @click="editor.undo()"
    >
      ↶
    </button>
    <button
      type="button"
      class="mobile-top-btn"
      :disabled="!editor.canRedo"
      :title="t('editor.redo')"
      @click="editor.redo()"
    >
      ↷
    </button>

    <button
      type="button"
      class="mobile-top-btn text-base"
      :aria-expanded="menuOpen"
      :title="t('editor.more')"
      @click="menuOpen = !menuOpen"
    >
      ⋮
    </button>

    <div
      v-if="menuOpen"
      class="absolute top-full right-2 z-50 min-w-[180px] overflow-hidden rounded-lg bg-panel-bg py-1 text-sm text-panel-text panel-shadow ring-1 ring-panel-border"
    >
      <template v-if="hasActions">
        <button
          v-if="session.isAdmin && session.type === 'createTemplate'"
          type="button"
          class="mobile-menu-item"
          disabled
        >
          {{ t('editor.createTemplate') }}
        </button>
        <button
          v-else-if="session.owner && session.type === 'editTemplate'"
          type="button"
          class="mobile-menu-item"
          :disabled="saving"
          @click="runSimple(onSaveTemplate)"
        >
          {{ saving ? `${t('editor.saving')}…` : t('editor.saveTemplate') }}
        </button>
        <template v-else-if="session.type === 'editProduct' && !session.isAdmin">
          <button
            type="button"
            class="mobile-menu-item"
            :disabled="saving"
            @click="run(onSaveProduct)"
          >
            {{ saving ? `${t('editor.saving')}…` : t('editor.saveProduct') }}
          </button>
          <button
            type="button"
            class="mobile-menu-item"
            :disabled="saving"
            @click="runDone(onDoneProduct)"
          >
            {{ t('editor.done') }}
          </button>
        </template>
        <button
          v-else-if="session.type !== 'editProduct' && session.isUser && !session.isAdmin"
          type="button"
          class="mobile-menu-item"
          :disabled="saving"
          @click="runSimple(onCreateProduct)"
        >
          {{ saving ? `${t('editor.saving')}…` : t('editor.createProduct') }}
        </button>
        <div class="my-1 border-t border-panel-border" />
      </template>

      <label class="flex items-center gap-2 px-3 py-2 text-xs">
        <span class="text-panel-muted">{{ t('editor.theme') }}</span>
        <button
          type="button"
          class="mobile-menu-item flex-1 text-left"
          @click="onToggleTheme"
        >
          {{ isDarkUnified ? t('editor.lightToolbar') : t('editor.darkUnified') }}
        </button>
      </label>

      <label class="flex items-center gap-2 px-3 py-2 text-xs">
        <span class="text-panel-muted">{{ t('editor.language') }}</span>
        <select
          v-model="langModel"
          class="min-w-0 flex-1 rounded border border-panel-border bg-panel-bg px-1 py-0.5 text-xs text-panel-text outline-none"
        >
          <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.name }}</option>
        </select>
      </label>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import { useHeaderActions } from '@/shared/composables/useHeaderActions'
import { useEditorTheme } from '@/shared/composables/useEditorTheme'

const editor = useEditorStore()
const session = useSessionStore()
const { t } = useI18n()
const {
  saving,
  languages,
  langModel,
  onSaveTemplate,
  onCreateProduct,
  onSaveProduct,
  onDoneProduct,
} = useHeaderActions()
const { isDarkUnified, logoSrc, logoHref, toggleChromeTheme } = useEditorTheme()

const menuOpen = ref(false)

const hasActions = computed(
  () =>
    (session.isAdmin && session.type === 'createTemplate') ||
    (session.owner && session.type === 'editTemplate') ||
    (session.type === 'editProduct' && !session.isAdmin) ||
    (session.type !== 'editProduct' && session.isUser && !session.isAdmin),
)

function onToggleTheme(): void {
  toggleChromeTheme()
  menuOpen.value = false
}

function runSimple(fn: () => void | Promise<void>): void {
  menuOpen.value = false
  void fn()
}

function run(fn: (event: MouseEvent) => void | Promise<void>): void {
  menuOpen.value = false
  const el = document.createElement('span')
  el.setAttribute('data-type', 'save')
  void fn({ currentTarget: el } as unknown as MouseEvent)
}

function runDone(fn: (event: MouseEvent) => void | Promise<void>): void {
  menuOpen.value = false
  const el = document.createElement('span')
  el.setAttribute('data-type', 'done')
  void fn({ currentTarget: el } as unknown as MouseEvent)
}

function onDocClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (!target?.closest('.mobile-top-bar')) menuOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<style scoped>
.mobile-top-btn {
  display: inline-flex;
  height: 32px;
  min-width: 32px;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 6px;
  background: transparent;
  padding: 0 6px;
  font-size: 18px;
  line-height: 1;
  color: var(--shell-text);
  cursor: pointer;
}

.mobile-top-btn:hover:not(:disabled) {
  background-color: var(--shell-hover);
}

.mobile-top-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

.mobile-zoom-group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.mobile-zoom-btn {
  min-width: 28px;
  height: 28px;
  font-size: 16px;
  font-weight: 600;
}

.mobile-zoom-value {
  min-width: 40px;
  text-align: center;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--shell-muted);
}

.mobile-menu-item {
  display: block;
  width: 100%;
  border: none;
  background: transparent;
  padding: 10px 12px;
  text-align: left;
  font-size: 13px;
  cursor: pointer;
}

.mobile-menu-item:hover:not(:disabled) {
  background-color: var(--chrome-hover);
}

.mobile-menu-item:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
