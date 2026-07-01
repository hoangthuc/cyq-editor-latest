/**
 * Editor kéo-thả control point cho text-on-path (Transformation) — port `setupPathHandles` /
 * `createPathHandle` từ `ToolTextTransformation.vue` (Fabric 5) sang Fabric 7.
 *
 * Mỗi điểm trên `obj.path.path` được biểu diễn bằng 2 lớp custom control:
 * - layer 0: vẽ đường nối (segment) + tay cầm bezier giữa các điểm.
 * - layer 1: vẽ node (ô vuông) và control point (hình tròn), cho phép kéo để chỉnh path.
 *
 * Trạng thái node/segment đang chọn được expose qua `pathEditState` (reactive) để panel
 * `ToolTextTransformation.vue` hiển thị nhóm Node Type / Segment Type.
 *
 * Khác biệt so với bản Fabric 5:
 * - Dùng named import từ adapter thay cho global `fabric`.
 * - Pointer lấy từ `event.scenePoint` (đã ở toạ độ scene) nên bỏ bước invert viewportTransform.
 * - Lấy lại bộ control mặc định bằng cách lưu `obj.controls` hiện có thay vì clone từ prototype.
 */
import { reactive } from 'vue'
import { Control, Path, Point, util } from '@/core/fabric/fabricAdapter'
import type { FabricObject } from '@/core/fabric/fabricAdapter'
import {
  adjustStraightLinePoint,
  ensurePaperLoaded,
  getHitSVGCurveIndex,
  getReflectionPoint,
  getSvgPathBBox,
  isReflectionPoint,
  isStraightLine,
  splitPath,
  type PathBBox,
  type PathCommand,
} from '@/core/fabric/extensions/pathUtils'

type Mat = [number, number, number, number, number, number]
const customHandlePrefix = 'textPathHandle'
const handleColor = '#0c98ff'

/** Trạng thái node/segment đang chọn — panel Transformation đọc để render nhóm radio. */
export const pathEditState = reactive<{
  curveNodeType: string | null
  curveSegmentType: string | null
}>({
  curveNodeType: null,
  curveSegmentType: null,
})

interface HandlePath {
  path: PathCommand[]
  pathOffset: { x: number; y: number }
  width: number
  height: number
  stroke?: unknown
  strokeWidth?: number
  fill?: unknown
  set(values: Record<string, unknown>): void
}

interface HandleText {
  path: HandlePath | null
  controls: Record<string, Control>
  canvas: { viewportTransform: number[]; requestRenderAll(): void } | null
  oCoords: Record<string, { x: number; y: number }>
  borderColor: string
  cornerColor: string
  left: number
  top: number
  fontSize?: number
  editable?: boolean
  isEditing?: boolean
  distortEffect?: unknown
  editPath?: boolean
  nodePointClicked?: boolean
  textEffect?: string
  fillStyle?: unknown
  changePathTempBox?: { left: number; top: number; width: number; height: number } | null
  shouldCache?: () => boolean
  savedShouldCache?: () => boolean
  _savedControls?: Record<string, Control>
  handleMouseUp?: (event: PointerEventInfo) => unknown
  handleDoubleClick?: (event: PointerEventInfo) => unknown
  handleDeselected?: () => void
  handleKeyEvent?: (event: KeyboardEvent) => boolean
  calcTransformMatrix(): Mat
  setPathInfo(): void
  setCoords?(): void
  fire(name: string): void
  set(key: string, value: unknown): void
  set(values: Record<string, unknown>): void
  on(name: string, handler: (...args: unknown[]) => void): void
  off(name: string, handler: (...args: unknown[]) => void): void
}

interface PointerEventInfo {
  scenePoint?: { x: number; y: number }
  pointer?: { x: number; y: number }
}

type TransformData = { target: HandleText; corner: string }

interface PathHandle extends Control {
  textObj: HandleText
  textPath: HandlePath
  segmentType: string
  nextSegmentType: string
  segmentIndex: number
  nodePoint: boolean
  valueIndex: number
  layer: number
  selected?: boolean
  curveSelected?: boolean
  savedX?: number
  savedY?: number
  savedOldBox?: PathBBox
  getCurveNodeType(): string | null
  setCurveNodeType(nodeType: string): void
  getCurveSegmentType(): string | null
  setCurveSegmentType(type: 'L' | 'C'): void
  saveAllPathHandles(): void
  updateAllPathHandles(): void
}

function asHandleText(obj: FabricObject): HandleText {
  return obj as unknown as HandleText
}

function scenePoint(event: PointerEventInfo): Point {
  const p = event.scenePoint ?? event.pointer ?? { x: 0, y: 0 }
  return new Point(p.x, p.y)
}

/** Chuyển pointer (scene) về toạ độ nội bộ của path object. */
function toPathPoint(fabricObject: HandleText, event: PointerEventInfo): Point | null {
  const currentPath = fabricObject.path
  if (!currentPath) return null
  const objTransform = fabricObject.calcTransformMatrix()
  let point = scenePoint(event)
  point = util.transformPoint(point, util.invertTransform(objTransform))
  point.x += currentPath.pathOffset.x
  point.y += currentPath.pathOffset.y
  return point
}

function buildHandlePath(currentPath: HandlePath | null, newPathStr: string): Path {
  const newPath = new Path(newPathStr)
  const pathBox = getSvgPathBBox(newPathStr)
  newPath.set({
    stroke: currentPath?.stroke ?? 'transparent',
    strokeWidth: currentPath?.strokeWidth ?? 1,
    fill: currentPath?.fill ?? 'transparent',
    selectable: false,
    evented: false,
    width: pathBox.width,
    height: pathBox.height,
  })
  return newPath
}

function setNewPath(
  fabricObject: HandleText,
  newPathStr: string,
  selectedCorner?: string,
  selectCurve?: boolean,
): void {
  const currentPath = fabricObject.path
  const newPath = buildHandlePath(currentPath, newPathStr)
  // Thoát khỏi context xử lý chuột hiện tại để tránh lỗi event.
  setTimeout(() => {
    fabricObject.set('path', newPath)
    fabricObject.fire('modified')
    fabricObject.canvas?.requestRenderAll()
    setupPathHandles(fabricObject as unknown as FabricObject)

    const newControl = selectedCorner ? (fabricObject.controls[selectedCorner] as PathHandle | undefined) : null
    if (newControl) {
      if (selectCurve) {
        newControl.curveSelected = true
        pathEditState.curveSegmentType = newControl.getCurveSegmentType()
      } else {
        newControl.selected = true
        pathEditState.curveNodeType = newControl.getCurveNodeType()
      }
    }
  }, 0)
}

function handleMouseUp(this: HandleText, event: PointerEventInfo): boolean {
  const fabricObject = this
  if (fabricObject.nodePointClicked) {
    delete fabricObject.nodePointClicked
    return false
  }
  const currentPath = fabricObject.path
  if (!currentPath) return false
  const point = toPathPoint(fabricObject, event)
  if (!point) return false
  const clickedCurveIndex = getHitSVGCurveIndex(currentPath.path, point.x, point.y, 8)
  if (clickedCurveIndex >= 0) {
    // Ngăn object vào chế độ edit text khi mouse up.
    const savedEditable = fabricObject.editable
    fabricObject.editable = false
    setTimeout(() => {
      fabricObject.editable = savedEditable
    }, 1)

    const controls = fabricObject.controls
    for (const corner of Object.keys(controls)) {
      if (corner.startsWith(customHandlePrefix)) {
        const ctrl = controls[corner] as PathHandle
        delete ctrl.selected
        delete ctrl.curveSelected
        if (ctrl.layer === 0 && ctrl.nodePoint && ctrl.segmentIndex === clickedCurveIndex) {
          ctrl.curveSelected = true
          pathEditState.curveSegmentType = ctrl.getCurveSegmentType()
          pathEditState.curveNodeType = null
        }
      }
    }
    fabricObject.canvas?.requestRenderAll()
    return true
  }
  return false
}

async function handleDoubleClick(this: HandleText, event: PointerEventInfo): Promise<boolean> {
  const fabricObject = this
  // Không hỗ trợ thêm node cho distort path.
  if (fabricObject.distortEffect) return false
  const currentPath = fabricObject.path
  if (!currentPath) return false
  const point = toPathPoint(fabricObject, event)
  if (!point) return false
  const clickedCurveIndex = getHitSVGCurveIndex(currentPath.path, point.x, point.y, 8)
  if (clickedCurveIndex >= 0) {
    await ensurePaperLoaded()
    const pathStr = currentPath.path.map((cmd) => cmd.join(' ')).join(' ')
    const newPathStr = splitPath(pathStr, point)
    setNewPath(fabricObject, newPathStr)
    return true
  }
  return false
}

function handleKeyEvent(this: HandleText, event: KeyboardEvent): boolean {
  const fabricObject = this
  if (fabricObject.distortEffect) return false
  if (fabricObject.isEditing) return false
  const key = event.key.toLowerCase()
  if (key === 'backspace' || key === 'delete') {
    const controls = fabricObject.controls
    const currentPath = fabricObject.path
    if (!currentPath) return false
    const pathSegs = currentPath.path
    for (const corner of Object.keys(controls)) {
      if (corner.startsWith(customHandlePrefix)) {
        const ctrl = controls[corner] as PathHandle
        if (ctrl.selected && ctrl.nodePoint) {
          pathSegs.splice(ctrl.segmentIndex, 1)
          const newPathStr = pathSegs.map((cmd) => cmd.join(' ')).join(' ')
          setNewPath(fabricObject, newPathStr)
          return true
        }
      }
    }
  }
  return false
}

function handleDeselected(this: HandleText): void {
  clearPathHandles(this as unknown as FabricObject)
}

function createPathHandle(obj: HandleText, path: HandlePath, layer: number, segIndex: number, valIndex: number): PathHandle {
  const segments = path.path || []
  const segment = segments[segIndex]

  const options: Record<string, unknown> = {
    textObj: obj,
    textPath: path,
    segmentType: segment[0],
    nextSegmentType: segments[segIndex + 1]?.[0] ?? '',
    segmentIndex: segIndex,
    nodePoint: valIndex === segment.length - 2,
    valueIndex: valIndex,
    layer,
    x: segment[valIndex] as number,
    y: segment[valIndex + 1] as number,
    cursorStyle: 'pointer',

    positionHandler(this: PathHandle): Point {
      let point = new Point(this.x - this.textPath.pathOffset.x, this.y - this.textPath.pathOffset.y)
      const fabricObject = this.textObj
      const viewportTransform = fabricObject.canvas?.viewportTransform as Mat | undefined
      const objTransform = fabricObject.calcTransformMatrix()
      point = util.transformPoint(point, objTransform)
      if (viewportTransform) point = util.transformPoint(point, viewportTransform)
      return point
    },

    render(
      this: PathHandle,
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      styleOverride: { borderColor?: string; cornerColor?: string } | undefined,
      fabricObject: HandleText,
    ): void {
      const oCoords = fabricObject.oCoords || {}
      const style = styleOverride || {}

      // Vẽ đường cong nối node.
      if (this.layer === 0 && this.nodePoint) {
        const subPath = new Path2D()
        subPath.moveTo(x, y)
        if (this.nextSegmentType === 'C') {
          const nextPoint1 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex + 1}_${1}`]
          const nextPoint2 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex + 1}_${3}`]
          const nextPoint0 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex + 1}_${5}`]
          if (nextPoint1 && nextPoint2 && nextPoint0) {
            subPath.bezierCurveTo(nextPoint1.x, nextPoint1.y, nextPoint2.x, nextPoint2.y, nextPoint0.x, nextPoint0.y)
          }
        } else if (this.nextSegmentType === 'L') {
          const nextPoint0 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex + 1}_${1}`]
          if (nextPoint0) subPath.lineTo(nextPoint0.x, nextPoint0.y)
        }
        ctx.strokeStyle = this.curveSelected ? style.borderColor || fabricObject.borderColor : handleColor
        ctx.lineWidth = this.curveSelected ? 2 : 1
        ctx.stroke(subPath)
      }

      // Vẽ tay cầm bezier (P2 của segment hiện tại).
      if (this.layer === 0 && this.nodePoint && this.segmentType === 'C') {
        const controlPoint2 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex}_${this.valueIndex - 2}`]
        if (controlPoint2) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(controlPoint2.x, controlPoint2.y)
          ctx.strokeStyle = handleColor
          ctx.lineWidth = 1
          ctx.stroke()
        }
      }
      // Vẽ tay cầm bezier (P1 của segment kế tiếp).
      if (this.layer === 0 && this.nodePoint && this.nextSegmentType === 'C') {
        const controlPoint1 = oCoords[`${customHandlePrefix}_${layer}_${this.segmentIndex + 1}_${1}`]
        if (controlPoint1) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(controlPoint1.x, controlPoint1.y)
          ctx.strokeStyle = handleColor
          ctx.lineWidth = 1
          ctx.stroke()
        }
      }
      // Vẽ node (ô vuông) và control point (hình tròn).
      if (this.layer === 1) {
        ctx.strokeStyle = handleColor
        ctx.fillStyle = this.selected ? handleColor : style.cornerColor || fabricObject.cornerColor
        ctx.beginPath()
        if (this.nodePoint) {
          ctx.rect(x - 4, y - 4, 8, 8)
        } else {
          ctx.arc(x, y, 4, 0, 2 * Math.PI)
        }
        ctx.fill()
        ctx.stroke()
      }
    },

    actionHandler(this: PathHandle, _eventData: unknown, transformData: TransformData, x: number, y: number): boolean {
      const fabricObject = transformData.target
      const pathSegs = (fabricObject.path?.path as PathCommand[]) || []
      const controls = fabricObject.controls
      const control = controls[transformData.corner] as PathHandle | undefined
      if (!control || control.layer !== 1) return false
      const objPath = control.textPath
      const objTransform = fabricObject.calcTransformMatrix()
      let point = new Point(x, y)
      point = util.transformPoint(point, util.invertTransform(objTransform))
      point.x += objPath.pathOffset.x
      point.y += objPath.pathOffset.y

      const pathSeg = pathSegs[control.segmentIndex]
      pathSeg[control.valueIndex] = point.x
      pathSeg[control.valueIndex + 1] = point.y

      const dx = point.x - (control.savedX ?? point.x)
      const dy = point.y - (control.savedY ?? point.y)

      // Di chuyển node P0 (kéo theo tay cầm).
      if (control.nodePoint && control.segmentType === 'C') {
        const controlPoint2 = controls[
          `${customHandlePrefix}_${control.layer}_${control.segmentIndex}_${control.valueIndex - 2}`
        ] as PathHandle | undefined
        if (controlPoint2) {
          pathSeg[control.valueIndex - 2] = (controlPoint2.savedX ?? 0) + dx
          pathSeg[control.valueIndex - 1] = (controlPoint2.savedY ?? 0) + dy
        }
      }
      if (control.nodePoint && control.nextSegmentType === 'C') {
        const nextControlPoint1 = controls[
          `${customHandlePrefix}_${control.layer}_${control.segmentIndex + 1}_${1}`
        ] as PathHandle | undefined
        const nextSegment = pathSegs[control.segmentIndex + 1]
        if (nextControlPoint1 && nextSegment) {
          nextSegment[1] = (nextControlPoint1.savedX ?? 0) + dx
          nextSegment[2] = (nextControlPoint1.savedY ?? 0) + dy
        }
      }

      // Di chuyển P2, giữ ràng buộc smooth/symmetric với segment kế.
      if (!control.nodePoint && control.segmentType === 'C' && control.valueIndex === 3) {
        const controlPoint2 = control
        const controlPoint0 = controls[`${customHandlePrefix}_${layer}_${control.segmentIndex}_${5}`] as PathHandle | undefined
        const nextControlPoint1 = controls[`${customHandlePrefix}_${layer}_${control.segmentIndex + 1}_${1}`] as PathHandle | undefined
        const nextSegment = pathSegs[control.segmentIndex + 1]
        if (controlPoint0 && nextControlPoint1 && nextSegment && nextSegment[0] === 'C') {
          const oldP0 = { x: controlPoint0.savedX ?? 0, y: controlPoint0.savedY ?? 0 }
          const oldP2 = { x: controlPoint2.savedX ?? 0, y: controlPoint2.savedY ?? 0 }
          const oldNextP1 = { x: nextControlPoint1.savedX ?? 0, y: nextControlPoint1.savedY ?? 0 }
          const newP2 = point
          if (isReflectionPoint(oldP0, oldP2, oldNextP1)) {
            const newNextP1 = getReflectionPoint(oldP0, newP2)
            nextSegment[1] = newNextP1.x
            nextSegment[2] = newNextP1.y
          } else if (isStraightLine(oldP0, oldP2, oldNextP1)) {
            const newNextP1 = adjustStraightLinePoint(oldP0, newP2, oldNextP1)
            nextSegment[1] = newNextP1.x
            nextSegment[2] = newNextP1.y
          }
        }
      }

      // Di chuyển P1, giữ ràng buộc với segment trước.
      if (!control.nodePoint && control.segmentType === 'C' && control.valueIndex === 1) {
        const controlPoint1 = control
        const prevControlPoint0 = controls[`${customHandlePrefix}_${layer}_${control.segmentIndex - 1}_${5}`] as PathHandle | undefined
        const prevControlPoint2 = controls[`${customHandlePrefix}_${layer}_${control.segmentIndex - 1}_${3}`] as PathHandle | undefined
        const prevSegment = pathSegs[control.segmentIndex - 1]
        if (prevSegment && prevSegment[0] === 'C' && prevControlPoint0 && prevControlPoint2) {
          const oldPrevP0 = { x: prevControlPoint0.savedX ?? 0, y: prevControlPoint0.savedY ?? 0 }
          const oldPrevP2 = { x: prevControlPoint2.savedX ?? 0, y: prevControlPoint2.savedY ?? 0 }
          const oldP1 = { x: controlPoint1.savedX ?? 0, y: controlPoint1.savedY ?? 0 }
          const newP1 = point
          if (isReflectionPoint(oldPrevP0, oldP1, oldPrevP2)) {
            const newPrevP2 = getReflectionPoint(oldPrevP0, newP1)
            prevSegment[3] = newPrevP2.x
            prevSegment[4] = newPrevP2.y
          } else if (isStraightLine(oldPrevP0, oldP1, oldPrevP2)) {
            const newPrevP2 = adjustStraightLinePoint(oldPrevP0, newP1, oldPrevP2)
            prevSegment[3] = newPrevP2.x
            prevSegment[4] = newPrevP2.y
          }
        }
      }

      control.updateAllPathHandles()

      objPath.set({ dirty: true })
      fabricObject.setPathInfo()
      fabricObject.set('dirty', true)
      fabricObject.canvas?.requestRenderAll()

      // Ước lượng box mới cho hiệu ứng text (3d / fill style).
      if (fabricObject.textEffect === '3d' || fabricObject.textEffect === '3dstroke' || fabricObject.fillStyle) {
        const newPathStr = objPath.path.map((cmd) => cmd.join(' ')).join(' ')
        const pathBox = getSvgPathBBox(newPathStr)
        const oldPathBox = control.savedOldBox || pathBox
        const fontSize = fabricObject.fontSize ?? 0
        fabricObject.changePathTempBox = {
          left: fabricObject.left + (pathBox.x - oldPathBox.x),
          top: fabricObject.top + (pathBox.y - oldPathBox.y),
          width: pathBox.width + 2 * fontSize,
          height: pathBox.height + 2 * fontSize,
        }
      }
      return true
    },

    mouseDownHandler(this: PathHandle, _eventData: unknown, transformData: TransformData): boolean {
      const fabricObject = transformData.target
      const controls = fabricObject.controls
      const control = controls[transformData.corner] as PathHandle | undefined
      if (!control || control.layer !== 1) return false
      const objPath = fabricObject.path
      if (!objPath) return false

      const svgPathString = objPath.path.map((cmd) => cmd.join(' ')).join(' ')
      control.savedOldBox = getSvgPathBBox(svgPathString)
      control.saveAllPathHandles()

      for (const corner of Object.keys(controls)) {
        if (corner.startsWith(customHandlePrefix)) {
          const ctrl = controls[corner] as PathHandle
          delete ctrl.selected
          delete ctrl.curveSelected
        }
      }
      control.selected = true
      fabricObject.nodePointClicked = true
      pathEditState.curveNodeType = control.getCurveNodeType()
      pathEditState.curveSegmentType = null
      fabricObject.canvas?.requestRenderAll()
      return true
    },

    mouseUpHandler(this: PathHandle, _eventData: unknown, transformData: TransformData): boolean {
      const fabricObject = transformData.target
      const controls = fabricObject.controls
      const control = controls[transformData.corner] as PathHandle | undefined
      if (!control || control.layer !== 1) return false
      const objPath = fabricObject.path
      if (!objPath) return false
      const newPathStr = objPath.path.map((cmd) => cmd.join(' ')).join(' ')
      const pathBox = getSvgPathBBox(newPathStr)

      objPath.width = pathBox.width
      objPath.height = pathBox.height

      const oldPathBox = control.savedOldBox || pathBox
      const dx = pathBox.x - oldPathBox.x
      const dy = pathBox.y - oldPathBox.y
      delete control.savedOldBox
      delete fabricObject.changePathTempBox
      fabricObject.left += dx
      fabricObject.top += dy
      fabricObject.set('dirty', true)
      fabricObject.fire('modified')

      const corner = `${customHandlePrefix}_${control.layer}_${control.segmentIndex}_${control.valueIndex}`
      setNewPath(fabricObject, newPathStr, corner)
      return true
    },

    getCurveNodeType(this: PathHandle): string | null {
      const fabricObject = this.textObj
      const pathSegs = (fabricObject.path?.path as PathCommand[]) || []
      let segIndex = this.segmentIndex
      let pathSeg = pathSegs[segIndex]
      if (pathSeg?.[0] !== 'C') return null
      if (this.valueIndex === 1) {
        segIndex = this.segmentIndex - 1
        pathSeg = pathSegs[segIndex]
        if (pathSeg?.[0] !== 'C') return null
      }
      const nextSeg = pathSegs[segIndex + 1]
      if (nextSeg && ['L', 'C'].includes(String(nextSeg[0]))) {
        const nextP1 = { x: nextSeg[1] as number, y: nextSeg[2] as number }
        const p0 = { x: pathSeg[5] as number, y: pathSeg[6] as number }
        const p2 = { x: pathSeg[3] as number, y: pathSeg[4] as number }
        if (isReflectionPoint(p0, p2, nextP1)) return 'symmetric'
        if (isStraightLine(p0, p2, nextP1)) return 'smooth'
        return 'corner'
      }
      return null
    },

    setCurveNodeType(this: PathHandle, nodeType: string): void {
      const fabricObject = this.textObj
      const pathSegs = ((fabricObject.path?.path as PathCommand[]) || []).map((arr) => arr.slice())
      let segIndex = this.segmentIndex
      let pathSeg = pathSegs[segIndex]
      if (pathSeg?.[0] !== 'C') return
      if (this.valueIndex === 1) {
        segIndex = this.segmentIndex - 1
        pathSeg = pathSegs[segIndex]
        if (pathSeg?.[0] !== 'C') return
      }
      const nextSeg = pathSegs[segIndex + 1]
      if (nextSeg && ['L', 'C'].includes(String(nextSeg[0]))) {
        const nextP1 = { x: nextSeg[1] as number, y: nextSeg[2] as number }
        const p0 = { x: pathSeg[5] as number, y: pathSeg[6] as number }
        const p2 = { x: pathSeg[3] as number, y: pathSeg[4] as number }
        let pathChanged = false
        if (nodeType === 'symmetric') {
          if (isReflectionPoint(p0, p2, nextP1)) return
          const newP2 = getReflectionPoint(p0, nextP1)
          pathSeg[3] = newP2.x
          pathSeg[4] = newP2.y
          pathChanged = true
        } else if (nodeType === 'smooth') {
          if (isReflectionPoint(p0, p2, nextP1)) {
            p2.x += 5
            p2.y += 5
          } else if (isStraightLine(p0, p2, nextP1)) {
            return
          }
          const newP2 = adjustStraightLinePoint(p0, nextP1, p2)
          pathSeg[3] = newP2.x
          pathSeg[4] = newP2.y
          pathChanged = true
        } else if (nodeType === 'corner') {
          if (!isStraightLine(p0, p2, nextP1)) return
          const newP2 = { x: pathSeg[3] as number, y: pathSeg[4] as number }
          if (isStraightLine(p0, newP2, nextP1)) {
            newP2.x += 5
            if (isStraightLine(p0, newP2, nextP1)) newP2.y += 5
            pathSeg[3] = newP2.x
            pathSeg[4] = newP2.y
            pathChanged = true
          }
        }
        if (pathChanged) {
          const newPathStr = pathSegs.map((cmd) => cmd.join(' ')).join(' ')
          const corner = `${customHandlePrefix}_${this.layer}_${this.segmentIndex}_${this.valueIndex}`
          setNewPath(fabricObject, newPathStr, corner)
        }
      }
    },

    getCurveSegmentType(this: PathHandle): string | null {
      const fabricObject = this.textObj
      const pathSegs = (fabricObject.path?.path as PathCommand[]) || []
      const pathSeg = pathSegs[this.segmentIndex + 1]
      if (!pathSeg) return null
      if (pathSeg[0] !== 'C' && pathSeg[0] !== 'L') return null
      return String(pathSeg[0])
    },

    setCurveSegmentType(this: PathHandle, type: 'L' | 'C'): void {
      if (type !== 'L' && type !== 'C') return
      const fabricObject = this.textObj
      const pathSegs = ((fabricObject.path?.path as PathCommand[]) || []).map((arr) => arr.slice())
      const pathSeg = pathSegs[this.segmentIndex + 1]
      if (!pathSeg || pathSeg.length < 3) return
      if (pathSeg[0] !== 'C' && pathSeg[0] !== 'L') return
      if (pathSeg[0] === type) return
      const point = pathSeg.slice(-2) as number[]
      if (type === 'L') {
        pathSegs[this.segmentIndex + 1] = ['L', ...point]
      } else {
        const prevPoint = pathSegs[this.segmentIndex]?.slice(-2) as number[] | undefined
        if (!prevPoint || prevPoint.length !== 2) return
        pathSegs[this.segmentIndex + 1] = [
          'C',
          prevPoint[0] + (point[0] - prevPoint[0]) / 3,
          prevPoint[1] + (point[1] - prevPoint[1]) / 3,
          prevPoint[0] + ((point[0] - prevPoint[0]) * 2) / 3,
          prevPoint[1] + ((point[1] - prevPoint[1]) * 2) / 3,
          point[0],
          point[1],
        ]
      }
      const newPathStr = pathSegs.map((cmd) => cmd.join(' ')).join(' ')
      const corner = `${customHandlePrefix}_${this.layer}_${this.segmentIndex}_${this.valueIndex}`
      setNewPath(fabricObject, newPathStr, corner, true)
    },

    saveAllPathHandles(this: PathHandle): void {
      const controls = this.textObj.controls
      for (const corner of Object.keys(controls)) {
        if (corner.startsWith(customHandlePrefix)) {
          const ctrl = controls[corner] as PathHandle
          ctrl.savedX = ctrl.x
          ctrl.savedY = ctrl.y
        }
      }
    },

    updateAllPathHandles(this: PathHandle): void {
      const fabricObject = this.textObj
      const controls = fabricObject.controls
      const pathSegs = (fabricObject.path?.path as PathCommand[]) || []
      for (const corner of Object.keys(controls)) {
        if (corner.startsWith(customHandlePrefix)) {
          const ctrl = controls[corner] as PathHandle
          ctrl.x = pathSegs[ctrl.segmentIndex][ctrl.valueIndex] as number
          ctrl.y = pathSegs[ctrl.segmentIndex][ctrl.valueIndex + 1] as number
        }
      }
    },
  }

  return new Control(options as unknown as Partial<Control>) as PathHandle
}

let keydownHost: HandleText | null = null
function onDocumentKeydown(event: KeyboardEvent): void {
  keydownHost?.handleKeyEvent?.(event)
}

/** Bật editor kéo node cho `obj` (object phải có `path`). */
export function setupPathHandles(obj: FabricObject): void {
  const t = asHandleText(obj)
  clearPathHandles(obj)
  const path = t.path
  if (!path || !t.canvas) return

  t.editPath = true
  t._savedControls = t.controls
  t.controls = { ...t.controls }
  t.savedShouldCache = t.shouldCache
  t.shouldCache = () => false

  t.handleMouseUp = handleMouseUp.bind(t)
  t.handleDoubleClick = handleDoubleClick.bind(t)
  t.handleDeselected = handleDeselected.bind(t)
  t.handleKeyEvent = handleKeyEvent.bind(t)
  t.on('mousedblclick', t.handleDoubleClick as (...args: unknown[]) => void)
  t.on('mouseup', t.handleMouseUp as (...args: unknown[]) => void)
  t.on('deselected', t.handleDeselected as (...args: unknown[]) => void)

  keydownHost = t
  document.addEventListener('keydown', onDocumentKeydown)
  // Pre-warm paper.js để double-click thêm node phản hồi tức thì.
  void ensurePaperLoaded()

  // 2 lớp: layer 0 vẽ đường nối, layer 1 vẽ điểm.
  const segments = path.path || []
  for (let layer = 0; layer < 2; ++layer) {
    for (let i = 0, n = segments.length; i < n; ++i) {
      const segment = segments[i]
      // Phần tử đầu là loại segment, các phần tử sau là cặp toạ độ (x, y).
      for (let j = 1, m = segment.length; j < m; j = j + 2) {
        t.controls[`${customHandlePrefix}_${layer}_${i}_${j}`] = createPathHandle(t, path, layer, i, j)
      }
    }
  }
  t.setCoords?.()
  t.canvas.requestRenderAll()
}

/** Tắt editor kéo node, khôi phục control mặc định. */
export function clearPathHandles(obj: FabricObject | null): void {
  pathEditState.curveNodeType = null
  pathEditState.curveSegmentType = null
  if (!obj) return
  const t = asHandleText(obj)

  if (t._savedControls) {
    t.controls = t._savedControls
    delete t._savedControls
  }
  delete t.editPath
  if (t.savedShouldCache) {
    t.shouldCache = t.savedShouldCache
    delete t.savedShouldCache
  }
  if (t.handleDoubleClick) t.off('mousedblclick', t.handleDoubleClick as (...args: unknown[]) => void)
  if (t.handleMouseUp) t.off('mouseup', t.handleMouseUp as (...args: unknown[]) => void)
  if (t.handleDeselected) t.off('deselected', t.handleDeselected as (...args: unknown[]) => void)

  if (keydownHost === t) {
    document.removeEventListener('keydown', onDocumentKeydown)
    keydownHost = null
  }

  delete t.handleMouseUp
  delete t.handleDoubleClick
  delete t.handleDeselected
  delete t.handleKeyEvent
  t.setCoords?.()
  t.canvas?.requestRenderAll()
}

/** Áp Node Type (smooth/symmetric/corner) cho node đang chọn. */
export function applyCurveNodeType(obj: FabricObject, value: string): void {
  pathEditState.curveNodeType = value
  const t = asHandleText(obj)
  for (const corner of Object.keys(t.controls)) {
    const control = t.controls[corner] as PathHandle
    if (control.selected && typeof control.setCurveNodeType === 'function') {
      control.setCurveNodeType(value)
    }
  }
}

/** Áp Segment Type (Straight 'L' / Curved 'C') cho segment đang chọn. */
export function applyCurveSegmentType(obj: FabricObject, value: 'L' | 'C'): void {
  pathEditState.curveSegmentType = value
  const t = asHandleText(obj)
  for (const corner of Object.keys(t.controls)) {
    const control = t.controls[corner] as PathHandle
    if (control.curveSelected && typeof control.setCurveSegmentType === 'function') {
      control.setCurveSegmentType(value)
    }
  }
}
