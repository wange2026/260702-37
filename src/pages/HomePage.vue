<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import Toolbar from '@/components/tools/Toolbar.vue'
import BrushPanel from '@/components/tools/BrushPanel.vue'
import StoneCanvas from '@/components/canvas/StoneCanvas.vue'
import { useBrush } from '@/composables/useBrush'
import { useStone } from '@/composables/useStone'
import { useLayers } from '@/composables/useLayers'
import { useCanvas } from '@/composables/useCanvas'

const stoneCanvasRef = ref<InstanceType<typeof StoneCanvas> | null>(null)

const brush = useBrush()
const stone = useStone()
const layers = useLayers()

const canvas = useCanvas(
  () => stoneCanvasRef.value?.getActiveCanvas(),
  () => stoneCanvasRef.value?.getActiveLayerId(),
  () => stoneCanvasRef.value?.getCanvasSize() || { width: 480, height: 360 },
  (layerId, canvasEl) => {
    const layer = layers.layers.value.find((l) => l.id === layerId)
    if (layer) {
      layer.canvas = canvasEl
    }
  }
)

onMounted(() => {
  if (stone.selectedStone.value) {
    layers.setCanvasSize(stone.selectedStone.value.width, stone.selectedStone.value.height)
  }
  layers.initLayers()
})

watch(() => stone.selectedStone.value, (newStone) => {
  if (newStone) {
    layers.setCanvasSize(newStone.width, newStone.height)
  }
})

const handleStartDrawing = (e: MouseEvent | TouchEvent) => {
  canvas.mouseDown(brush.currentSettings.value, brush.isEraser.value)(e as any)
}

const handleContinueDrawing = (e: MouseEvent | TouchEvent) => {
  canvas.mouseMove()(e as any)
}

const handleEndDrawing = (e: MouseEvent | TouchEvent) => {
  canvas.mouseUp()(e as any)
  if (stoneCanvasRef.value && layers.activeLayerId.value) {
    stoneCanvasRef.value.syncRefCanvasToLayer(layers.activeLayerId.value)
  }
}

const handleSetCanvasSize = (width: number, height: number) => {
  layers.setCanvasSize(width, height)
}

const handleUndo = async () => {
  await canvas.undo()
  if (stoneCanvasRef.value) {
    stoneCanvasRef.value.syncLayerCanvasesToRefs()
  }
}

const handleRedo = async () => {
  await canvas.redo()
  if (stoneCanvasRef.value) {
    stoneCanvasRef.value.syncLayerCanvasesToRefs()
  }
}

const handleClear = () => {
  canvas.pushHistory()
  layers.clearActiveLayer()
  if (stoneCanvasRef.value) {
    stoneCanvasRef.value.syncLayerCanvasesToRefs()
  }
}

const handleSave = () => {
  alert('作品已保存！')
}

const handleExport = () => {
  if (!stoneCanvasRef.value || !stone.selectedStone.value) return

  const exportCanvas = document.createElement('canvas')
  const selectedStone = stone.selectedStone.value
  exportCanvas.width = selectedStone.width
  exportCanvas.height = selectedStone.height
  const ctx = exportCanvas.getContext('2d')
  if (!ctx) return

  const activeCanvas = stoneCanvasRef.value.getActiveCanvas()
  if (activeCanvas) {
    ctx.drawImage(activeCanvas, 0, 0)
  }

  const link = document.createElement('a')
  link.download = `石头画-${selectedStone.name}-${Date.now()}.png`
  link.href = exportCanvas.toDataURL('image/png')
  link.click()
}

const handleSetLayerCanvas = (layerId: string, canvasEl: HTMLCanvasElement | null) => {
  const layer = layers.layers.value.find((l) => l.id === layerId)
  if (layer) {
    layer.canvas = canvasEl
  }
}
</script>

<template>
  <div class="h-screen flex flex-col bg-stone-50 overflow-hidden">
    <Toolbar
      :stones="stone.stones.value"
      :selected-stone-id="stone.selectedStoneId.value"
      :can-undo="canvas.canUndo.value"
      :can-redo="canvas.canRedo.value"
      @select-stone="stone.selectStone"
      @prev-stone="stone.switchToPrev"
      @next-stone="stone.switchToNext"
      @add-stone="stone.addRandomStone"
      @undo="handleUndo"
      @redo="handleRedo"
      @clear="handleClear"
      @save="handleSave"
      @export="handleExport"
    />

    <div class="flex-1 flex overflow-hidden">
      <BrushPanel
        :color="brush.color.value"
        :size="brush.size.value"
        :min-size="brush.MIN_SIZE"
        :max-size="brush.MAX_SIZE"
        :texture="brush.texture.value"
        :opacity="brush.opacity.value"
        :min-opacity="brush.MIN_OPACITY"
        :max-opacity="brush.MAX_OPACITY"
        :is-eraser="brush.isEraser.value"
        :palette-colors="brush.paletteColors"
        :recent-colors="brush.recentColors.value"
        :presets="brush.presets.value"
        @update:color="brush.setColor"
        @update:size="brush.setSize"
        @update:texture="brush.setTexture"
        @update:opacity="brush.setOpacity"
        @update:is-eraser="(v) => v ? brush.enableEraser() : brush.disableEraser()"
        @apply-preset="brush.applyPreset"
      />

      <StoneCanvas
        ref="stoneCanvasRef"
        :stone="stone.selectedStone.value"
        :brush-settings="brush.currentSettings.value"
        :is-eraser="brush.isEraser.value"
        :layers="layers.layers.value"
        :active-layer-id="layers.activeLayerId.value"
        :canvas-width="layers.canvasWidth.value"
        :canvas-height="layers.canvasHeight.value"
        @start-drawing="handleStartDrawing"
        @continue-drawing="handleContinueDrawing"
        @end-drawing="handleEndDrawing"
        @set-layer-canvas="handleSetLayerCanvas"
        @set-canvas-size="handleSetCanvasSize"
      />
    </div>
  </div>
</template>
