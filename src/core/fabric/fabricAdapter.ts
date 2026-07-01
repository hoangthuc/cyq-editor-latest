/**
 * Adapter Fabric.js 7.x — điểm import Fabric DUY NHẤT của toàn app.
 *
 * Mục tiêu (theo promtText.md):
 * - Không dùng global `fabric` như source cũ (src/main.js `window.fabric`); thay bằng
 *   named import của Fabric 7 và re-export có kiểu.
 * - Tập trung mọi "monkey patch"/mở rộng prototype tại một chỗ (installFabricDefaults),
 *   tương đương đoạn `onBeforeMount` trong src/components/Editor.vue cũ.
 * - Giữ nguyên custom props khi serialize (override toObject) + map type -> element panel.
 */
import {
  Canvas,
  StaticCanvas,
  FabricObject,
  ActiveSelection,
  Group,
  Rect,
  Circle,
  Triangle,
  Line,
  Path,
  IText,
  Textbox,
  FabricText,
  FabricImage,
  Point,
  Shadow,
  Gradient,
  Pattern,
  Control,
  classRegistry,
  loadSVGFromString,
  loadSVGFromURL,
  util,
} from 'fabric'
import { CUSTOM_FABRIC_PROPS } from './fabricTypes'

export {
  Canvas,
  StaticCanvas,
  FabricObject,
  ActiveSelection,
  Group,
  Rect,
  Circle,
  Triangle,
  Line,
  Path,
  IText,
  Textbox,
  FabricText,
  FabricImage,
  Point,
  Shadow,
  Gradient,
  Pattern,
  Control,
  classRegistry,
  loadSVGFromString,
  loadSVGFromURL,
  util,
}

/**
 * Map type Fabric -> tên element panel (component-head cũ).
 * Lấy nguyên từ `elements` trong src/functions/globalData.js.
 */
export const ELEMENT_TYPE_MAP: Record<string, string> = {
  image: 'ElementPhoto',
  textbox: 'ElementText',
  text3d: 'ElementText',
  'i-text': 'ElementText',
  text: 'ElementText',
  path: 'ElementPath',
  polygon: 'ElementPath',
  rect: 'ElementPath',
  circle: 'ElementPath',
  group: 'ElementGroup',
  selected: 'ElementMulti',
}

/** Trả về tên element panel cho 1 (hoặc nhiều) object đang chọn. */
export function elementPanelFor(type: string | null | undefined): string {
  if (!type || type === 'Default') return 'Default'
  return ELEMENT_TYPE_MAP[type] ?? 'Default'
}

let defaultsInstalled = false

/**
 * Cài đặt các mặc định/override toàn cục cho Fabric — chạy 1 lần khi bootstrap.
 * Tương đương `fabric.Object.prototype.set(...)` + override `toObject` trong Editor.vue cũ.
 *
 * Khác biệt có chủ đích so với bản cũ:
 * - Dùng `FabricObject.ownDefaults` (API khuyến nghị của Fabric 6/7) cho các prop tĩnh
 *   thay vì ghi trực tiếp lên prototype.
 * - Bỏ `rotatingPointOffset` (đã loại khỏi Fabric 6+) và `selectionLineWidth`
 *   (vốn là prop cấp canvas, không phải object) — sẽ set ở cấp canvas khi cần.
 */
export function installFabricDefaults(): void {
  if (defaultsInstalled) return
  defaultsInstalled = true

  Object.assign(FabricObject.ownDefaults, {
    objectCaching: true,
    borderColor: '#ff3207',
    cornerColor: '#ffffff',
    cornerSize: 17,
    padding: 0,
    transparentCorners: false,
    borderDashArray: [2, 2],
    cornerStyle: 'circle',
    cornerStrokeColor: '#ccc',
    lockUniScaling: true,
    lockScalingFlip: false,
    targetFindTolerance: 5,
  })

  // Override toObject để luôn giữ custom props + giữ độ chính xác scaleX/scaleY.
  // Giữ logic gốc nhưng an toàn hơn với `propertiesToInclude` mặc định là [].
  const originalToObject = FabricObject.prototype.toObject
  FabricObject.prototype.toObject = function (
    this: FabricObject,
    propertiesToInclude: string[] = [],
  ): Record<string, unknown> {
    const obj = originalToObject.call(this, [
      ...CUSTOM_FABRIC_PROPS,
      ...propertiesToInclude,
    ]) as Record<string, unknown>
    if (typeof this.scaleX === 'number') {
      obj.scaleX = parseFloat(this.scaleX.toFixed(4))
    }
    if (typeof this.scaleY === 'number') {
      obj.scaleY = parseFloat(this.scaleY.toFixed(4))
    }
    return obj
  }
}

/**
 * Ẩn 4 control giữa cạnh (mt/mb/ml/mr) cho object — tương đương
 * `setControlsVisibility` trong Editor.vue cũ. Gọi khi object được thêm vào canvas.
 */
export function applyObjectControlDefaults(obj: FabricObject): void {
  obj.setControlsVisibility({ mt: false, mb: false, ml: false, mr: false })
}
