<template>
  <div class="flex h-full flex-col">
    <div class="shrink-0 px-3 pb-3 text-xs text-shell-muted">
      <button v-if="mode !== 'all'" type="button" class="text-editor-active" @click="showAll">
        {{ t('editor.all') }}
      </button>
      <span v-else>{{ t('editor.all') }}</span>

      <template v-if="mode === 'category'">
        <span class="px-1 text-shell-subtle">/</span>
        <button
          v-if="store.parentCategory"
          type="button"
          class="text-editor-active"
          @click="openCategory(store.parentCategory.publicId)"
        >
          {{ translateContent(store.parentCategory.name) }}
        </button>
        <span v-if="store.parentCategory" class="px-1 text-shell-subtle">/</span>
        <span>{{ store.currentCategory?.name ? translateContent(store.currentCategory.name) : '' }}</span>
      </template>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll">
      <p v-if="store.loading" class="py-4 text-center text-sm text-shell-muted">{{ t('editor.loading') }}...</p>

      <template v-else-if="mode === 'all'">
        <p v-if="!store.groups.length" class="py-4 text-center text-sm text-shell-subtle">
          {{ t('editor.noData') }}
        </p>

        <section v-for="group in store.groups" :key="group.id" class="mb-5">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-editor-active">{{ translateContent(group.name) }}</h3>
            <button
              type="button"
              class="text-xs font-semibold text-shell-text transition hover:text-editor-active"
              @click="openCategory(group.publicId)"
            >
              {{ t('editor.viewAll') }}
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <TemplateThumb
              v-for="tpl in group.list"
              :key="tpl.publicId"
              :template-item="tpl"
              @pick="onLoad(tpl.publicId)"
            />
          </div>
        </section>
      </template>

      <template v-else>
        <p
          v-if="!store.categoryGroups.length && !store.categoryTemplates.length"
          class="py-4 text-center text-sm text-shell-subtle"
        >
          {{ t('editor.noData') }}
        </p>

        <section v-for="group in store.categoryGroups" :key="group.id" class="mb-5">
          <div class="mb-3 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-editor-active">{{ translateContent(group.name) }}</h3>
            <button
              type="button"
              class="text-xs font-semibold text-shell-text transition hover:text-editor-active"
              @click="openCategory(group.publicId)"
            >
              {{ t('editor.viewAll') }}
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <TemplateThumb
              v-for="tpl in group.list"
              :key="tpl.publicId"
              :template-item="tpl"
              @pick="onLoad(tpl.publicId)"
            />
          </div>
        </section>

        <section v-if="store.categoryTemplates.length" class="mb-5">
          <h3 class="mb-3 text-sm font-semibold text-editor-active">
            {{ store.currentCategory?.name ? translateContent(store.currentCategory.name) : '' }}
          </h3>

          <div class="grid grid-cols-3 gap-2">
            <TemplateThumb
              v-for="tpl in store.categoryTemplates"
              :key="tpl.publicId"
              :template-item="tpl"
              @pick="onLoad(tpl.publicId)"
            />
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { defineComponent, h, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { translateContent } from '@/shared/i18n/translateContent'
import { useTemplateStore } from '@/shared/stores/template'
import { useEditorStore } from '@/shared/stores/editor'
import type { TemplateSummary } from '@/core/api/services'
import { deserializeCanvas, type CanvasTemplateJSON } from '@/core/canvas/canvasSerialization'

const { t } = useI18n()
const store = useTemplateStore()
const editor = useEditorStore()
const mode = ref<'all' | 'category'>('all')

const TemplateThumb = defineComponent({
  props: {
    templateItem: { type: Object as () => TemplateSummary, required: true },
  },
  emits: ['pick'],
  setup(props, { emit }) {
    return () =>
      h(
        'button',
        {
          type: 'button',
          class:
            'aspect-square overflow-hidden rounded bg-white/5 ring-1 ring-shell-border transition hover:ring-editor-active',
          onClick: () => emit('pick'),
        },
        props.templateItem.thumbnail
          ? h('img', {
              src: props.templateItem.thumbnail,
              alt: props.templateItem.name ?? 'template',
              class: 'h-full w-full object-contain',
              loading: 'lazy',
            })
          : h(
              'span',
              { class: 'flex h-full items-center justify-center px-1 text-center text-[10px] text-shell-subtle' },
              props.templateItem.name ? translateContent(props.templateItem.name) : '',
            ),
      )
  },
})

onMounted(() => {
  if (!store.groups.length) void store.loadList()
})

function showAll(): void {
  mode.value = 'all'
  if (!store.groups.length) void store.loadList()
}

async function openCategory(publicId: string): Promise<void> {
  mode.value = 'category'
  await store.loadCategory(publicId)
}

// Template.vue cũ: detailTemplate -> load template.data vào canvas.
// Phase 3 (basic): nạp thẳng data canvas bằng serializer. Scale theo product-area
// (ActiveSelection) sẽ tinh chỉnh ở Phase 4.
async function onLoad(publicId: string): Promise<void> {
  const detail = await store.fetchDetail(publicId)
  const data = detail?.data as CanvasTemplateJSON | undefined
  if (data && editor.canvas) {
    await deserializeCanvas(editor.canvas, data)
  }
}
</script>
