<template>
  <div class="flex h-full flex-col">
    <div class="shrink-0 px-3 pb-3 text-xs text-shell-muted">
      <button v-if="mode !== 'all'" type="button" class="text-editor-active" @click="mode = 'all'">
        {{ t('menu.background') }}
      </button>
      <span v-if="mode !== 'all'" class="px-1 text-shell-subtle">/</span>
      <span>{{ mode === 'all' ? t('editor.allCaps') : translateContent(modeTitle) }}</span>
    </div>

    <div v-if="mode === 'all'" class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll">
      <section class="mb-5">
        <h3 class="mb-3 text-sm font-semibold text-editor-active">{{ t('editor.transparent') }}</h3>
        <button
          type="button"
          class="h-[66px] w-[74px] overflow-hidden rounded ring-1 ring-shell-border transition hover:ring-editor-active"
          @click="onTransparent"
        >
          <img src="/assets/images/transparent.svg" alt="transparent" class="h-full w-full object-cover" />
        </button>
      </section>

      <BackgroundRow :title="t('editor.solidColor')" :view-all-label="t('editor.viewAll')" @view-all="mode = 'solid'">
        <button
          v-for="(color, idx) in previewSolids"
          :key="`${color}-${idx}`"
          type="button"
          class="h-16 w-16 shrink-0 rounded bg-white/5 shadow-[0_0_0_1px_rgb(255_255_255/0.12)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-editor-active)]"
          :style="{ backgroundColor: color }"
          @click="applySolid(color)"
        />
      </BackgroundRow>

      <BackgroundRow :title="t('editor.gradientColor')" :view-all-label="t('editor.viewAll')" @view-all="mode = 'gradient'">
        <button
          v-for="item in previewGradients"
          :key="item._id"
          type="button"
          class="h-16 w-16 shrink-0 rounded bg-white/5 shadow-[0_0_0_1px_rgb(255_255_255/0.12)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-editor-active)]"
          :style="gradientStyle(item)"
          @click="applyGradient(item)"
        />
      </BackgroundRow>

      <BackgroundRow :title="t('editor.patterns')" :view-all-label="t('editor.viewAll')" @view-all="mode = 'pattern'">
        <button
          v-for="item in previewPatterns"
          :key="item._id"
          type="button"
          class="h-16 w-16 shrink-0 rounded bg-white/5 bg-cover bg-center shadow-[0_0_0_1px_rgb(255_255_255/0.12)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-editor-active)]"
          :style="{ backgroundImage: `url(${getUrl(item)})` }"
          @click="onPattern(getUrl(item))"
        />
      </BackgroundRow>

      <BackgroundRow :title="t('editor.others')" :view-all-label="t('editor.viewAll')" @view-all="mode = 'other'">
        <button
          v-for="item in previewOthers"
          :key="item._id"
          type="button"
          class="h-16 w-16 shrink-0 rounded bg-white/5 bg-cover bg-center shadow-[0_0_0_1px_rgb(255_255_255/0.12)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-editor-active)]"
          :style="{ backgroundImage: `url(${getUrl(item)})` }"
          @click="onImage(getUrl(item))"
        />
      </BackgroundRow>
    </div>

    <div v-else-if="mode === 'solid'" class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll">
      <div class="mb-4 flex gap-2">
        <select
          v-if="solidGroups.length > 1"
          v-model="selectedSolidGroupId"
          class="min-w-0 flex-1 rounded bg-shell-field px-2 py-2 text-sm text-shell-text outline-none ring-1 ring-shell-border"
        >
          <option v-for="group in solidGroups" :key="group._id ?? group.name" :value="solidGroupKey(group)">
            {{ group.name ? translateContent(group.name) : t('editor.solidColor') }}
          </option>
        </select>
        <input
          v-model="solidColor"
          type="color"
          class="h-9 w-11 cursor-pointer rounded border border-shell-border bg-transparent"
          @input="applySolidFromControls"
        />
      </div>
      <div class="mb-4">
        <div class="mb-1 flex justify-between text-xs text-shell-muted">
          <span>{{ t('editor.opacity') }}</span>
          <span>{{ Math.round(solidOpacity * 100) }}%</span>
        </div>
        <input
          v-model.number="solidOpacity"
          type="range"
          min="0"
          max="1"
          step="0.01"
          class="w-full"
          @input="applySolidFromControls"
        />
      </div>
      <div class="grid grid-cols-5 gap-3">
        <button
          v-for="(color, idx) in solids"
          :key="`${color}-${idx}`"
          type="button"
          class="aspect-square rounded ring-1 ring-shell-border transition hover:ring-editor-active"
          :style="{ backgroundColor: color }"
          @click="applySolid(color)"
        />
      </div>
    </div>

    <div v-else-if="mode === 'gradient'" class="flex min-h-0 flex-1 flex-col">
      <div class="px-3 pb-2">
        <div class="relative">
          <input
            v-model="gradientKeyword"
            type="text"
            :placeholder="t('editor.search')"
            class="w-full rounded bg-shell-field px-3 py-2 pr-8 text-sm text-shell-text outline-none ring-1 ring-shell-border focus:ring-editor-active"
            @input="searchGradientTags"
            @keyup.enter="searchGradientItems"
          />
          <img
            src="/assets/icons/search.svg"
            alt="search"
            class="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 opacity-60"
          />
        </div>
      </div>

      <div v-if="gradientTags.length" class="flex gap-2 overflow-x-auto px-3 pb-2 editor-scroll">
        <button
          v-for="tag in gradientTags"
          :key="tag._id"
          type="button"
          class="shrink-0 rounded border border-shell-border px-2 py-1 text-xs text-shell-text transition hover:border-editor-active hover:text-shell-text"
          @dblclick="selectGradientTag(tag)"
        >
          {{ translateContent(tag.name) }}
        </button>
      </div>

      <div v-if="gradientSelectedTags.length" class="flex flex-wrap gap-2 px-3 pb-2">
        <button
          v-for="tag in gradientSelectedTags"
          :key="tag._id"
          type="button"
          class="rounded bg-editor-active/20 px-2 py-1 text-xs text-shell-text ring-1 ring-editor-active/60"
          @click="clearGradientTag(tag._id)"
        >
          {{ translateContent(tag.name) }} <span class="text-shell-muted">x</span>
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll" @scroll="onGradientScroll">
        <p v-if="gradientLoading" class="py-4 text-center text-sm text-shell-muted">
          {{ t('editor.loading') }}...
        </p>
        <p v-else-if="!gradients.length" class="py-4 text-center text-sm text-shell-subtle">
          {{ t('editor.noData') }}
        </p>
        <div v-else class="grid grid-cols-3 gap-3">
          <button
            v-for="item in gradients"
            :key="item._id"
            type="button"
            class="aspect-square rounded ring-1 ring-shell-border transition hover:ring-editor-active"
            :style="gradientStyle(item)"
            @click="applyGradient(item)"
          />
        </div>
      </div>
    </div>

    <div v-else-if="mode === 'pattern'" class="min-h-0 flex-1">
      <TaggedMediaGridPanel
        :load-items="backgroundService.patterns"
        :load-tags="backgroundService.tags"
        :get-url="getUrl"
        :on-select="onPattern"
        image-fit="cover"
      />
    </div>

    <div v-else class="min-h-0 flex-1">
      <TaggedMediaGridPanel
        :load-items="backgroundService.images"
        :load-tags="backgroundService.tags"
        :get-url="getUrl"
        :on-select="onImage"
        image-fit="cover"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref } from 'vue'
import TaggedMediaGridPanel from '@/shared/components/TaggedMediaGridPanel.vue'
import { useI18n } from 'vue-i18n'
import { translateContent } from '@/shared/i18n/translateContent'
import { useEditorStore } from '@/shared/stores/editor'
import {
  backgroundService,
  type ApiResult,
  type BackgroundColorGroup,
  type BackgroundGradientItem,
  type GradientStop,
  type MediaListItem,
  type TagItem,
} from '@/core/api/services'
import {
  setBackgroundColor,
  setBackgroundGradient,
  setBackgroundImageFromUrl,
  setBackgroundPatternFromUrl,
  setBackgroundTransparent,
} from '@/core/canvas/canvasObjects'

const { t } = useI18n()
const editor = useEditorStore()

type Mode = 'all' | 'solid' | 'gradient' | 'pattern' | 'other'

const mode = ref<Mode>('all')
const solidGroups = ref<BackgroundColorGroup[]>([])
const selectedSolidGroupId = ref('')
const solidColor = ref('#000000')
const solidOpacity = ref(1)
const gradients = ref<BackgroundGradientItem[]>([])
const gradientKeyword = ref('')
const gradientQuerySearch = ref(false)
const gradientTags = ref<TagItem[]>([])
const gradientSelectedTags = ref<TagItem[]>([])
const gradientLoading = ref(false)
const gradientPerPage = ref(30)
const gradientLoadMore = ref(true)
const patterns = ref<MediaListItem[]>([])
const others = ref<MediaListItem[]>([])

const modeTitle = computed(() => {
  const titles: Record<Exclude<Mode, 'all'>, string> = {
    solid: 'Solid color',
    gradient: 'Gradient color',
    pattern: 'Patterns',
    other: 'Others',
  }
  return mode.value === 'all' ? 'ALL' : titles[mode.value]
})

const solids = computed(() => {
  const selected = solidGroups.value.find((group) => solidGroupKey(group) === selectedSolidGroupId.value)
  return selected?.data ?? solidGroups.value[0]?.data ?? []
})
const previewSolids = computed(() => solids.value.slice(0, 8))
const previewGradients = computed(() => gradients.value.slice(0, 8))
const previewPatterns = computed(() => patterns.value.slice(0, 8))
const previewOthers = computed(() => others.value.slice(0, 8))

const BackgroundRow = defineComponent({
  props: {
    title: { type: String, required: true },
    viewAllLabel: { type: String, required: true },
  },
  emits: ['viewAll'],
  setup(props, { emit, slots }) {
    return () =>
      h('section', { class: 'mb-5' }, [
        h('div', { class: 'mb-3 flex items-center justify-between' }, [
          h('h3', { class: 'text-sm font-semibold text-editor-active' }, props.title),
          h(
            'button',
            {
              type: 'button',
              class: 'text-xs font-semibold text-shell-text transition hover:text-editor-active',
              onClick: () => emit('viewAll'),
            },
            props.viewAllLabel,
          ),
        ]),
        h('div', { class: 'flex gap-4 overflow-x-auto pb-1 editor-scroll' }, slots.default?.()),
      ])
  },
})

function onTransparent(): void {
  if (editor.canvas) setBackgroundTransparent(editor.canvas)
}

function solidGroupKey(group: BackgroundColorGroup): string {
  return group._id ?? group.name ?? ''
}

function withOpacity(hex: string, opacity: number): string {
  const clean = hex.replace('#', '')
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean
  if (normalized.length !== 6 || opacity >= 1) return hex
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, '0')
  return `#${normalized}${alpha}`
}

function applySolid(color: string): void {
  solidColor.value = color
  if (editor.canvas) setBackgroundColor(editor.canvas, withOpacity(color, solidOpacity.value))
}

function applySolidFromControls(): void {
  applySolid(solidColor.value)
}

function validStops(item: BackgroundGradientItem): GradientStop[] {
  return (item.data ?? []).filter((stop) => stop.color && Number.isFinite(stop.offset))
}

function gradientCss(stops: GradientStop[]): string {
  if (!stops.length) return 'transparent'
  const parts = stops.map((stop) => `${stop.color} ${stop.offset * 100}%`).join(', ')
  return `linear-gradient(to bottom right, ${parts})`
}

function gradientStyle(item: BackgroundGradientItem): Record<string, string> {
  return { backgroundImage: gradientCss(validStops(item)) }
}

function applyGradient(item: BackgroundGradientItem): void {
  const stops = validStops(item)
  if (editor.canvas && stops.length) setBackgroundGradient(editor.canvas, stops)
}

function uniqueTags(list: TagItem[]): TagItem[] {
  return Array.from(new Map(list.map((tag) => [tag._id, tag])).values())
}

function gradientResponseTags(res: ApiResult<BackgroundGradientItem[]>): TagItem[] {
  return Array.isArray(res.tags) ? (res.tags as TagItem[]) : []
}

async function loadGradientTags(): Promise<void> {
  const lastTag = gradientSelectedTags.value[gradientSelectedTags.value.length - 1]
  const filter = lastTag ? { parent: lastTag._id } : { isFeatured: 1 }
  const res = await backgroundService.tags(filter)
  gradientTags.value = res.result && Array.isArray(res.data) ? uniqueTags(res.data) : []
}

async function loadGradients(): Promise<ApiResult<BackgroundGradientItem[]>> {
  gradientLoading.value = true
  try {
    const filter: Record<string, unknown> = {}
    if (gradientKeyword.value && gradientQuerySearch.value) filter.name = gradientKeyword.value
    if (gradientSelectedTags.value.length) filter.tags = gradientSelectedTags.value.map((tag) => tag._id)

    const res = await backgroundService.gradients(filter, { page: 1, perPage: gradientPerPage.value })
    gradients.value = res.result && Array.isArray(res.data) ? res.data : []
    gradientLoadMore.value = Boolean(res.result && Array.isArray(res.data) && res.data.length)
    return res
  } finally {
    gradientLoading.value = false
  }
}

function resetGradientPaging(): void {
  gradientPerPage.value = 30
  gradientLoadMore.value = true
}

async function searchGradientTags(): Promise<void> {
  resetGradientPaging()
  if (!gradientKeyword.value) {
    await loadGradients()
    await loadGradientTags()
    return
  }

  const res = await backgroundService.tags({ name: gradientKeyword.value })
  gradientTags.value = res.result && Array.isArray(res.data) ? uniqueTags(res.data) : []
}

async function searchGradientItems(): Promise<void> {
  resetGradientPaging()
  gradientQuerySearch.value = true
  const res = await loadGradients()
  const nextTags = gradientResponseTags(res)
  if (nextTags.length) gradientTags.value = nextTags
  gradientQuerySearch.value = false
  await loadGradientTags()
}

async function selectGradientTag(tag: TagItem): Promise<void> {
  resetGradientPaging()
  if (!gradientSelectedTags.value.some((item) => item._id === tag._id)) {
    gradientSelectedTags.value.push(tag)
  }
  const res = await loadGradients()
  const nextTags = gradientResponseTags(res)
  if (nextTags.length) gradientTags.value = nextTags
  await loadGradientTags()
}

async function clearGradientTag(id: string): Promise<void> {
  gradientSelectedTags.value = gradientSelectedTags.value.filter((tag) => tag._id !== id)
  resetGradientPaging()
  const res = await loadGradients()
  const nextTags = gradientResponseTags(res)
  if (nextTags.length) gradientTags.value = nextTags
  await loadGradientTags()
}

async function onGradientScroll(event: Event): Promise<void> {
  const element = event.target as HTMLElement
  if (element.scrollHeight - element.scrollTop <= element.clientHeight && gradientLoadMore.value) {
    gradientPerPage.value += 10
    await loadGradients()
  }
}

const getUrl = (item: MediaListItem): string => item.media?.url ?? ''

async function onPattern(url: string): Promise<void> {
  if (editor.canvas && url) await setBackgroundPatternFromUrl(editor.canvas, url)
}

async function onImage(url: string): Promise<void> {
  if (editor.canvas && url) await setBackgroundImageFromUrl(editor.canvas, url)
}

onMounted(async () => {
  const [colorRes, gradientRes, gradientTagRes, patternRes, otherRes] = await Promise.all([
    backgroundService.colors(),
    backgroundService.gradients({}, { page: 1, perPage: 30 }),
    backgroundService.tags({ isFeatured: 1 }),
    backgroundService.patterns({}, { page: 1, perPage: 12 }),
    backgroundService.images({}, { page: 1, perPage: 12 }),
  ])

  solidGroups.value = colorRes.result && Array.isArray(colorRes.data) ? colorRes.data : []
  selectedSolidGroupId.value = solidGroupKey(solidGroups.value[0] ?? {})
  solidColor.value = solids.value[0] ?? '#000000'
  gradients.value = gradientRes.result && Array.isArray(gradientRes.data) ? gradientRes.data : []
  gradientTags.value = gradientTagRes.result && Array.isArray(gradientTagRes.data) ? uniqueTags(gradientTagRes.data) : []
  patterns.value = patternRes.result && Array.isArray(patternRes.data) ? patternRes.data : []
  others.value = otherRes.result && Array.isArray(otherRes.data) ? otherRes.data : []
})
</script>
