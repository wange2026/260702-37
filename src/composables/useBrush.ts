import { ref, computed, watch } from 'vue'

export type BrushTexture = 'smooth' | 'rough' | 'spray' | 'watercolor' | 'crayon'

export interface BrushSettings {
  color: string
  size: number
  texture: BrushTexture
  opacity: number
}

export interface BrushPreset {
  name: string
  settings: BrushSettings
}

const MIN_SIZE = 1
const MAX_SIZE = 80
const MIN_OPACITY = 0.1
const MAX_OPACITY = 1

const defaultPresets: BrushPreset[] = [
  {
    name: '细笔',
    settings: { color: '#3E2723', size: 3, texture: 'smooth', opacity: 1 },
  },
  {
    name: '中笔',
    settings: { color: '#3E2723', size: 8, texture: 'smooth', opacity: 1 },
  },
  {
    name: '粗笔',
    settings: { color: '#3E2723', size: 20, texture: 'smooth', opacity: 1 },
  },
  {
    name: '蜡笔',
    settings: { color: '#E65100', size: 12, texture: 'crayon', opacity: 0.9 },
  },
  {
    name: '水彩',
    settings: { color: '#0277BD', size: 25, texture: 'watercolor', opacity: 0.6 },
  },
  {
    name: '喷漆',
    settings: { color: '#2E7D32', size: 30, texture: 'spray', opacity: 0.5 },
  },
]

const paletteColors = [
  '#3E2723', '#5D4037', '#795548', '#8D6E63', '#A1887F',
  '#D32F2F', '#E65100', '#F57C00', '#FFA000', '#FBC02D',
  '#F9A825', '#827717', '#33691E', '#2E7D32', '#558B2F',
  '#006064', '#00838F', '#0277BD', '#1565C0', '#283593',
  '#4527A0', '#6A1B9A', '#7B1FA2', '#AD1457', '#C62828',
  '#000000', '#424242', '#757575', '#BDBDBD', '#FFFFFF',
]

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

export function useBrush() {
  const color = ref<string>('#3E2723')
  const size = ref<number>(8)
  const texture = ref<BrushTexture>('smooth')
  const opacity = ref<number>(1)
  const isEraser = ref<boolean>(false)
  const recentColors = ref<string[]>(['#3E2723', '#E65100', '#0277BD'])

  const presets = ref<BrushPreset[]>([...defaultPresets])

  const currentSettings = computed<BrushSettings>(() => ({
    color: isEraser.value ? '#FFFFFF' : color.value,
    size: size.value,
    texture: isEraser.value ? 'smooth' : texture.value,
    opacity: isEraser.value ? 1 : opacity.value,
  }))

  const effectiveColor = computed(() =>
    isEraser.value ? '橡皮擦' : color.value
  )

  const setColor = (newColor: string) => {
    color.value = newColor
    isEraser.value = false
    if (!recentColors.value.includes(newColor)) {
      recentColors.value.unshift(newColor)
      if (recentColors.value.length > 8) {
        recentColors.value.pop()
      }
    }
  }

  const setSize = (newSize: number) => {
    size.value = clamp(newSize, MIN_SIZE, MAX_SIZE)
  }

  const increaseSize = (step = 2) => {
    setSize(size.value + step)
  }

  const decreaseSize = (step = 2) => {
    setSize(size.value - step)
  }

  const setTexture = (newTexture: BrushTexture) => {
    texture.value = newTexture
    isEraser.value = false
  }

  const setOpacity = (newOpacity: number) => {
    opacity.value = clamp(newOpacity, MIN_OPACITY, MAX_OPACITY)
  }

  const toggleEraser = () => {
    isEraser.value = !isEraser.value
  }

  const enableEraser = () => {
    isEraser.value = true
  }

  const disableEraser = () => {
    isEraser.value = false
  }

  const applyPreset = (preset: BrushPreset) => {
    color.value = preset.settings.color
    size.value = preset.settings.size
    texture.value = preset.settings.texture
    opacity.value = preset.settings.opacity
    isEraser.value = false
  }

  const addPreset = (name: string, settings: BrushSettings) => {
    presets.value.push({ name, settings: { ...settings } })
  }

  const removePreset = (index: number) => {
    if (index >= 0 && index < presets.value.length) {
      presets.value.splice(index, 1)
    }
  }

  const resetDefaults = () => {
    color.value = '#3E2723'
    size.value = 8
    texture.value = 'smooth'
    opacity.value = 1
    isEraser.value = false
  }

  watch(size, (newSize) => {
    size.value = clamp(newSize, MIN_SIZE, MAX_SIZE)
  })

  watch(opacity, (newOpacity) => {
    opacity.value = clamp(newOpacity, MIN_OPACITY, MAX_OPACITY)
  })

  return {
    color,
    size,
    texture,
    opacity,
    isEraser,
    recentColors,
    presets,
    currentSettings,
    effectiveColor,
    paletteColors,
    MIN_SIZE,
    MAX_SIZE,
    MIN_OPACITY,
    MAX_OPACITY,
    setColor,
    setSize,
    increaseSize,
    decreaseSize,
    setTexture,
    setOpacity,
    toggleEraser,
    enableEraser,
    disableEraser,
    applyPreset,
    addPreset,
    removePreset,
    resetDefaults,
  }
}
