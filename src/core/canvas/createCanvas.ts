/**
 * Khởi tạo Fabric Canvas — tương đương hàm `setup()` trong src/components/Editor.vue cũ.
 * Tách riêng phần tạo canvas khỏi UI để dễ test & tái sử dụng.
 */
import { Canvas, installFabricDefaults } from '@/core/fabric/fabricAdapter'
import { installTextEffects } from '@/core/fabric/extensions/textEffects'
import {
  installTextPathDimensions,
} from '@/core/fabric/extensions/textPathDimensions'

export interface CreateCanvasOptions {
  width: number
  height: number
  backgroundColor?: string
}

/**
 * Tạo Fabric Canvas trên 1 phần tử <canvas> cho sẵn.
 * Giữ `preserveObjectStacking: true` như source cũ để thứ tự layer ổn định.
 */
export function createEditorCanvas(
  el: HTMLCanvasElement,
  options: CreateCanvasOptions,
): Canvas {
  installFabricDefaults()
  installTextEffects()
  installTextPathDimensions()

  const canvas = new Canvas(el, {
    preserveObjectStacking: true,
    backgroundColor: options.backgroundColor ?? '#ffffff',
    selection: true,
    // Cải thiện độ nét khi zoom trên màn hình HiDPI.
    enableRetinaScaling: true,
  })

  canvas.setDimensions({ width: options.width, height: options.height })

  return canvas
}
