<template>
  <aside
    class="menu-left fixed top-0 left-0 z-50 hidden h-screen w-[110px] flex-col border-r border-shell-border bg-shell-bg text-shell-text select-none editor-scroll md:flex"
  >
    <!-- Logo — cùng chiều cao toolbar (40px) -->
    <div class="shell-logo">
      <a :href="logoHref" class="logo inline-block">
        <img alt="CYQ2023" :src="logoSrc" class="h-7 w-auto" />
      </a>
    </div>

    <!-- Navigation menu -->
    <ul class="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
      <li
        v-for="item in visibleItems"
        :key="item.component"
        class="menu-left-item w-full cursor-pointer select-none px-1 py-2 text-center transition-colors duration-150"
        :class="
          panels.componentDisplay === item.component
            ? 'menu-left-item--active text-shell-active'
            : 'text-shell-muted hover:text-shell-text'
        "
        @click="panels.toggleComponent(item.component)"
      >
        <span class="menu-left-icon mx-auto flex h-8 w-8 items-center justify-center">
          <img :src="item.icon" :alt="t(item.labelKey)" class="h-6 w-6 object-contain" />
        </span>
        <span class="mt-0.5 block text-xs leading-tight">{{ t(item.labelKey) }}</span>
      </li>
    </ul>

    <!-- Action buttons -->
    <div v-if="hasActions" class="shrink-0 space-y-1 border-t border-shell-border p-2">
      <span
        v-if="session.isAdmin && session.type === 'createTemplate'"
        :class="btnClass"
      >
        {{ t('editor.createTemplate') }}
      </span>
      <span
        v-else-if="session.owner && session.type === 'editTemplate'"
        :class="[btnClass, { 'pointer-events-none opacity-60': saving }]"
        @click="onSaveTemplate"
      >
        {{ saving ? `${t('editor.saving')}…` : t('editor.saveTemplate') }}
      </span>
      <template v-else-if="session.type === 'editProduct' && !session.isAdmin">
        <span
          data-type="save"
          :class="[btnClass, { 'pointer-events-none opacity-60': saving }]"
          @click="onSaveProduct"
        >
          {{ saving ? `${t('editor.saving')}…` : t('editor.saveProduct') }}
        </span>
        <span
          data-type="done"
          :class="[btnClass, { 'pointer-events-none opacity-60': saving }]"
          @click="onDoneProduct"
        >
          {{ t('editor.done') }}
        </span>
      </template>
      <span
        v-else-if="session.type !== 'editProduct' && session.isUser && !session.isAdmin"
        :class="[btnClass, { 'pointer-events-none opacity-60': saving }]"
        @click="onCreateProduct"
      >
        {{ saving ? `${t('editor.saving')}…` : t('editor.createProduct') }}
      </span>
    </div>

    <!-- Language + theme -->
    <div class="shrink-0 space-y-1 border-t border-shell-border p-2">
      <button
        type="button"
        class="shell-control theme-toggle flex cursor-pointer items-center justify-center gap-1 py-1.5"
        :title="isDarkUnified ? t('editor.lightToolbar') : t('editor.darkUnified')"
        :aria-label="isDarkUnified ? t('editor.lightToolbar') : t('editor.darkUnified')"
        @click="toggleChromeTheme"
      >
        <svg
          v-if="isDarkUnified"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
        <span class="truncate leading-tight">
          {{ isDarkUnified ? t('editor.light') : t('editor.dark') }}
        </span>
      </button>
      <select v-model="langModel" class="shell-control">
        <option v-for="l in languages" :key="l.code" :value="l.code">{{ l.name }}</option>
      </select>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import { useHeaderActions } from '@/shared/composables/useHeaderActions'
import { useEditorTheme } from '@/shared/composables/useEditorTheme'
import type { MenuItem } from '@/shared/types/editor'
import { EDITOR_MENU_ITEMS } from '@/shared/config/menuItems'

const panels = usePanelsStore()
const session = useSessionStore()
const { t } = useI18n()
const {
  saving,
  btnClass,
  languages,
  langModel,
  onSaveTemplate,
  onCreateProduct,
  onSaveProduct,
  onDoneProduct,
} = useHeaderActions()
const { isDarkUnified, logoSrc, logoHref, toggleChromeTheme } = useEditorTheme()

const items: MenuItem[] = EDITOR_MENU_ITEMS

const visibleItems = computed(() =>
  items.filter((item) => !item.onlyTypes || item.onlyTypes.includes(session.type)),
)

const hasActions = computed(
  () =>
    (session.isAdmin && session.type === 'createTemplate') ||
    (session.owner && session.type === 'editTemplate') ||
    (session.type === 'editProduct' && !session.isAdmin) ||
    (session.type !== 'editProduct' && session.isUser && !session.isAdmin),
)
</script>

<style scoped>
.menu-left-item:hover .menu-left-icon {
  background-color: var(--shell-hover);
}

.menu-left-item--active .menu-left-icon {
  background-color: var(--shell-active-muted);
}

.menu-left-icon {
  border-radius: 8px;
  transition: background-color 0.15s ease;
}
</style>
