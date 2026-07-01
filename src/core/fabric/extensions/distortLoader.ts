/**
 * Nạp lazy phần distort (fontkit + warpjs) — chỉ tải khi thực sự dùng distort,
 * giúp main bundle không phình ~390KB. Cài patch prototype 1 lần.
 */
import { installDistortFillerPatches } from './distortFiller'

let installed = false
let promise: Promise<void> | null = null

export function isDistortInstalled(): boolean {
  return installed
}

export function ensureDistortInstalled(): Promise<void> {
  if (installed) return Promise.resolve()
  if (promise) return promise
  promise = (async () => {
    const [{ installDistort }, { FabricText }] = await Promise.all([
      import('./distortRender'),
      import('@/core/fabric/fabricAdapter'),
    ])
    installDistort(FabricText.prototype)
    installDistortFillerPatches(FabricText.prototype)
    installed = true
  })()
  return promise
}
