import { ref, computed } from 'vue'

export interface Layer {
  id: string
  name: string
  visible: boolean
  opacity: number
  canvas: HTMLCanvasElement | null
}

export interface LayerData {
  id: string
  name: string
  visible: boolean
  opacity: number
  imageData: string | null
}

const generateId = (): string => Math.random().toString(36).slice(2, 11)

const createCanvas = (width: number, height: number): HTMLCanvasElement | null => {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

const defaultLayerNames = [
  '背景层', '线稿层', '底色层', '细节层', '高光层',
  '阴影层', '纹理层', '装饰层',
]

export function useLayers(defaultWidth = 480, defaultHeight = 360) {
  const layers = ref<Layer[]>([])
  const activeLayerId = ref<string | null>(null)
  const canvasWidth = ref<number>(defaultWidth)
  const canvasHeight = ref<number>(defaultHeight)

  const activeLayer = computed<Layer | undefined>(() =>
    layers.value.find((l) => l.id === activeLayerId.value)
  )

  const visibleLayers = computed<Layer[]>(() =>
    layers.value.filter((l) => l.visible)
  )

  const layerCount = computed<number>(() => layers.value.length)

  const getNextDefaultName = (): string => {
    const usedNames = new Set(layers.value.map((l) => l.name))
    for (const name of defaultLayerNames) {
      if (!usedNames.has(name)) return name
    }
    return `图层 ${layers.value.length + 1}`
  }

  const createLayer = (name?: string, width?: number, height?: number): Layer => {
    const w = width ?? canvasWidth.value
    const h = height ?? canvasHeight.value
    return {
      id: generateId(),
      name: name ?? getNextDefaultName(),
      visible: true,
      opacity: 1,
      canvas: createCanvas(w, h),
    }
  }

  const addLayer = (name?: string, index?: number): Layer => {
    const newLayer = createLayer(name)
    if (typeof index === 'number' && index >= 0 && index <= layers.value.length) {
      layers.value.splice(index, 0, newLayer)
    } else {
      layers.value.push(newLayer)
    }
    activeLayerId.value = newLayer.id
    return newLayer
  }

  const addLayerAbove = (referenceId: string, name?: string): Layer | null => {
    const index = layers.value.findIndex((l) => l.id === referenceId)
    if (index === -1) return null
    return addLayer(name, index + 1)
  }

  const addLayerBelow = (referenceId: string, name?: string): Layer | null => {
    const index = layers.value.findIndex((l) => l.id === referenceId)
    if (index === -1) return null
    return addLayer(name, index)
  }

  const removeLayer = (layerId: string): boolean => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index === -1) return false
    if (layers.value.length <= 1) return false

    layers.value.splice(index, 1)

    if (activeLayerId.value === layerId) {
      const newActiveIndex = Math.min(index, layers.value.length - 1)
      activeLayerId.value = layers.value[newActiveIndex].id
    }
    return true
  }

  const removeActiveLayer = (): boolean => {
    if (!activeLayerId.value) return false
    return removeLayer(activeLayerId.value)
  }

  const duplicateLayer = (layerId: string): Layer | null => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index === -1) return null

    const source = layers.value[index]
    const newLayer = createLayer(`${source.name} 副本`)

    if (source.canvas && newLayer.canvas) {
      const srcCtx = source.canvas.getContext('2d')
      const dstCtx = newLayer.canvas.getContext('2d')
      if (srcCtx && dstCtx) {
        dstCtx.drawImage(source.canvas, 0, 0)
      }
    }

    newLayer.opacity = source.opacity
    newLayer.visible = source.visible

    layers.value.splice(index + 1, 0, newLayer)
    activeLayerId.value = newLayer.id
    return newLayer
  }

  const duplicateActiveLayer = (): Layer | null => {
    if (!activeLayerId.value) return null
    return duplicateLayer(activeLayerId.value)
  }

  const selectLayer = (layerId: string) => {
    if (layers.value.some((l) => l.id === layerId)) {
      activeLayerId.value = layerId
    }
  }

  const selectLayerByIndex = (index: number) => {
    if (index >= 0 && index < layers.value.length) {
      activeLayerId.value = layers.value[index].id
    }
  }

  const toggleVisibility = (layerId: string): boolean => {
    const layer = layers.value.find((l) => l.id === layerId)
    if (!layer) return false
    layer.visible = !layer.visible
    return true
  }

  const toggleActiveLayerVisibility = (): boolean => {
    if (!activeLayerId.value) return false
    return toggleVisibility(activeLayerId.value)
  }

  const setLayerOpacity = (layerId: string, opacity: number): boolean => {
    const layer = layers.value.find((l) => l.id === layerId)
    if (!layer) return false
    layer.opacity = Math.min(Math.max(opacity, 0), 1)
    return true
  }

  const setActiveLayerOpacity = (opacity: number): boolean => {
    if (!activeLayerId.value) return false
    return setLayerOpacity(activeLayerId.value, opacity)
  }

  const renameLayer = (layerId: string, newName: string): boolean => {
    const layer = layers.value.find((l) => l.id === layerId)
    if (!layer) return false
    layer.name = newName.trim() || layer.name
    return true
  }

  const renameActiveLayer = (newName: string): boolean => {
    if (!activeLayerId.value) return false
    return renameLayer(activeLayerId.value, newName)
  }

  const moveLayerUp = (layerId: string): boolean => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index === -1 || index >= layers.value.length - 1) return false
    const [layer] = layers.value.splice(index, 1)
    layers.value.splice(index + 1, 0, layer)
    return true
  }

  const moveLayerDown = (layerId: string): boolean => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index <= 0) return false
    const [layer] = layers.value.splice(index, 1)
    layers.value.splice(index - 1, 0, layer)
    return true
  }

  const moveActiveLayerUp = (): boolean => {
    if (!activeLayerId.value) return false
    return moveLayerUp(activeLayerId.value)
  }

  const moveActiveLayerDown = (): boolean => {
    if (!activeLayerId.value) return false
    return moveLayerDown(activeLayerId.value)
  }

  const moveLayerToTop = (layerId: string): boolean => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index === -1 || index === layers.value.length - 1) return false
    const [layer] = layers.value.splice(index, 1)
    layers.value.push(layer)
    return true
  }

  const moveLayerToBottom = (layerId: string): boolean => {
    const index = layers.value.findIndex((l) => l.id === layerId)
    if (index <= 0) return false
    const [layer] = layers.value.splice(index, 1)
    layers.value.unshift(layer)
    return true
  }

  const mergeDown = (layerId: string): boolean => {
    const upperIndex = layers.value.findIndex((l) => l.id === layerId)
    if (upperIndex <= 0) return false

    const lowerIndex = upperIndex - 1
    const upperLayer = layers.value[upperIndex]
    const lowerLayer = layers.value[lowerIndex]

    if (!upperLayer.canvas || !lowerLayer.canvas) return false

    const lowerCtx = lowerLayer.canvas.getContext('2d')
    if (!lowerCtx) return false

    lowerCtx.globalAlpha = upperLayer.opacity
    lowerCtx.drawImage(upperLayer.canvas, 0, 0)
    lowerCtx.globalAlpha = 1

    layers.value.splice(upperIndex, 1)

    if (activeLayerId.value === upperLayer.id) {
      activeLayerId.value = lowerLayer.id
    }

    return true
  }

  const mergeActiveLayerDown = (): boolean => {
    if (!activeLayerId.value) return false
    return mergeDown(activeLayerId.value)
  }

  const mergeAllVisible = (): Layer | null => {
    const visible = layers.value.filter((l) => l.visible)
    if (visible.length === 0) return null

    const mergedLayer = createLayer('合并图层')
    if (!mergedLayer.canvas) return null
    const mergedCtx = mergedLayer.canvas.getContext('2d')
    if (!mergedCtx) return null

    for (const layer of layers.value) {
      if (!layer.visible || !layer.canvas) continue
      mergedCtx.globalAlpha = layer.opacity
      mergedCtx.drawImage(layer.canvas, 0, 0)
    }
    mergedCtx.globalAlpha = 1

    layers.value = [mergedLayer]
    activeLayerId.value = mergedLayer.id
    return mergedLayer
  }

  const clearLayer = (layerId: string): boolean => {
    const layer = layers.value.find((l) => l.id === layerId)
    if (!layer || !layer.canvas) return false
    const ctx = layer.canvas.getContext('2d')
    if (!ctx) return false
    ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height)
    return true
  }

  const clearActiveLayer = (): boolean => {
    if (!activeLayerId.value) return false
    return clearLayer(activeLayerId.value)
  }

  const clearAllLayers = () => {
    for (const layer of layers.value) {
      if (layer.canvas) {
        const ctx = layer.canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height)
        }
      }
    }
  }

  const setCanvasSize = (width: number, height: number) => {
    canvasWidth.value = width
    canvasHeight.value = height
    for (const layer of layers.value) {
      if (layer.canvas) {
        const oldCanvas = layer.canvas
        layer.canvas = createCanvas(width, height)
        if (layer.canvas) {
          const ctx = layer.canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(oldCanvas, 0, 0, width, height)
          }
        }
      }
    }
  }

  const initLayers = () => {
    layers.value = []
    const baseLayer = createLayer('背景层')
    layers.value.push(baseLayer)
    activeLayerId.value = baseLayer.id
  }

  const exportLayerData = (): LayerData[] => {
    return layers.value.map((layer) => ({
      id: layer.id,
      name: layer.name,
      visible: layer.visible,
      opacity: layer.opacity,
      imageData: layer.canvas ? layer.canvas.toDataURL() : null,
    }))
  }

  return {
    layers,
    activeLayerId,
    activeLayer,
    visibleLayers,
    layerCount,
    canvasWidth,
    canvasHeight,
    createLayer,
    addLayer,
    addLayerAbove,
    addLayerBelow,
    removeLayer,
    removeActiveLayer,
    duplicateLayer,
    duplicateActiveLayer,
    selectLayer,
    selectLayerByIndex,
    toggleVisibility,
    toggleActiveLayerVisibility,
    setLayerOpacity,
    setActiveLayerOpacity,
    renameLayer,
    renameActiveLayer,
    moveLayerUp,
    moveLayerDown,
    moveActiveLayerUp,
    moveActiveLayerDown,
    moveLayerToTop,
    moveLayerToBottom,
    mergeDown,
    mergeActiveLayerDown,
    mergeAllVisible,
    clearLayer,
    clearActiveLayer,
    clearAllLayers,
    setCanvasSize,
    initLayers,
    exportLayerData,
  }
}
