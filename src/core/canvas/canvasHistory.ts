/**
 * Undo/Redo cho canvas — thay `mementoConfig` (Editor.vue cũ) bằng một history manager
 * gọn, dùng serializer mới (canvas.toObject đã gồm custom props).
 *
 * Ghi state khi object:added/removed/modified (debounce). Khi undo/redo thì nạp lại
 * bằng loadFromJSON và tạm khoá ghi (restoring) để tránh vòng lặp.
 */
import type { Canvas } from '@/core/fabric/fabricAdapter'

export class CanvasHistory {
  private states: string[] = []
  private index = -1
  private restoring = false
  private timer: ReturnType<typeof setTimeout> | null = null

  private readonly handleChange = (): void => this.schedule()

  constructor(
    private readonly canvas: Canvas,
    private readonly onChange?: () => void,
  ) {
    canvas.on('object:added', this.handleChange)
    canvas.on('object:removed', this.handleChange)
    canvas.on('object:modified', this.handleChange)
    this.record()
  }

  private snapshot(): string {
    return JSON.stringify(this.canvas.toObject())
  }

  private schedule(): void {
    if (this.restoring) return
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => this.record(), 150)
  }

  /** Ghi ngay 1 state (bỏ qua nếu trùng state hiện tại). */
  record(): void {
    if (this.restoring) return
    const json = this.snapshot()
    if (this.states[this.index] === json) return
    this.states = this.states.slice(0, this.index + 1)
    this.states.push(json)
    this.index = this.states.length - 1
    this.onChange?.()
  }

  private async restore(): Promise<void> {
    this.restoring = true
    try {
      await this.canvas.loadFromJSON(this.states[this.index])
      this.canvas.requestRenderAll()
    } finally {
      this.restoring = false
      this.onChange?.()
    }
  }

  canUndo(): boolean {
    return this.index > 0
  }
  canRedo(): boolean {
    return this.index < this.states.length - 1
  }

  async undo(): Promise<void> {
    if (!this.canUndo()) return
    this.index--
    await this.restore()
  }

  async redo(): Promise<void> {
    if (!this.canRedo()) return
    this.index++
    await this.restore()
  }

  /** Reset history sau khi nạp template/product mới. */
  reset(): void {
    if (this.timer) clearTimeout(this.timer)
    this.states = []
    this.index = -1
    this.record()
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer)
    this.canvas.off('object:added', this.handleChange)
    this.canvas.off('object:removed', this.handleChange)
    this.canvas.off('object:modified', this.handleChange)
  }
}
