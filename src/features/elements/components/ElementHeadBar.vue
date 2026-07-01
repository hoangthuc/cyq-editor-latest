<template>
  <div
    class="component-head absolute top-11 right-0 left-0 z-[7] flex h-10 w-full items-center overflow-x-auto border-b border-chrome-border bg-chrome-bg text-xs whitespace-nowrap text-chrome-text shadow-sm select-none editor-scroll md:top-0 md:left-[110px] md:h-[40px] md:w-[calc(100%-110px)]"
  >
    <slot />
  </div>
</template>

<script setup lang="ts"></script>

<style scoped>
.component-head :deep(.item-head-span) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  padding: 0;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.component-head :deep(.item-head-span:hover) {
  background-color: var(--chrome-hover);
}

.component-head :deep(.item-head-span:active) {
  background-color: var(--chrome-hover-active);
}

.component-head :deep(img) {
  display: block;
  height: 18px;
  width: 18px;
  object-fit: contain;
}

.component-head :deep(.head-swatch) {
  height: 22px;
  width: 22px;
  transition: box-shadow 0.15s ease;
}

.component-head :deep(.head-swatch:hover) {
  box-shadow: 0 0 0 2px var(--chrome-focus-ring);
}

.component-head :deep(.thumbnail-image) {
  height: 22px;
  max-width: 40px;
}

.component-head :deep(input[type='number']) {
  width: 50px;
  font-size: 12px;
  line-height: 1;
  color: var(--chrome-text-muted);
  background: transparent;
}

.component-head :deep(input[type='range']) {
  width: 200px;
}
</style>
