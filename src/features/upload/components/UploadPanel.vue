<template>
  <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 editor-scroll text-panel-text">
    <label class="mb-2 block text-xs font-semibold text-editor-active">
      {{ t('editor.uploadFromDevices') }}
    </label>
    <div
      class="relative mb-5 rounded border border-dashed border-shell-border px-3 py-5 text-center text-sm text-shell-muted"
    >
      <img src="/assets/icons/upload_file.svg" alt="" class="mr-1 inline-block h-5 w-5 align-middle" />
      <span>{{ t('editor.dropFilesAndBrowse') }}</span>
      <input
        type="file"
        multiple
        accept="image/*,.svg"
        class="absolute inset-0 cursor-pointer opacity-0"
        :disabled="uploading"
        @change="onUploadFiles"
      />
    </div>

    <label class="mb-2 block text-xs font-semibold text-editor-active">
      {{ t('editor.uploadedFiles') }}
    </label>

    <div class="flex flex-wrap gap-2">
      <div
        v-for="(preview, idx) in uploadPreviews"
        :key="`preview-${idx}`"
        class="relative h-[75px] overflow-hidden rounded bg-white"
      >
        <img :src="preview" alt="" class="h-full w-auto" />
        <div class="absolute inset-0 flex items-center justify-center bg-black/40">
          <img src="/assets/icons/tube-spinner.svg" alt="" class="h-6 w-6 animate-spin" />
        </div>
      </div>

      <div
        v-for="item in photos"
        :key="item._id"
        class="group relative h-[75px] overflow-hidden rounded bg-white"
      >
        <img :src="(item.media?.url as string) ?? ''" alt="" class="h-full w-auto" />
        <button
          type="button"
          class="absolute inset-0 hidden items-center justify-center bg-black/35 group-hover:flex"
          :title="t('editor.insert')"
          @click="insertPhoto(item)"
        >
          <img src="/assets/icons/plus.svg" alt="" class="h-5 w-5" />
        </button>
        <button
          type="button"
          class="absolute top-1 right-1 hidden rounded bg-black/50 p-0.5 group-hover:block"
          :title="t('editor.delete')"
          @click.stop="removePhoto(item._id!)"
        >
          <img src="/assets/icons/delete.svg" alt="" class="h-4 w-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useEditorStore } from '@/shared/stores/editor'
import { usePagesStore } from '@/shared/stores/pages'
import { useUiStore } from '@/shared/stores/ui'
import { mediaService, photoService, type MediaListItem } from '@/core/api/services'
import { addMediaFromUrl } from '@/core/canvas/canvasObjects'
import { ungroup } from '@/core/canvas/canvasElementOps'
import type { FabricObject, Group } from '@/core/fabric/fabricAdapter'
import { userPhotoFullUrl, userPhotoThumbnailUrl } from '@/features/upload/utils/userPhotoMedia'

const { t } = useI18n()
const editor = useEditorStore()
const pages = usePagesStore()
const ui = useUiStore()

const photos = ref<MediaListItem[]>([])
const uploadPreviews = ref<string[]>([])
const uploading = ref(false)

onMounted(() => {
  void loadPhotos()
})

async function loadPhotos(): Promise<void> {
  const res = await photoService.userList()
  if (!res.result || !Array.isArray(res.data)) return
  photos.value = res.data
    .filter((item) => item.media)
    .map((item) => ({
      ...item,
      media: {
        ...item.media,
        url: userPhotoThumbnailUrl(item),
      },
    }))
    .sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0
      return tb - ta
    })
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

async function onUploadFiles(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = input.files
  input.value = ''
  if (!files?.length) return

  uploading.value = true
  uploadPreviews.value = []

  try {
    for (const file of files) {
      uploadPreviews.value.push(await readFileAsDataUrl(file))
    }

    for (const file of files) {
      const mediaRes = await mediaService.uploadFile(file)
      const mediaId = (mediaRes as { _id?: string })._id
      if (!mediaRes.result || !mediaId) continue
      await photoService.createUserPhoto({ name: file.name, media: mediaId })
    }

    await loadPhotos()
  } finally {
    uploading.value = false
    uploadPreviews.value = []
  }
}

async function insertPhoto(item: MediaListItem): Promise<void> {
  const canvas = editor.canvas
  if (!canvas) return

  const url = userPhotoFullUrl(item)
  if (!url) return

  const obj = await addMediaFromUrl(canvas, url, pages.currentId)
  if (!obj) return

  ;(obj as FabricObject & { link?: string }).link = url

  const group = obj as Group & { _objects?: unknown[] }
  if (obj.type === 'group' && Array.isArray(group._objects) && group._objects.length < 40) {
    ungroup(canvas)
  }
}

async function removePhoto(id: string): Promise<void> {
  const confirmed = await ui.confirm(t('editor.deletePhotoConfirm'), {
    title: t('editor.warning'),
    confirmText: t('editor.delete'),
    cancelText: t('editor.cancel'),
  })
  if (!confirmed) return

  const res = await photoService.deleteUserPhoto(id)
  if (!res.result) {
    await ui.alert(res.message ?? t('editor.uploadFailed'), { variant: 'danger' })
    return
  }

  photos.value = photos.value.filter((item) => item._id !== id)
  ui.toast(t('editor.imageDeleted'), { variant: 'success' })
}
</script>
