<template>
  <nav
    class="mobile-bottom-nav fixed right-0 bottom-0 left-0 z-50 flex items-stretch border-t border-shell-border bg-shell-bg text-shell-text md:hidden"
    :aria-label="t('editor.navigation')"
  >
    <button
      v-for="item in visibleItems"
      :key="item.component"
      type="button"
      class="mobile-nav-item"
      :class="{ 'mobile-nav-item--active': panels.componentDisplay === item.component }"
      @click="onNavClick(item.component)"
    >
      <img :src="item.icon" :alt="t(item.labelKey)" class="h-5 w-5 object-contain" />
      <span class="mobile-nav-label">{{ t(item.labelKey) }}</span>
    </button>

    <button
      type="button"
      class="mobile-nav-item"
      :class="{ 'mobile-nav-item--active': layerOpen }"
      @click="onLayerClick"
    >
      <img src="/assets/icons/layer-icon.svg" alt="" class="h-5 w-5 object-contain" />
      <span class="mobile-nav-label">{{ t('editor.layer.title') }}</span>
    </button>

    <button
      v-if="session.type === 'editProduct'"
      type="button"
      class="mobile-nav-item"
      :class="{ 'mobile-nav-item--active': pagesOpen }"
      @click="onPagesClick"
    >
      <img src="/assets/icons/pages.svg" alt="" class="h-5 w-5 object-contain" />
      <span class="mobile-nav-label">{{ t('editor.pages') }}</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { EDITOR_MENU_ITEMS } from '@/shared/config/menuItems'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSessionStore } from '@/shared/stores/session'
import { useI18n } from 'vue-i18n'
import { useMobilePanelsStore } from '@/shared/stores/mobilePanels'

const panels = usePanelsStore()
const session = useSessionStore()
const mobilePanels = useMobilePanelsStore()
const { t } = useI18n()

const visibleItems = computed(() =>
  EDITOR_MENU_ITEMS.filter((item) => !item.onlyTypes || item.onlyTypes.includes(session.type)),
)

const layerOpen = computed(() => mobilePanels.layerOpen)
const pagesOpen = computed(() => mobilePanels.pagesOpen)

function onNavClick(component: string): void {
  mobilePanels.closeAuxiliary()
  panels.toggleComponent(component)
}

function onLayerClick(): void {
  panels.closeComponent()
  panels.closeTool()
  mobilePanels.toggleLayer()
}

function onPagesClick(): void {
  panels.closeComponent()
  panels.closeTool()
  mobilePanels.togglePages()
}
</script>

<style scoped>
.mobile-bottom-nav {
  padding-bottom: env(safe-area-inset-bottom, 0px);
  min-height: calc(56px + env(safe-area-inset-bottom, 0px));
}

.mobile-nav-item {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: none;
  background: transparent;
  padding: 6px 2px;
  color: var(--shell-text-muted);
  cursor: pointer;
  transition: color 0.15s ease, background-color 0.15s ease;
}

.mobile-nav-item:hover {
  color: var(--shell-text);
  background-color: var(--shell-hover);
}

.mobile-nav-item--active {
  color: var(--color-editor-active);
}

.mobile-nav-label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
  line-height: 1.1;
}
</style>
