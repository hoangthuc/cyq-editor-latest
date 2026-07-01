import type { App } from 'vue'
import { getEnvironmentConfig } from '@/core/api/environment'

/**
 * Nơi đăng ký các provider/plugin toàn cục (environment, head, ...).
 * Phase 1: chỉ provide environment config. Các plugin khác (sweetalert,
 * click-outside, ...) sẽ được thêm ở phase sau khi cần.
 */
export function installProviders(app: App): void {
  app.provide('environment', getEnvironmentConfig())
}
