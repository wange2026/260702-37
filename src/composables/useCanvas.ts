import { ref, computed, reactive, onMounted, onBeforeUnmount } from 'vue'
import type { BrushSettings } from './useBrush'

export interface Point {
  x: number
  y: number
  pressure: number
}

export interface Stroke {
  layerId: string
  brush: BrushSettings
  points: Point[]
  isEraser: boolean
}

export interface HistoryState {
  layerId: string
  imageData: string
}

export type DrawingMode = 'draw' | 'pan' | 'none'

const MAX_HISTORY_SIZE = 50

const cloneCanvas = (source: HTMLCanvasElement | null): HTMLCanvasElement | null => {
  if (!source) return null
  if (typeof document === 'undefined') return null
  const clone = document.createElement('canvas')
  clone.width = source.width
  clone.height = source.height
  const ctx = clone.getContext('2d')
  if (ctx) {
    ctx.drawImage(source, 0, 0)
  }
  return clone
}

const canvasToDataURL = (canvas: HTMLCanvasElement | null): string => {
  if (!canvas) return ''
  try {
    return canvas.toDataURL()
  } catch {
    return ''
  }
}

const dataURLToCanvas = (dataURL: string, width: number, height: number): Promise<HTMLCanvasElement | null> => {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || !dataURL) {
      resolve(null)
      return
    }
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height)
      }
      resolve(canvas)
    }
    img.onerror = () => resolve(null)
    img.src = dataURL
  })
}

export function useCanvas(
  getActiveCanvas: () => HTMLCanvasElement | null | undefined,
  getActiveLayerId: () => string | null | undefined,
  getCanvasSize: () => { width: number; height: number },
  setLayerCanvas?: (layerId: string, canvas: HTMLCanvasElement | null) => void
) {
  const isDrawing = ref<boolean>(false)
  const drawingMode = ref<DrawingMode>('draw')
  const currentStroke = reactive<Stroke>({
    layerId: '',
    brush: { color: '#000000', size: 8, texture: 'smooth', opacity: 1 },
    points: [],
    isEraser: false,
  })
  const lastPoint = ref<Point | null>(null)
  const hoverPoint = ref<Point | null>(null)

  const undoStack = ref<HistoryState[]>([])
  const redoStack = ref<HistoryState[]>([])

  const canvasElement = ref<HTMLCanvasElement | null>(null)

  const canUndo = computed(() => undoStack.value.length > 0)
  const canRedo = computed(() => redoStack.value.length > 0)

  const pushHistory = () => {
    const layerId = getActiveLayerId()
    const canvas = getActiveCanvas()
    if (!layerId || !canvas) return

    const state: HistoryState = {
      layerId,
      imageData: canvasToDataURL(canvas),
    }

    undoStack.value.push(state)
    if (undoStack.value.length > MAX_HISTORY_SIZE) {
      undoStack.value.shift()
    }

    redoStack.value = []
  }

  const undo = async (): Promise<boolean> => {
    if (undoStack.value.length === 0) return false

    const currentLayerId = getActiveLayerId()
    const currentCanvas = getActiveCanvas()
    if (currentLayerId && currentCanvas) {
      redoStack.value.push({
        layerId: currentLayerId,
        imageData: canvasToDataURL(currentCanvas),
      })
    }

    const state = undoStack.value.pop()
    if (!state) return false

    const { width, height } = getCanvasSize()
    const restoredCanvas = await dataURLToCanvas(state.imageData, width, height)
    if (restoredCanvas && setLayerCanvas) {
      setLayerCanvas(state.layerId, restoredCanvas)
    }
    return true
  }

  const redo = async (): Promise<boolean> => {
    if (redoStack.value.length === 0) return false

    const currentLayerId = getActiveLayerId()
    const currentCanvas = getActiveCanvas()
    if (currentLayerId && currentCanvas) {
      undoStack.value.push({
        layerId: currentLayerId,
        imageData: canvasToDataURL(currentCanvas),
      })
    }

    const state = redoStack.value.pop()
    if (!state) return false

    const { width, height } = getCanvasSize()
    const restoredCanvas = await dataURLToCanvas(state.imageData, width, height)
    if (restoredCanvas && setLayerCanvas) {
      setLayerCanvas(state.layerId, restoredCanvas)
    }
    return true
  }

  const clearHistory = () => {
    undoStack.value = []
    redoStack.value = []
  }

  const getCanvasPoint = (event: MouseEvent | TouchEvent): Point | null => {
    const canvas = canvasElement.value
    if (!canvas) return null

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    let clientX: number
    let clientY: number
    let pressure = 1

    if (event instanceof TouchEvent) {
      if (event.touches.length === 0 && event.changedTouches.length === 0) return null
      const touch = event.touches[0] || event.changedTouches[0]
      clientX = touch.clientX
      clientY = touch.clientY
      pressure = (touch as any).force || pressure
    } else {
      clientX = event.clientX
      clientY = event.clientY
      pressure = (event as any).pressure || pressure
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
      pressure,
    }
  }

  const drawBrushDot = (ctx: CanvasRenderingContext2D, point: Point, brush: BrushSettings, isEraser: boolean) => {
    const size = brush.size * point.pressure
    ctx.save()

    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,1)'
    } else {
      ctx.globalAlpha = brush.opacity
      ctx.fillStyle = brush.color
      ctx.globalCompositeOperation = 'source-over'
    }

    switch (brush.texture) {
      case 'rough':
        drawRoughBrush(ctx, point.x, point.y, size)
        break
      case 'spray':
        drawSprayBrush(ctx, point.x, point.y, size, brush.color, isEraser)
        break
      case 'watercolor':
        drawWatercolorBrush(ctx, point.x, point.y, size)
        break
      case 'crayon':
        drawCrayonBrush(ctx, point.x, point.y, size, brush.color, isEraser)
        break
      case 'smooth':
      default:
        drawSmoothBrush(ctx, point.x, point.y, size)
        break
    }

    ctx.restore()
  }

  const drawSmoothBrush = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    ctx.beginPath()
    ctx.arc(x, y, size / 2, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawRoughBrush = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    const dotCount = Math.floor(size * 1.5)
    const radius = size / 2
    for (let i = 0; i < dotCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = Math.random() * radius
      const dx = Math.cos(angle) * r
      const dy = Math.sin(angle) * r
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, size * 0.15, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const drawSprayBrush = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, isEraser: boolean) => {
    const dotCount = Math.floor(size * size * 0.3)
    const radius = size / 2
    ctx.save()
    for (let i = 0; i < dotCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = Math.random() * radius * Math.sqrt(Math.random())
      const dx = Math.cos(angle) * r
      const dy = Math.sin(angle) * r
      const dotSize = 0.5 + Math.random() * 1.5
      ctx.globalAlpha = isEraser ? 1 : (ctx.globalAlpha || 1) * (0.3 + Math.random() * 0.7)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, dotSize, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  const drawWatercolorBrush = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    const radius = size / 2
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
    const alpha = ctx.globalAlpha || 1
    gradient.addColorStop(0, `rgba(0,0,0,${alpha})`)
    gradient.addColorStop(0.5, `rgba(0,0,0,${alpha * 0.5})`)
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    const fillStyle = ctx.fillStyle
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = fillStyle
  }

  const drawCrayonBrush = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, isEraser: boolean) => {
    const dotCount = Math.floor(size * 2)
    const radius = size / 2
    ctx.save()
    for (let i = 0; i < dotCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const r = Math.random() * radius * 0.9
      const dx = Math.cos(angle) * r
      const dy = Math.sin(angle) * r
      const dotSize = 0.8 + Math.random() * size * 0.2
      ctx.globalAlpha = isEraser ? 1 : (ctx.globalAlpha || 1) * (0.6 + Math.random() * 0.4)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x + dx, y + dy, dotSize, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  const drawLine = (from: Point, to: Point) => {
    const canvas = getActiveCanvas()
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dx = to.x - from.x
    const dy = to.y - from.y
    const distance = Math.sqrt(dx * dx + dy * dy)
    const step = Math.max(1, Math.floor(distance / 2))

    for (let i = 0; i <= step; i++) {
      const t = i / step
      const point: Point = {
        x: from.x + dx * t,
        y: from.y + dy * t,
        pressure: from.pressure + (to.pressure - from.pressure) * t,
      }
      drawBrushDot(ctx, point, currentStroke.brush, currentStroke.isEraser)
    }
  }

  const startDrawing = (event: MouseEvent | TouchEvent, brush: BrushSettings, isEraser: boolean = false) => {
    if (drawingMode.value !== 'draw') return

    const layerId = getActiveLayerId()
    if (!layerId) return

    const point = getCanvasPoint(event)
    if (!point) return

    pushHistory()

    isDrawing.value = true
    currentStroke.layerId = layerId
    currentStroke.brush = { ...brush }
    currentStroke.points = [point]
    currentStroke.isEraser = isEraser
    lastPoint.value = point

    const canvas = getActiveCanvas()
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        drawBrushDot(ctx, point, currentStroke.brush, currentStroke.isEraser)
      }
    }
  }

  const continueDrawing = (event: MouseEvent | TouchEvent) => {
    if (!isDrawing.value) {
      const point = getCanvasPoint(event)
      if (point) hoverPoint.value = point
      return
    }

    const point = getCanvasPoint(event)
    if (!point || !lastPoint.value) return

    drawLine(lastPoint.value, point)
    currentStroke.points.push(point)
    lastPoint.value = point
  }

  const endDrawing = (event: MouseEvent | TouchEvent) => {
    if (!isDrawing.value) {
      hoverPoint.value = null
      return
    }

    const point = getCanvasPoint(event)
    if (point && lastPoint.value && (point.x !== lastPoint.value.x || point.y !== lastPoint.value.y)) {
      drawLine(lastPoint.value, point)
      currentStroke.points.push(point)
    }

    isDrawing.value = false
    lastPoint.value = null
    hoverPoint.value = null
    currentStroke.points = []
  }

  const mouseDown = (brush: BrushSettings, isEraser: boolean = false) => (e: MouseEvent) => {
    startDrawing(e, brush, isEraser)
  }

  const mouseMove = () => (e: MouseEvent) => {
    continueDrawing(e)
  }

  const mouseUp = () => (e: MouseEvent) => {
    endDrawing(e)
  }

  const mouseLeave = () => (e: MouseEvent) => {
    endDrawing(e)
  }

  const touchStart = (brush: BrushSettings, isEraser: boolean = false) => (e: TouchEvent) => {
    e.preventDefault()
    startDrawing(e, brush, isEraser)
  }

  const touchMove = () => (e: TouchEvent) => {
    e.preventDefault()
    continueDrawing(e)
  }

  const touchEnd = () => (e: TouchEvent) => {
    e.preventDefault()
    endDrawing(e)
  }

  const setCanvasElement = (el: HTMLCanvasElement | null) => {
    canvasElement.value = el
  }

  const setDrawingMode = (mode: DrawingMode) => {
    drawingMode.value = mode
  }

  const snapshotLayer = (layerId: string) => {
    const canvas = getActiveCanvas()
    if (!canvas) return
    undoStack.value.push({
      layerId,
      imageData: canvasToDataURL(canvas),
    })
    if (undoStack.value.length > MAX_HISTORY_SIZE) {
      undoStack.value.shift()
    }
  }

  return {
    isDrawing,
    drawingMode,
    currentStroke,
    hoverPoint,
    undoStack,
    redoStack,
    canUndo,
    canRedo,
    canvasElement,
    startDrawing,
    continueDrawing,
    endDrawing,
    mouseDown,
    mouseMove,
    mouseUp,
    mouseLeave,
    touchStart,
    touchMove,
    touchEnd,
    setCanvasElement,
    setDrawingMode,
    undo,
    redo,
    clearHistory,
    pushHistory,
    snapshotLayer,
    cloneCanvas,
    canvasToDataURL,
    dataURLToCanvas,
  }
}
