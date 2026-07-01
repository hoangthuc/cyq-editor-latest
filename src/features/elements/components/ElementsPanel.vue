<template>
  <div class="flex h-full flex-col">
    <div class="flex shrink-0 border-b border-shell-border">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        class="elements-tab flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-xs transition-colors duration-150"
        :class="
          panels.elementsTab === tab.id
            ? 'elements-tab--active border-b-2 border-editor-active font-semibold text-editor-active'
            : 'text-shell-muted hover:bg-shell-hover hover:text-shell-text'
        "
        @click="panels.setElementsTab(tab.id)"
      >
        <img
          :src="tab.icon"
          :alt="t(tab.labelKey)"
          class="h-5 w-5 object-contain"
          :class="panels.elementsTab === tab.id ? 'opacity-100' : 'opacity-70'"
        />
        <span>{{ t(tab.labelKey) }}</span>
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-hidden pt-3">
      <PicturePanel v-if="panels.elementsTab === 'picture'" />
      <PhotoPanel v-else-if="panels.elementsTab === 'photo'" />
      <TextPanel v-else-if="panels.elementsTab === 'text'" />
      <QrPanel v-else-if="panels.elementsTab === 'qr'" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePanelsStore, type ElementsTab } from '@/shared/stores/panels'
import { useI18n } from 'vue-i18n'
import PicturePanel from '@/features/picture/components/PicturePanel.vue'
import PhotoPanel from '@/features/photo/components/PhotoPanel.vue'
import TextPanel from '@/features/text/components/TextPanel.vue'
import QrPanel from '@/features/qr/components/QrPanel.vue'

const panels = usePanelsStore()
const { t } = useI18n()

const tabs: { id: ElementsTab; labelKey: string; icon: string }[] = [
  { id: 'picture', labelKey: 'menu.pictures', icon: '/assets/icons/picture.svg' },
  { id: 'photo', labelKey: 'menu.photos', icon: '/assets/icons/photo.svg' },
  { id: 'text', labelKey: 'menu.texts', icon: '/assets/icons/text.svg' },
  { id: 'qr', labelKey: 'menu.qr', icon: '/assets/icons/qr.svg' },
]
</script>
