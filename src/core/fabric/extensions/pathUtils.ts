/**
 * Tiện ích path — port từ `functions/pathutils.js` cũ.
 * - `splitToSubpaths`: tách 1 mảng lệnh path của Fabric thành các subpath (mỗi 'M' mở subpath mới).
 * - Phần geometry (reflection / straight-line / hit-test / bbox / split) phục vụ editor kéo node
 *   của Transformation (xem `features/text/textPath/pathHandles.ts`).
 *
 * `paper` được nạp LAZY (chỉ cần khi thêm node bằng double-click) để không phình bundle chính.
 */
// paper khai báo `export = paperFull: PaperScope`, nên kiểu module chính là PaperScope.
type PaperLib = typeof import('paper')

let paperLib: PaperLib | null = null
let paperLoading: Promise<PaperLib> | null = null

/** Nạp lazy paper.js (cache lại). Gọi trước khi dùng `splitPath`. */
export async function ensurePaperLoaded(): Promise<PaperLib> {
  if (paperLib) return paperLib
  if (!paperLoading) {
    paperLoading = import('paper').then((mod) => {
      const lib = (mod as unknown as { default?: PaperLib }).default ?? (mod as unknown as PaperLib)
      paperLib = lib
      return lib
    })
  }
  return paperLoading
}

export type PathCommand = (string | number)[]

export interface SimplePoint {
  x: number
  y: number
}

export interface PathBBox {
  x: number
  y: number
  width: number
  height: number
}

export function splitToSubpaths(fabricPathArray: PathCommand[]): PathCommand[][] {
  const subpaths: PathCommand[][] = []
  let current: PathCommand[] = []
  for (const cmd of fabricPathArray) {
    const isMoveTo = cmd[0] === 'M' || cmd[0] === 'm'
    if (isMoveTo && current.length > 0) {
      subpaths.push(current)
      current = []
    }
    current.push(cmd)
  }
  if (current.length > 0) subpaths.push(current)
  return subpaths
}

/** BBox của một path string, đo bằng SVG <path> tạm trong DOM. */
export function getSvgPathBBox(pathString: string): PathBBox {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', pathString)
  svg.appendChild(path)
  document.body.appendChild(svg)
  const bbox = path.getBBox()
  svg.remove()
  return { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height }
}

export function pointDistance(pt1: SimplePoint, pt2: SimplePoint): number {
  return Math.sqrt((pt2.x - pt1.x) * (pt2.x - pt1.x) + (pt2.y - pt1.y) * (pt2.y - pt1.y))
}

/** Điểm đối xứng của `pt1` qua tâm `pt0`. */
export function getReflectionPoint(pt0: SimplePoint, pt1: SimplePoint): SimplePoint {
  return { x: 2 * pt0.x - pt1.x, y: 2 * pt0.y - pt1.y }
}

export function isReflectionPoint(pt0: SimplePoint, pt1: SimplePoint, pt2: SimplePoint): boolean {
  const pt22 = getReflectionPoint(pt0, pt1)
  return pointDistance(pt2, pt22) < 10e-3
}

export function isStraightLine(pt0: SimplePoint, pt1: SimplePoint, pt2: SimplePoint): boolean {
  const slope1 = (pt1.y - pt0.y) / (pt1.x - pt0.x)
  const slope2 = (pt2.y - pt1.y) / (pt2.x - pt1.x)
  return Math.abs(slope1 - slope2) < 10e-3 || (Number.isNaN(slope1) && Number.isNaN(slope2))
}

export function adjustStraightLinePoint(pt0: SimplePoint, pt1: SimplePoint, pt2: SimplePoint): SimplePoint {
  const d1 = pointDistance(pt0, pt1)
  const d2 = pointDistance(pt0, pt2)
  if (d1 < 10e-3 || d2 < 10e-3) return pt2
  const ratio = -d2 / d1
  return {
    x: pt0.x + ratio * (pt1.x - pt0.x),
    y: pt0.y + ratio * (pt1.y - pt0.y),
  }
}

/** Trả index của segment trên đường path mà điểm (x,y) "chạm" trong dải strokeWidth, hoặc -1. */
export function getHitSVGCurveIndex(pathSegs: PathCommand[], x: number, y: number, strokeWidth: number): number {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return -1
  ctx.lineWidth = strokeWidth
  const svgPathStr = pathSegs.map((cmd) => cmd.join(' ')).join(' ')
  const path = new Path2D(svgPathStr)
  if (!ctx.isPointInStroke(path, x, y)) return -1
  for (let i = 0, n = pathSegs.length; i < n - 1; ++i) {
    const startSeg = pathSegs[i]
    if (startSeg.length < 3) continue
    const newStartSeg: PathCommand = ['M', ...startSeg.slice(-2)]
    const subPathSegs = [newStartSeg, pathSegs[i + 1]]
    const subSvgPathStr = subPathSegs.map((cmd) => cmd.join(' ')).join(' ')
    const subPath = new Path2D(subSvgPathStr)
    if (ctx.isPointInStroke(subPath, x, y)) return i
  }
  return -1
}

/**
 * Tách (thêm 1 node) tại điểm gần nhất trên path — dùng paper.js. Trả path string mới.
 * Yêu cầu đã gọi `ensurePaperLoaded()` trước đó; nếu chưa nạp được paper thì trả nguyên path.
 */
export function splitPath(pathStr: string, pt: SimplePoint): string {
  const paper = paperLib
  if (!paper) return pathStr
  const paperScope = new paper.PaperScope()
  paperScope.setup(new paperScope.Size(1, 1))
  paperScope.project.clear()
  const paperPath = new paperScope.CompoundPath(pathStr)
  const testPoint = new paperScope.Point(pt.x, pt.y)
  const nearestLocation = paperPath.getNearestLocation(testPoint)
  if (nearestLocation && nearestLocation.curve) {
    nearestLocation.curve.divideAt(nearestLocation)
  }
  const resultStr = paperPath.pathData
  paperScope.project.clear()
  return resultStr
}
