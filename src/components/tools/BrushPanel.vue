<script setup lang="ts">
import { ref } from 'vue'
import {
  Paintbrush,
  Eraser,
  Minus,
  Plus,
  Droplets,
  SprayCan,
  Sparkles,
  Pencil,
  Palette,
} from 'lucide-vue-next'
import type { BrushTexture, BrushPreset } from '@/composables/useBrush'
import { cn } from '@/lib/utils'
import ColorPalette from './ColorPalette.vue'

const props = defineProps<{
  color: string
  size: number
  minSize: number
  maxSize: number
  texture: BrushTexture
  opacity: number
  minOpacity: number
  maxOpacity: number
  isEraser: boolean
  paletteColors: string[]
  recentColors: string[]
  presets: BrushPreset[]
}>()

const emit = defineEmits<{
  (e: 'update:color', value: string): void
  (e: 'update:size', value: number): void
  (e: 'update:texture', value: BrushTexture): void
  (e: 'update:opacity', value: number): void
  (e: 'update:isEraser', value: boolean): void
  (e: 'applyPreset', preset: BrushPreset): void
}>()

const showPalette = ref(true)

const textures: { value: BrushTexture; label: string; icon: any }[] = [
  { value: 'smooth', label: '平滑', icon: Pencil },
  { value: 'rough', label: '粗糙', icon: Sparkles },
  { value: 'spray', label: '喷漆', icon: SprayCan },
  { value: 'watercolor', label: '水彩', icon: Droplets },
  { value: 'crayon', label: '蜡笔', icon: Palette },
]

const handleColorSelect = (color: string) => {
  emit('update:color', color)
}

const decreaseSize = () => {
  emit('update:size', Math.max(props.minSize, props.size - 2))
}

const increaseSize = () => {
  emit('update:size', Math.min(props.maxSize, props.size + 2))
}

const selectTexture = (tex: BrushTexture) => {
  emit('update:texture', tex)
  if (props.isEraser) {
    emit('update:isEraser', false)
  }
}

const toggleEraser = () => {
  emit('update:isEraser', !props.isEraser)
}

const handlePresetClick = (preset: BrushPreset) => {
  emit('applyPreset', preset)
}
</script>

<template>
  <div class="w-72 h-full bg-white border-r border-stone-200 flex flex-col overflow-hidden">
    <div class="flex items-center justify-between px-4 py-3 border-b border-stone-100 bg-gradient-to-r from-stone-50 to-amber-50/30">
      <div class="flex items-center gap-2">
        <div class="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
          <Paintbrush class="w-4 h-4 text-amber-600" />
        </div>
        <div>
          <h3 class="text-sm font-semibold text-stone-800">画笔设置</h3>
          <p class="text-xs text-stone-500">调整绘画参数</p>
        </div>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto p-4 space-y-5">
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">画笔粗细</span>
          <div class="flex items-center gap-1 bg-stone-100 rounded-lg p-0.5">
            <button
              class="w-6 h-6 flex items-center justify-center rounded-md text-stone-500 hover:bg-white hover:text-stone-700 transition-colors disabled:opacity-40"
              :disabled="size <= minSize"
              @click="decreaseSize"
            >
              <Minus class="w-3 h-3" />
            </button>
            <span class="w-8 text-center text-xs font-mono font-semibold text-stone-700">{{ size }}</span>
            <button
              class="w-6 h-6 flex items-center justify-center rounded-md text-stone-500 hover:bg-white hover:text-stone-700 transition-colors disabled:opacity-40"
              :disabled="size >= maxSize"
              @click="increaseSize"
            >
              <Plus class="w-3 h-3" />
            </button>
          </div>
        </div>
        <div class="relative">
          <input
            type="range"
            :min="minSize"
            :max="maxSize"
            :value="size"
            class="w-full h-2 bg-stone-200 rounded-full appearance-none cursor-pointer accent-amber-500"
            @input="(e) => emit('update:size', Number((e.target as HTMLInputElement).value))"
          />
          <div
            class="absolute top-1/2 -translate-y-1/2 rounded-full bg-stone-800 border-2 border-white shadow-md pointer-events-none transition-all"
            :style="{
              left: `calc(${(size - minSize) / (maxSize - minSize) * 100}% - ${size / 2}px)`,
              width: `${Math.min(size, 40)}px`,
              height: `${Math.min(size, 40)}px`,
              backgroundColor: isEraser ? '#d6d3d1' : color,
              opacity: opacity,
            }"
          />
        </div>
      </div>

      <div class="space-y-3">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">不透明度</span>
        <div class="relative">
          <input
            type="range"
            :min="minOpacity"
            :max="maxOpacity"
            :step="0.05"
            :value="opacity"
            class="w-full h-2 bg-stone-200 rounded-full appearance-none cursor-pointer accent-amber-500"
            @input="(e) => emit('update:opacity', Number((e.target as HTMLInputElement).value))"
          />
          <div class="absolute -bottom-5 left-0 right-0 flex justify-between text-[10px] text-stone-400 font-mono">
            <span>0%</span>
            <span class="text-amber-600 font-semibold">{{ Math.round(opacity * 100) }}%</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      <div class="space-y-2 pt-2">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">画笔纹理</span>
        <div class="grid grid-cols-5 gap-1.5">
          <button
            v-for="tex in textures"
            :key="tex.value"
            class="flex flex-col items-center gap-1 py-2 px-1 rounded-lg transition-all duration-150"
            :class="cn(
              texture === tex.value && !isEraser
                ? 'bg-amber-50 border-2 border-amber-300 text-amber-700 shadow-sm'
                : 'bg-stone-50 border-2 border-transparent text-stone-500 hover:bg-stone-100 hover:text-stone-700'
            )"
            @click="selectTexture(tex.value)"
            :title="tex.label"
          >
            <component :is="tex.icon" class="w-5 h-5" />
            <span class="text-[10px] font-medium">{{ tex.label }}</span>
          </button>
        </div>
      </div>

      <div class="space-y-2">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">工具模式</span>
        <div class="grid grid-cols-2 gap-2">
          <button
            class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-medium text-sm transition-all"
            :class="cn(
              !isEraser
                ? 'bg-stone-800 text-white shadow-md'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            )"
            @click="isEraser && emit('update:isEraser', false)"
          >
            <Paintbrush class="w-4 h-4" />
            画笔
          </button>
          <button
            class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg font-medium text-sm transition-all"
            :class="cn(
              isEraser
                ? 'bg-rose-500 text-white shadow-md'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            )"
            @click="toggleEraser"
          >
            <Eraser class="w-4 h-4" />
            橡皮擦
          </button>
        </div>
      </div>

      <div class="border-t border-stone-100 pt-4 space-y-3">
        <div class="flex items-center justify-between cursor-pointer" @click="showPalette = !showPalette">
          <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">颜色</span>
          <div
            class="w-8 h-8 rounded-lg border-2 border-stone-300 shadow-inner transition-transform hover:scale-105"
            :style="{ backgroundColor: isEraser ? '#d6d3d1' : color }"
          />
        </div>
        <div v-show="showPalette" class="animate-in fade-in duration-200">
          <ColorPalette
            :palette-colors="paletteColors"
            :recent-colors="recentColors"
            :current-color="color"
            @select-color="handleColorSelect"
          />
        </div>
      </div>

      <div class="border-t border-stone-100 pt-4 space-y-2">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">预设画笔</span>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="(preset, index) in presets"
            :key="index"
            class="flex items-center gap-2 py-2 px-3 rounded-lg bg-stone-50 border border-stone-200 hover:border-amber-300 hover:bg-amber-50 transition-all text-left group"
            @click="handlePresetClick(preset)"
          >
            <div
              class="w-8 h-8 rounded-md flex-shrink-0 border border-stone-300"
              :style="{
                backgroundColor: preset.settings.color,
                opacity: preset.settings.opacity,
              }"
            />
            <div class="flex-1 min-w-0">
              <div class="text-sm font-medium text-stone-700 group-hover:text-amber-700 truncate">{{ preset.name }}</div>
              <div class="text-[10px] text-stone-400">
                {{ preset.settings.size }}px · {{ preset.settings.texture }}
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
input[type='range']::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #f59e0b;
  border: 3px solid #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: transform 0.15s;
}

input[type='range']::-webkit-slider-thumb:hover {
  transform: scale(1.1);
}

input[type='range']::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #f59e0b;
  border: 3px solid #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
  cursor: pointer;
}
</style>
