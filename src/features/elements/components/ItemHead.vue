<template>
  <div
    class="item-head inline-flex h-full shrink-0 items-center gap-2 border-r border-[#EBECF0] px-4"
    :class="title ? 'font-bold' : ''"
  >
    <label
      class="head-item-label inline-flex cursor-pointer items-center rounded px-1 py-1 text-xs leading-none transition-colors duration-150 hover:bg-chrome-hover hover:text-editor-active"
      @click="$emit('label-click', $event)"
    >
      <slot name="label">{{ label }}</slot>
    </label>
    <div v-if="$slots.default" class="inline-flex items-center gap-0.5">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label?: string
  title?: boolean
}>()
defineEmits<{ 'label-click': [event: Event] }>()
</script>
