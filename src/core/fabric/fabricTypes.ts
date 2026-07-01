/**
 * Khai báo custom props của Fabric object cần preserve khi migrate.
 * Lấy từ override `toObject` trong source cũ (src/components/Editor.vue).
 * Phase 2 sẽ dùng các type này cho adapter + serializer.
 */
export type TextEffectType =
  | 'dropShadow'
  | 'lineShadow'
  | '3d'
  | '3dstroke'
  | null

export type FillStyleType = 'horizontal' | 'cutted' | 'inline' | 'fading' | null

export type ObjectType = 'product' | 'product-area' | string | null

export interface CustomFabricProps {
  id?: string
  name?: string
  objectType?: ObjectType
  pageId?: string | null
  fromId?: string | null
  textEffect?: TextEffectType
  textDepth?: number
  textAngle?: number
  fillShadow?: string
  fillStyle?: FillStyleType
  fillBackgroundLine?: string
  fillBackgroundColor?: string
  lineWeight?: number
  lineDistance?: number
  transformation?: unknown
  distortEffect?: unknown
  typePath?: string | null
  pathSide?: string | null
  pathAlign?: string | null
  pathStartOffset?: number
  textPathPosition?: number
  textPathCurve?: number
  textPathRadius?: number
  textPathSquare?: number
}

/** Danh sách property cần serialize thêm khi gọi toObject (giữ nguyên source cũ). */
export const CUSTOM_FABRIC_PROPS: readonly string[] = [
  'id',
  'name',
  'hoverCursor',
  'selectable',
  'evented',
  'loop',
  'visible',
  'objectType',
  'textEffect',
  'fillBackgroundLine',
  'fillBackgroundColor',
  'textDepth',
  'pageId',
  'fromId',
  'fillShadow',
  'strokeWidth',
  'lineWeight',
  'lineDistance',
  'fillStyle',
  'textAngle',
  'fill',
  'transformation',
  'distortEffect',
  'path',
  'typePath',
  'pathSide',
  'pathAlign',
  'pathStartOffset',
  'textPathPosition',
  'textPathCurve',
  'textPathRadius',
  'textPathSquare',
] as const
