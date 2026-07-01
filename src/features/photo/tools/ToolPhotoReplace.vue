<template>
  <div class="px-3 pb-6 text-panel-text">
    <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('editor.uploadFromDevices') }}</label>
    <div
      class="relative mb-4 rounded border border-dashed border-panel-border px-3 py-4 text-center text-xs text-panel-muted"
    >
      <img src="/assets/icons/upload_file.svg" alt="" class="mr-1 inline-block h-4 w-4 align-middle" />
      <span>{{ t('editor.dropFilesAndBrowse') }}</span>
      <input
        type="file"
        accept="image/*"
        multiple
        class="absolute inset-0 cursor-pointer opacity-0"
        :disabled="uploading"
        @change="onUpload"
      />
    </div>

    <label class="mb-2 block text-xs font-semibold text-panel-muted">{{ t('editor.uploadedFiles') }}</label>
    <div class="grid grid-cols-3 gap-2">
      <div
        v-for="item in photos"
        :key="item._id"
        class="group relative overflow-hidden rounded border border-panel-border"
      >
        <button
          type="button"
          class="block w-full"
          @click="replace((item.media?.url as string) ?? '')"
        >
          <img :src="item.media?.url as string" class="h-20 w-full object-cover" alt="" />
        </button>
        <button
          type="button"
          class="absolute top-1 right-1 hidden rounded bg-black/50 p-0.5 group-hover:block"
          :title="t('editor.delete')"
          @click.stop="removePhoto(item._id!)"
        >
          <img src="/assets/icons/delete.svg" alt="" class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useEditorStore } from '@/shared/stores/editor'
import { useI18n } from 'vue-i18n'
import { photoService, type MediaListItem } from '@/core/api/services'
import { useUiStore } from '@/shared/stores/ui'
import { userPhotoThumbnailUrl } from '@/features/upload/utils/userPhotoMedia'
import type { FabricImage } from '@/core/fabric/fabricAdapter'

const { t } = useI18n()
const editor = useEditorStore()
const ui = useUiStore()
const photos = ref<MediaListItem[]>([])
const uploading = ref(false)

onMounted(async () => {
  await loadPhotos()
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
}

async function replace(url: string): Promise<void> {
  const canvas = editor.canvas
  const obj = canvas?.getActiveObject() as FabricImage | undefined
  if (!canvas || !obj || obj.type !== 'image' || !url) return

  await obj.setSrc(url, { crossOrigin: 'anonymous' })

  if (obj.clipPath) {
    const imgW = obj.width ?? 1
    const imgH = obj.height ?? 1
    let scale = Math.min((obj.height ?? imgH) / imgH, (obj.width ?? imgW) / imgW)
    obj.set({
      width: (obj.width ?? imgW) * scale,
      height: (obj.height ?? imgH) * scale,
    })
    const clipPath = obj.clipPath
    scale = Math.min((obj.height ?? 1) / (clipPath.height ?? 1), (obj.width ?? 1) / (clipPath.width ?? 1))
    clipPath.set({ scaleX: scale, scaleY: scale })
    obj.set('clipPath', clipPath)
  }

  canvas.fire('object:modified', { target: obj })
  canvas.requestRenderAll()
}

async function onUpload(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const files = input.files
  input.value = ''
  if (!files?.length) return

  uploading.value = true
  try {
    for (const file of files) {
      await photoService.uploadUserPhoto(file)
    }
    await loadPhotos()
  } finally {
    uploading.value = false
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

  await loadPhotos()
  ui.toast(t('editor.imageDeleted'), { variant: 'success' })
}
</script>
