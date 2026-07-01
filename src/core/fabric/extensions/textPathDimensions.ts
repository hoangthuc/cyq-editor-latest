/**
 * Override initDimensions cho text-on-path — port từ textEffectExtension.js cũ.
 * Cài lúc bootstrap (không lazy) vì áp dụng cho MỌI transformation, kể cả path thường.
 *
 * Fabric 7 native chỉ set width/height = path.width/height (không padding).
 * Bản cũ thêm +2*fontSize cho path thường; distort thì padding = 0.
 */
import { FabricText } from '@/core/fabric/fabricAdapter'

let installed = false

interface PathDimensionText {
  __skipDimension?: boolean
  path?: { width: number; height: number } | null
  distortEffect?: unknown
  fontSize?: number
  width: number
  height: number
  cursorWidth?: number
  MIN_TEXT_WIDTH?: number
  textAlign: string
  _splitText(): void
  _clearCache(): void
  calcTextWidth(): number
  calcTextHeight(): number
  enlargeSpaces(): void
  dirty: boolean
}

export function isTextPathDimensionsInstalled(): boolean {
  return installed
}

export function installTextPathDimensions(): void {
  if (installed) return
  installed = true

  const originalInitDimensions = FabricText.prototype.initDimensions
  FabricText.prototype.initDimensions = function (this: PathDimensionText): void {
    if (this.__skipDimension) return
    this._splitText()
    this._clearCache()
    if (this.path) {
      const fs = this.fontSize ?? 0
      const padding = this.distortEffect ? 0 : 2 * fs
      this.width = this.path.width + padding
      this.height = this.path.height + padding
    } else {
      originalInitDimensions.call(this)
      return
    }
    if (this.textAlign.indexOf('justify') !== -1) this.enlargeSpaces()
    this.dirty = true
  }
}
