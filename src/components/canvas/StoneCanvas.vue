<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { ZoomIn, ZoomOut, Move, Maximize2 } from 'lucide-vue-next'
import type { BrushSettings } from '@/composables/useBrush'
import type { Stone } from '@/composables/useStone'
import type { Layer } from '@/composables/useLayers'
import {
  createStoneShape,
  drawStoneTexture,
  generateBezierPath,
  generateStonePoints,
} from '@/utils/stoneShapes'
import { cn } from '@/lib/utils'

const props = defineProps<{
  stone: Stone | undefined
  brushSettings: BrushSettings
  isEraser: boolean
  layers: Layer[]
  activeLayerId: string | null
  canvasWidth: number
  canvasHeight: number
}>()

const emit = defineEmits<{
  (e: 'startDrawing', event: MouseEvent | TouchEvent): void
  (e: 'continueDrawing', event: MouseEvent | TouchEvent): void
  (e: 'endDrawing', event: MouseEvent | TouchEvent): void
  (e: 'setLayerCanvas', layerId: string, canvas: HTMLCanvasElement | null): void
  (e: 'setCanvasSize', width: number, height: number): void
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const stoneBgCanvasRef = ref<HTMLCanvasElement | null>(null)
const cursorCanvasRef = ref<HTMLCanvasElement | null>(null)
const eventCanvasRef = ref<HTMLCanvasElement | null>(null)

const zoom = ref(1)
const panOffset = ref({ x: 0, y: 0 })
const isPanning = ref(false)
const panStart = ref({ x: 0, y: 0 })
const cursorPosition = ref<{ x: number; y: number } | null>(null)
const isHoveringStone = ref(false)

const layerCanvasRefs = ref<Map<string, HTMLCanvasElement | null>>(new Map())

const setLayerRef = (layerId: string) => (el: HTMLCanvasElement | null) => {
  layerCanvasRefs.value.set(layerId, el)
}

const getActiveCanvas = () => {
  if (!props.activeLayerId) return null
  return layerCanvasRefs.value.get(props.activeLayerId) || null
}

const getActiveLayerId = () => props.activeLayerId

const getCanvasSize = () => ({
  width: props.canvasWidth,
  height: props.canvasHeight,
})

const stoneClipPath = computed(() => {
  if (!props.stone) return ''
  const points = generateStonePoints({
    width: props.stone.width,
    height: props.stone.height,
    seed: props.stone.textureSeed,
  })
  const { clipPath } = createStoneShape({
    width: props.stone.width,
    height: props.stone.height,
    seed: props.stone.textureSeed,
  })
  return `path('${clipPath}')`
})

const stoneSVGPath = computed(() => {
  if (!props.stone) return ''
  const { clipPath } = createStoneShape({
    width: props.stone.width,
    height: props.stone.height,
    seed: props.stone.textureSeed,
  })
  return clipPath
})

const initStoneBackground = () => {
  const canvas = stoneBgCanvasRef.value
  const stone = props.stone
  if (!canvas || !stone) return

  canvas.width = stone.width
  canvas.height = stone.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, stone.width, stone.height)

  const { bezierPath } = createStoneShape({
    width: stone.width,
    height: stone.height,
    seed: stone.textureSeed,
    baseColor: stone.baseColor,
  })

  drawStoneTexture(
    ctx,
    {
      width: stone.width,
      height: stone.height,
      seed: stone.textureSeed,
      baseColor: stone.baseColor,
    },
    { bezierPath, path: [], clipPath: '' }
  )
}

const ensureLayerCanvasSize = (layer: Layer) => {
  const canvas = layerCanvasRefs.value.get(layer.id)
  if (!canvas) return
  const stone = props.stone
  if (!stone) return

  if (canvas.width !== stone.width || canvas.height !== stone.height) {
    const oldCanvas = canvas
    canvas.width = stone.width
    canvas.height = stone.height
    const ctx = canvas.getContext('2d')
    if (ctx && oldCanvas.width > 0) {
      ctx.drawImage(oldCanvas, 0, 0, stone.width, stone.height)
    }
  }
}

const applyClipToCanvas = (canvas: HTMLCanvasElement) => {
  const stone = props.stone
  if (!stone) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const points = generateStonePoints({
    width: stone.width,
    height: stone.height,
    seed: stone.textureSeed,
  })
  const bezierPath = generateBezierPath(points)
  ctx.save()
  ctx.beginPath()
  const existingPath = bezierPath as any
  if (existingPath && typeof existingPath.addPath === 'function') {
    ctx.clip(existingPath)
  } else {
    ctx.clip(bezierPath)
  }
}

const updateCursorCanvas = () => {
  const canvas = cursorCanvasRef.value
  const stone = props.stone
  if (!canvas || !stone) return

  canvas.width = stone.width
  canvas.height = stone.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, stone.width, stone.height)

  if (!cursorPosition.value || !isHoveringStone.value) return

  const pos = cursorPosition.value
  const size = props.brushSettings.size

  const points = generateStonePoints({
    width: stone.width,
    height: stone.height,
    seed: stone.textureSeed,
  })
  const bezierPath = generateBezierPath(points)
  ctx.save()
  ctx.clip(bezierPath)

  ctx.globalAlpha = 0.4
  if (props.isEraser) {
    ctx.strokeStyle = '#f43f5e'
    ctx.fillStyle = 'rgba(244, 63, 94, 0.15)'
  } else {
    ctx.strokeStyle = props.brushSettings.color
    ctx.fillStyle = props.brushSettings.color
    ctx.globalAlpha = props.brushSettings.opacity * 0.5
  }

  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(pos.x, pos.y, size / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 0.8
  ctx.stroke()

  ctx.strokeStyle = props.isEraser ? '#f43f5e' : '#000000'
  ctx.globalAlpha = 0.3
  ctx.lineWidth = 1
  ctx.setLineDash([3, 3])
  ctx.beginPath()
  ctx.arc(pos.x, pos.y, size / 2, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.restore()
}

const isPointInStone = (x: number, y: number): boolean => {
  const stone = props.stone
  if (!stone) return false
  const canvas = stoneBgCanvasRef.value
  if (!canvas) return false
  const ctx = canvas.getContext('2d')
  if (!ctx) return false

  const points = generateStonePoints({
    width: stone.width,
    height: stone.height,
    seed: stone.textureSeed,
  })
  const bezierPath = generateBezierPath(points)
  return ctx.isPointInPath(bezierPath, x, y)
}

const screenToCanvasCoords = (clientX: number, clientY: number) => {
  const canvas = eventCanvasRef.value
  const stone = props.stone
  if (!canvas || !stone) return null

  const rect = canvas.getBoundingClientRect()
  const x = ((clientX - rect.left) / rect.width) * stone.width
  const y = ((clientY - rect.top) / rect.height) * stone.height
  return { x, y }
}

const handleMouseDown = (e: MouseEvent) => {
  if (e.button === 1 || (e.button === 0 && e.altKey)) {
    isPanning.value = true
    panStart.value = { x: e.clientX - panOffset.value.x, y: e.clientY - panOffset.value.y }
    return
  }

  const coords = screenToCanvasCoords(e.clientX, e.clientY)
  if (!coords) return
  if (!isPointInStone(coords.x, coords.y)) return

  emit('startDrawing', e)
}

const handleMouseMove = (e: MouseEvent) => {
  if (isPanning.value) {
    panOffset.value = {
      x: e.clientX - panStart.value.x,
      y: e.clientY - panStart.value.y,
    }
    return
  }

  const coords = screenToCanvasCoords(e.clientX, e.clientY)
  if (!coords) {
    cursorPosition.value = null
    isHoveringStone.value = false
    return
  }

  cursorPosition.value = coords
  isHoveringStone.value = isPointInStone(coords.x, coords.y)
  updateCursorCanvas()

  emit('continueDrawing', e)
}

const handleMouseUp = (e: MouseEvent) => {
  if (isPanning.value) {
    isPanning.value = false
    return
  }

  emit('endDrawing', e)
}

const handleMouseLeave = (e: MouseEvent) => {
  if (isPanning.value) {
    isPanning.value = false
  }
  cursorPosition.value = null
  isHoveringStone.value = false
  updateCursorCanvas()
  emit('endDrawing', e)
}

const handleTouchStart = (e: TouchEvent) => {
  const touch = e.touches[0]
  if (!touch) return
  const coords = screenToCanvasCoords(touch.clientX, touch.clientY)
  if (!coords) return
  if (!isPointInStone(coords.x, coords.y)) return

  cursorPosition.value = coords
  isHoveringStone.value = true
  updateCursorCanvas()
  emit('startDrawing', e)
}

const handleTouchMove = (e: TouchEvent) => {
  const touch = e.touches[0]
  if (!touch) return
  const coords = screenToCanvasCoords(touch.clientX, touch.clientY)
  if (!coords) return

  cursorPosition.value = coords
  isHoveringStone.value = isPointInStone(coords.x, coords.y)
  updateCursorCanvas()

  emit('continueDrawing', e)
}

const handleTouchEnd = (e: TouchEvent) => {
  cursorPosition.value = null
  isHoveringStone.value = false
  updateCursorCanvas()
  emit('endDrawing', e)
}

const handleWheel = (e: WheelEvent) => {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  const delta = e.deltaY > 0 ? -0.1 : 0.1
  zoom.value = Math.min(2, Math.max(0.3, zoom.value + delta))
}

const zoomIn = () => {
  zoom.value = Math.min(2, zoom.value + 0.1)
}

const zoomOut = () => {
  zoom.value = Math.max(0.3, zoom.value - 0.1)
}

const resetView = () => {
  zoom.value = 1
  panOffset.value = { x: 0, y: 0 }
}

const renderLayers = () => {
  const stone = props.stone
  if (!stone) return

  nextTick(() => {
    for (const layer of props.layers) {
      if (layer.canvas) {
        const refCanvas = layerCanvasRefs.value.get(layer.id)
        if (refCanvas) {
          refCanvas.width = stone.width
          refCanvas.height = stone.height
          const ctx = refCanvas.getContext('2d')
          if (ctx) {
            ctx.clearRect(0, 0, stone.width, stone.height)
            const points = generateStonePoints({
              width: stone.width,
              height: stone.height,
              seed: stone.textureSeed,
            })
            const bezierPath = generateBezierPath(points)
            ctx.save()
            ctx.clip(bezierPath)
            ctx.drawImage(layer.canvas, 0, 0, stone.width, stone.height)
            ctx.restore()
          }
        }
      }
    }
  })
}

const syncLayerCanvasesToRefs = () => {
  for (const layer of props.layers) {
    const refCanvas = layerCanvasRefs.value.get(layer.id)
    if (refCanvas && layer.canvas) {
      if (refCanvas.width !== layer.canvas.width || refCanvas.height !== layer.canvas.height) {
        refCanvas.width = layer.canvas.width
        refCanvas.height = layer.canvas.height
      }
      const ctx = refCanvas.getContext('2d')
      const layerCtx = layer.canvas.getContext('2d')
      if (ctx && layerCtx) {
        ctx.clearRect(0, 0, refCanvas.width, refCanvas.height)
        const imageData = layerCtx.getImageData(0, 0, layer.canvas.width, layer.canvas.height)
        ctx.putImageData(imageData, 0, 0)
      }
    }
  }
}

const syncRefCanvasToLayer = (layerId: string) => {
  const refCanvas = layerCanvasRefs.value.get(layerId)
  if (!refCanvas) return
  const stone = props.stone
  if (!stone) return

  const newCanvas = document.createElement('canvas')
  newCanvas.width = stone.width
  newCanvas.height = stone.height
  const newCtx = newCanvas.getContext('2d')
  if (!newCtx) return

  const refCtx = refCanvas.getContext('2d')
  if (!refCtx) return

  const imageData = refCtx.getImageData(0, 0, stone.width, stone.height)
  newCtx.putImageData(imageData, 0, 0)

  emit('setLayerCanvas', layerId, newCanvas)
}

watch(() => props.stone, () => {
  nextTick(() => {
    initStoneBackground()
    const stone = props.stone
    if (stone) {
      emit('setCanvasSize', stone.width, stone.height)
    }
    for (const layer of props.layers) {
      ensureLayerCanvasSize(layer)
    }
    renderLayers()
    updateCursorCanvas()
  })
}, { immediate: true })

watch(() => props.layers, () => {
  renderLayers()
}, { deep: true })

watch([cursorPosition, isHoveringStone], () => {
  updateCursorCanvas()
})

watch(() => props.brushSettings, () => {
  updateCursorCanvas()
}, { deep: true })

watch(() => props.isEraser, () => {
  updateCursorCanvas()
})

onMounted(() => {
  const stone = props.stone
  if (stone) {
    emit('setCanvasSize', stone.width, stone.height)
  }
  initStoneBackground()
  nextTick(() => {
    renderLayers()
  })

  const container = containerRef.value
  if (container) {
    container.addEventListener('wheel', handleWheel, { passive: false })
  }

  document.addEventListener('mouseup', handleMouseUp)
})

onBeforeUnmount(() => {
  const container = containerRef.value
  if (container) {
    container.removeEventListener('wheel', handleWheel)
  }
  document.removeEventListener('mouseup', handleMouseUp)
})

defineExpose({
  getActiveCanvas,
  getActiveLayerId,
  getCanvasSize,
  syncRefCanvasToLayer,
  syncLayerCanvasesToRefs,
})
</script>

<template>
  <div
    ref="containerRef"
    class="flex-1 relative overflow-hidden bg-gradient-to-br from-stone-100 via-stone-50 to-amber-50/30"
    :class="{
      'cursor-grabbing': isPanning,
      'cursor-grab': !isPanning && (cursorPosition === null || !isHoveringStone),
    }"
  >
    <div class="absolute inset-0 opacity-30 pointer-events-none">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#d6d3d1" stroke-width="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
    </div>

    <div
      class="absolute inset-0 flex items-center justify-center"
      :style="{
        transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
        transition: isPanning ? 'none' : 'transform 0.15s ease-out',
      }"
    >
      <div
        v-if="stone"
        class="relative shadow-2xl rounded-2xl"
        :style="{
          width: `${stone.width}px`,
          height: `${stone.height}px`,
        }"
      >
        <div
          class="absolute -inset-6 rounded-full bg-stone-300/40 blur-2xl -z-10"
        />
        <div
          class="absolute -inset-3 rounded-3xl bg-stone-400/20 blur-xl -z-10"
        />

        <div
          class="relative w-full h-full overflow-hidden rounded-2xl"
          :class="{ 'cursor-none': isHoveringStone && !isPanning }"
        >
          <svg class="absolute inset-0 w-0 h-0 pointer-events-none">
            <defs>
              <clipPath id="stone-clip" clipPathUnits="objectBoundingBox">
                <path
                  :d="stoneSVGPath"
                  :transform="stone ? `scale(${1 / stone.width}, ${1 / stone.height})` : ''"
                />
              </clipPath>
            </defs>
          </svg>

          <canvas
            ref="stoneBgCanvasRef"
            class="absolute inset-0 w-full h-full"
            :style="{ clipPath: 'url(#stone-clip)' }"
          />

          <template v-for="layer in layers" :key="layer.id">
            <canvas
              v-if="layer.visible"
              :ref="setLayerRef(layer.id)"
              class="absolute inset-0 w-full h-full"
              :style="{
                clipPath: 'url(#stone-clip)',
                opacity: layer.opacity,
                zIndex: layers.indexOf(layer) + 1,
              }"
            />
          </template>

          <canvas
            ref="cursorCanvasRef"
            class="absolute inset-0 w-full h-full pointer-events-none"
            :style="{
              clipPath: 'url(#stone-clip)',
              zIndex: layers.length + 10,
            }"
          />

          <canvas
            ref="eventCanvasRef"
            class="absolute inset-0 w-full h-full touch-none"
            :style="{
              zIndex: layers.length + 20,
              cursor: isHoveringStone && !isPanning ? 'none' : (isPanning ? 'grabbing' : 'default'),
            }"
            @mousedown="handleMouseDown"
            @mousemove="handleMouseMove"
            @mouseup="handleMouseUp"
            @mouseleave="handleMouseLeave"
            @touchstart.prevent="handleTouchStart"
            @touchmove.prevent="handleTouchMove"
            @touchend.prevent="handleTouchEnd"
            @touchcancel.prevent="handleTouchEnd"
          />
        </div>

        <div
          class="absolute -bottom-3 left-1/2 -translate-x-1/2 w-4/5 h-6 bg-black/10 blur-xl rounded-full"
          style="filter: blur(12px);"
        />
      </div>

      <div
        v-else
        class="flex flex-col items-center justify-center text-stone-400"
      >
        <div class="w-32 h-32 rounded-full bg-stone-200/50 flex items-center justify-center mb-4">
          <svg class="w-16 h-16 text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p class="text-lg font-medium">请选择一块石头</p>
        <p class="text-sm mt-1">从顶部工具栏选择开始创作</p>
      </div>
    </div>

    <div class="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-xl shadow-lg border border-stone-200 p-1">
      <button
        class="p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
        @click="zoomOut"
        title="缩小"
      >
        <ZoomOut class="w-4 h-4" />
      </button>
      <div class="px-3 py-1 text-xs font-mono font-semibold text-stone-700 min-w-[60px] text-center">
        {{ Math.round(zoom * 100) }}%
      </div>
      <button
        class="p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
        @click="zoomIn"
        title="放大"
      >
        <ZoomIn class="w-4 h-4" />
      </button>
      <div class="w-px h-6 bg-stone-200 mx-1" />
      <button
        class="p-2 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
        @click="resetView"
        title="重置视图"
      >
        <Maximize2 class="w-4 h-4" />
      </button>
    </div>

    <div class="absolute bottom-6 right-6 flex flex-col gap-2">
      <div
        v-if="stone"
        class="px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-stone-200 text-xs text-stone-600 font-mono"
      >
        {{ stone.width }} × {{ stone.height }}
      </div>
      <div
        class="px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-stone-200 text-xs text-stone-500 flex items-center gap-2"
      >
        <Move class="w-3 h-3" />
        <span>Alt + 拖动平移</span>
        <span class="text-stone-300">·</span>
        <span>Ctrl + 滚轮缩放</span>
      </div>
    </div>
  </div>
</template>
