import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { installProviders } from './providers'
import { useThemeStore } from '@/shared/stores/theme'
import { i18n, setupI18n } from '@/shared/i18n'
import '@/assets/styles/main.css'

async function bootstrap(): Promise<void> {
  await setupI18n()

  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)
  app.use(i18n)
  useThemeStore(pinia).initFromStorage()
  installProviders(app)

  app.mount('#app')
}

bootstrap()
