<template>
  <!--
    Bố cục: MenuLeft (110px, logo + actions + nav + language) + componentDisplay/elementDisplay/toolDisplay
    + Editor (#Kcontent) + Layer + Pages (editProduct)
  -->
  <MobileTopBar />
  <MobileBottomNav />

  <LeftSidebar />

  <ComponentSidebar v-if="panels.componentDisplay" />
  <ElementToolbar />

  <CanvasWorkspace />

  <ToolPanel v-if="panels.toolDisplay" />

  <LayerPanel />
  <PagesPanel v-if="session.type === 'editProduct'" />

  <PreviewModal />
  <AppLoadingOverlay />
  <AppDialog />
  <AppToast />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import MobileTopBar from '@/shared/components/MobileTopBar.vue'
import MobileBottomNav from '@/shared/components/MobileBottomNav.vue'
import LeftSidebar from '@/shared/components/LeftSidebar.vue'
import ComponentSidebar from '@/shared/components/ComponentSidebar.vue'
import ElementToolbar from '@/features/elements/components/ElementToolbar.vue'
import CanvasWorkspace from '@/shared/components/CanvasWorkspace.vue'
import ToolPanel from '@/shared/components/ToolPanel.vue'
import LayerPanel from '@/shared/components/LayerPanel.vue'
import PagesPanel from '@/shared/components/PagesPanel.vue'
import PreviewModal from '@/shared/components/PreviewModal.vue'
import AppLoadingOverlay from '@/shared/components/AppLoadingOverlay.vue'
import AppDialog from '@/shared/components/AppDialog.vue'
import AppToast from '@/shared/components/AppToast.vue'
import { usePanelsStore } from '@/shared/stores/panels'
import { useSessionStore } from '@/shared/stores/session'
import { useUiStore } from '@/shared/stores/ui'
import { useAppBootstrap } from '@/shared/composables/useAppBootstrap'
import { useProductLoader } from '@/shared/composables/useProductLoader'

import { useTemplateLoader } from '@/shared/composables/useTemplateLoader'

const panels = usePanelsStore()
const session = useSessionStore()
const ui = useUiStore()
const bootstrap = useAppBootstrap()
const productLoader = useProductLoader()
const templateLoader = useTemplateLoader()

// Xác định chế độ editor từ query (giống checkOb() trong Editor.vue cũ: tid/pid).
onMounted(async () => {
  const params = new URLSearchParams(window.location.search)
  const pid = params.get('pid')
  const tid = params.get('tid')

  if (pid) {
    session.setType('editProduct')
  } else if (tid) {
    session.setType('editTemplate')
  } else if (params.get('type') === 'editProduct') {
    session.setType('editProduct')
  }

  if (pid && tid) {
    session.setDesign(true)
  }

  ui.showLoading('editor.loading')
  try {
    // Khởi tạo session: language/token/identification/fonts (fail mềm nếu offline).
    await bootstrap.run()

    if (pid) {
      try {
        await productLoader.load(pid, {
          tid,
          attr: params.get('attr'),
        })
      } catch (err) {
        console.warn('[App] load product thất bại (offline?):', err)
      }
    } else if (tid && session.type === 'editTemplate') {
      try {
        await templateLoader.load(tid)
      } catch (err) {
        console.warn('[App] load template thất bại (offline?):', err)
      }
    }
  } finally {
    ui.hideLoading()
  }
})
</script>
