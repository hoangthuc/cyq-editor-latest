/**
 * Mockup product — port loadBackgroundProduct / syncProductLayersFromGroup /
 * restackProductMockupLayers từ function.js cũ.
 */
import {
  ActiveSelection,
  FabricImage,
  Group,
  Point,
  Rect,
  util,
  type Canvas,
  type FabricObject,
} from '@/core/fabric/fabricAdapter'
import type { ProductDetail, ProductListOption, ProductListPosition } from '@/shared/types/product'
import type { TemplatePageRef } from './canvasTemplateOps'

type WithMeta = FabricObject & {
  objectType?: string | null
  pageId?: string | null
  visible?: boolean
  globalCompositeOperation?: string
  width?: number
  height?: number
}

type GroupWithRestore = Group & { _restoreObjectsState?: () => void }

function findProductLayers(canvas: Canvas) {
  const objs = canvas.getObjects() as WithMeta[]
  return {
    backendProduct: objs.find((i) => i.type === 'image' && i.objectType === 'product' && i.visible !== false),
    groupProduct: objs.find((i) => i.type === 'group' && i.objectType === 'product' && i.visible !== false),
    overlayProduct: objs.find((i) => i.type === 'rect' && i.objectType === 'product' && i.visible !== false),
    areaProduct: objs.find((i) => i.objectType === 'product-area' && i.type === 'rect' && i.visible !== false),
  }
}

/** Xếp lại stack: backend → design (page hiện tại) → overlay → group → product-area. */
export function restackProductMockupLayers(canvas: Canvas): void {
  const { backendProduct, groupProduct, overlayProduct, areaProduct } = findProductLayers(canvas)
  if (!backendProduct || !overlayProduct || !groupProduct) return

  const pageId = (backendProduct as WithMeta).pageId
  const all = canvas.getObjects()
  const pinned = new Set<FabricObject>([backendProduct, overlayProduct, groupProduct])
  if (areaProduct) pinned.add(areaProduct)

  const others = all.filter((o) => {
    if (pinned.has(o)) return false
    const meta = o as WithMeta
    if (meta.objectType === 'product' || meta.objectType === 'product-area') return false
    if (meta.visible === false) return true
    if (pageId != null && meta.pageId != null && meta.pageId !== pageId) return false
    return true
  })

  const newStack: FabricObject[] = [backendProduct, ...others, overlayProduct, groupProduct]
  if (areaProduct) newStack.push(areaProduct)

  newStack.forEach((obj, index) => {
    canvas.moveObjectTo(obj, index)
  })
  canvas.requestRenderAll()
}

/** Port setBackgroundProduct (text.effect.js cũ) — gọi sau object:added / switch page. */
export function ensureProductMockupStack(canvas: Canvas): void {
  restackProductMockupLayers(canvas)
}

/** Gỡ layer mockup + product-area của một page trước khi tạo lại. */
export function removeProductLayersForPage(canvas: Canvas, pageId: string): void {
  for (const obj of canvas.getObjects() as WithMeta[]) {
    if (
      obj.pageId === pageId &&
      (obj.objectType === 'product' || obj.objectType === 'product-area')
    ) {
      canvas.remove(obj)
    }
  }
}

function resolveListOption(position: ProductListPosition | undefined): ProductListOption | null {
  if (!position?.listOption?.length) return null
  return position.listOption.find((o) => o.default) ?? position.listOption[0]
}

function backgroundUrlFromOption(option: ReturnType<typeof resolveListOption>): string | null {
  const full = option?.backgroundImage?.data?.full
  if (full) return full
  return option?.backgroundImage?.url ?? null
}

/** Page đã có layer mockup product (image + group) — tương đương check trong setPage cũ. */
export function hasProductLayersForPage(canvas: Canvas, pageId: string): boolean {
  const objs = canvas.getObjects() as WithMeta[]
  const backend = objs.some(
    (i) => i.pageId === pageId && i.type === 'image' && i.objectType === 'product',
  )
  const group = objs.some(
    (i) => i.pageId === pageId && i.type === 'group' && i.objectType === 'product',
  )
  return backend && group
}

/** Có đủ layer mockup đã lưu trên trang đang hiển thị. */
export function hasSavedProductMockupLayers(canvas: Canvas): boolean {
  const { backendProduct, groupProduct } = findProductLayers(canvas)
  return Boolean(backendProduct && groupProduct)
}

/**
 * Đồng bộ layer mockup sau loadFromJSON khi template đã lưu group/image/rect product.
 */
export function syncProductLayersFromGroup(
  canvas: Canvas,
  product: ProductDetail,
  pages: TemplatePageRef[] = [],
): void {
  const { backendProduct, groupProduct, overlayProduct } = findProductLayers(canvas)
  if (!groupProduct || !backendProduct || !overlayProduct) return
  if (groupProduct.type !== 'group') return

  const group = groupProduct as Group
  const listOrdered = group.getObjects() as WithMeta[]
  const innerImg = listOrdered.find((o) => o.type === 'image')
  const innerMask =
    listOrdered.find((o) => o.type === 'rect' && o.globalCompositeOperation === 'destination-out') ??
    listOrdered.find((o) => o.type === 'rect')
  if (!innerImg || !innerMask) return

  const idx = canvas.getObjects().indexOf(groupProduct)
  if (idx < 0) return

  groupProduct.setCoords()
  backendProduct.setCoords()
  overlayProduct.setCoords()

  const pageId = pages.find((p) => p.display)?._id
  const option = product.listPosition?.find((l) => l._id === pageId)

  ;(group as GroupWithRestore)._restoreObjectsState?.()

  const dB = util.qrDecompose(backendProduct.calcTransformMatrix())
  const brB = backendProduct.getBoundingRect()
  innerImg.set({
    originX: 'center',
    originY: 'center',
    angle: dB.angle,
    skewX: dB.skewX,
    flipX: backendProduct.flipX,
    flipY: backendProduct.flipY,
  })
  innerImg.setPositionByOrigin(new Point(dB.translateX, dB.translateY), 'center', 'center')
  innerImg.set({
    scaleX: brB.width / (innerImg.width || 1),
    scaleY: brB.height / (innerImg.height || 1),
  })
  innerImg.setCoords()

  backendProduct.setCoords()
  const tl = backendProduct.getPointByOrigin('left', 'top')

  let maskLeft: number
  let maskTop: number
  let maskScaleX: number
  let maskScaleY: number
  let maskAngle = backendProduct.angle || 0
  let maskSkewX = backendProduct.skewX || 0

  if (
    option &&
    option.width != null &&
    option.height != null &&
    option.left != null &&
    option.top != null
  ) {
    maskLeft = tl.x + option.left
    maskTop = tl.y + option.top
    maskScaleX = option.width / (innerMask.width || 1)
    maskScaleY = option.height / (innerMask.height || 1)
    overlayProduct.set({
      originX: 'left',
      originY: 'top',
      left: maskLeft,
      top: maskTop,
      angle: maskAngle,
      skewX: maskSkewX,
      scaleX: option.width / (overlayProduct.width || 1),
      scaleY: option.height / (overlayProduct.height || 1),
    })
  } else {
    const dO = util.qrDecompose(overlayProduct.calcTransformMatrix())
    const brO = overlayProduct.getBoundingRect()
    maskLeft = brO.left
    maskTop = brO.top
    maskScaleX = brO.width / (innerMask.width || 1)
    maskScaleY = brO.height / (innerMask.height || 1)
    maskAngle = dO.angle
    maskSkewX = dO.skewX
  }

  innerMask.set({
    originX: 'left',
    originY: 'top',
    angle: maskAngle,
    skewX: maskSkewX,
    left: maskLeft,
    top: maskTop,
    scaleX: maskScaleX,
    scaleY: maskScaleY,
  })
  innerMask.setCoords()
  overlayProduct.setCoords()

  const newGroup = new Group(listOrdered)
  newGroup.set({
    selectable: groupProduct.selectable,
    evented: groupProduct.evented,
    visible: groupProduct.visible,
    objectType: groupProduct.objectType,
    pageId: groupProduct.pageId,
  })

  canvas.remove(groupProduct)
  canvas.insertAt(idx, newGroup)
  restackProductMockupLayers(canvas)
}

/**
 * Đồng bộ mockup cho page active: sync mask nếu đã có layer, hoặc load mới.
 */
export async function ensureProductMockupForPage(
  canvas: Canvas,
  product: ProductDetail,
  pageId: string,
  pages: TemplatePageRef[] = [],
): Promise<void> {
  if (hasProductLayersForPage(canvas, pageId)) {
    syncProductLayersFromGroup(canvas, product, pages)
    ensureProductMockupStack(canvas)
    return
  }
  await loadBackgroundProduct(canvas, product, pageId)
}

/**
 * Tạo mockup T-shirt/background từ product.listPosition cho một pageId cụ thể.
 */
export async function loadBackgroundProduct(
  canvas: Canvas,
  product: ProductDetail,
  pageId: string,
): Promise<void> {
  removeProductLayersForPage(canvas, pageId)

  const option = product.listPosition?.find((i) => i._id === pageId)
  const listOption = resolveListOption(option)
  const backgroundURL = backgroundUrlFromOption(listOption)
  if (!backgroundURL || !option) return

  const rectData = {
    top: option.top ?? 0,
    left: option.left ?? 0,
    width: option.width ?? 0,
    height: option.height ?? 0,
  }

  const background = await FabricImage.fromURL(backgroundURL, { crossOrigin: 'anonymous' })
  canvas.viewportCenterObject(background)
  canvas.add(background)
  background.set({
    selectable: false,
    visible: true,
    objectType: 'product',
    pageId,
  })

  const top = background.top ?? 0
  const left = background.left ?? 0

  const rect = new Rect({
    ...rectData,
    left: left + rectData.left,
    top: top + rectData.top,
    fill: '#f76',
    selectable: false,
    visible: true,
    objectType: 'product',
    pageId,
    globalCompositeOperation: 'destination-out',
  })

  const rect2 = new Rect({
    ...rectData,
    left: left + rectData.left,
    top: top + rectData.top,
    strokeWidth: 2,
    stroke: 'white',
    fill: '#000',
    selectable: false,
    evented: false,
    visible: true,
    objectType: 'product',
    pageId,
    globalCompositeOperation: 'destination-in',
  })

  const obj = await FabricImage.fromURL(backgroundURL, { crossOrigin: 'anonymous' })
  obj.set({ top, left })

  const group = new Group([obj, rect])
  group.set({
    selectable: false,
    evented: false,
    visible: true,
    objectType: 'product',
    pageId,
  })

  canvas.add(rect2)
  canvas.add(group)
  canvas.sendObjectToBack(background)
  canvas.bringObjectToFront(rect2)
  canvas.bringObjectToFront(group)
  restackProductMockupLayers(canvas)
  canvas.requestRenderAll()

  const nonProduct = canvas
    .getObjects()
    .filter(
      (i) =>
        (i as WithMeta).visible !== false &&
        (i as WithMeta).objectType !== 'product' &&
        (i as WithMeta).objectType !== 'product-area',
    )
  if (!nonProduct.length) return

  const sel = new ActiveSelection(nonProduct, { canvas })
  canvas.setActiveObject(sel)
  const rectCenter = rect2.getCenterPoint()
  const rw = rect.width || 1
  const rh = rect.height || 1
  const sw = sel.width || 1
  const sh = sel.height || 1
  const scale = Math.min(rw / sw, rh / sh)
  sel.set({
    scaleX: (sel.scaleX ?? 1) * scale,
    scaleY: (sel.scaleY ?? 1) * scale,
    top: rectCenter.y - sel.getScaledHeight() / 2,
    left: rectCenter.x - sel.getScaledWidth() / 2,
  })
  canvas.discardActiveObject()
  canvas.requestRenderAll()
}

/**
 * Đổi ảnh mockup theo listOption.default — port chooseBackground (ProductEdit.vue cũ).
 * @param pageId — nếu null, cập nhật mọi page có layer product.
 */
export async function swapProductMockupBackground(
  canvas: Canvas,
  product: ProductDetail,
  pageId?: string | null,
): Promise<void> {
  const positions = product.listPosition ?? []
  const targetPages = pageId ? positions.filter((p) => p._id === pageId) : positions
  const objs = canvas.getObjects() as WithMeta[]

  for (const position of targetPages) {
    const listOption = resolveListOption(position)
    const backgroundURL = backgroundUrlFromOption(listOption)
    if (!backgroundURL) continue

    const images = objs.filter(
      (i) =>
        i.pageId === position._id &&
        i.type === 'image' &&
        i.objectType === 'product',
    ) as Array<FabricImage & WithMeta>

    for (const img of images) {
      await img.setSrc(backgroundURL, { crossOrigin: 'anonymous' })
    }

    const groups = objs.filter(
      (i) =>
        i.pageId === position._id &&
        i.type === 'group' &&
        i.objectType === 'product',
    ) as Group[]

    for (const group of groups) {
      const inner = (group.getObjects() as WithMeta[]).find((o) => o.type === 'image')
      if (inner && 'setSrc' in inner) {
        await (inner as FabricImage).setSrc(backgroundURL, { crossOrigin: 'anonymous' })
        inner.setCoords()
      }
    }
  }

  canvas.requestRenderAll()
}
