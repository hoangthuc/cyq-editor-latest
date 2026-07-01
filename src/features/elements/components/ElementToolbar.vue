<template>
  <component :is="panel" :key="panelKey" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSelectionStore } from '@/shared/stores/selection'
import { resolveElementComponent } from '@/features/elements/elementRegistry'

const panels = usePanelsStore()
const selection = useSelectionStore()

const panel = computed(() => resolveElementComponent(panels.elementDisplay))
const panelKey = computed(() => `${panels.elementDisplay}-${selection.activeId ?? 'none'}`)
</script>
