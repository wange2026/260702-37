<script setup lang="ts">
import { ref } from 'vue'
import { Pipette, RotateCcw } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = defineProps<{
  paletteColors: string[]
  recentColors: string[]
  currentColor: string
}>()

const emit = defineEmits<{
  (e: 'selectColor', color: string): void
}>()

const colorPickerRef = ref<HTMLInputElement | null>(null)
const isEyeDropperActive = ref(false)

const openColorPicker = () => {
  colorPickerRef.value?.click()
}

const handleColorPickerChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target?.value) {
    emit('selectColor', target.value)
  }
}

const selectPresetColor = (color: string) => {
  emit('selectColor', color)
}

const selectRecentColor = (color: string) => {
  emit('selectColor', color)
}
</script>

<template>
  <div class="space-y-4">
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">调色板</span>
        <div class="flex items-center gap-1">
          <button
            class="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 hover:text-stone-700 transition-colors"
            :class="{ 'bg-amber-50 text-amber-600': isEyeDropperActive }"
            title="取色器"
          >
            <Pipette class="w-4 h-4" />
          </button>
        </div>
      </div>

      <div class="grid grid-cols-5 gap-1.5">
        <button
          v-for="color in paletteColors"
          :key="color"
          class="w-full aspect-square rounded-md border-2 transition-all duration-150 hover:scale-110 hover:shadow-md"
          :class="cn(
            color === currentColor
              ? 'border-amber-500 ring-2 ring-amber-200 scale-110'
              : 'border-stone-200 hover:border-stone-400'
          )"
          :style="{ backgroundColor: color }"
          @click="selectPresetColor(color)"
          :title="color"
        />
      </div>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">最近使用</span>
        <button
          v-if="recentColors.length > 0"
          class="p-1 rounded hover:bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors"
          title="清空最近颜色"
        >
          <RotateCcw class="w-3 h-3" />
        </button>
      </div>

      <div class="flex gap-1.5 flex-wrap">
        <button
          v-for="color in recentColors"
          :key="'recent-' + color"
          class="w-7 h-7 rounded-md border-2 transition-all duration-150 hover:scale-110"
          :class="cn(
            color === currentColor
              ? 'border-amber-500 ring-2 ring-amber-200 scale-110'
              : 'border-stone-200 hover:border-stone-400'
          )"
          :style="{ backgroundColor: color }"
          @click="selectRecentColor(color)"
          :title="color"
        />
        <div
          v-if="recentColors.length === 0"
          class="text-xs text-stone-400 italic py-1"
        >
          暂无记录
        </div>
      </div>
    </div>

    <div class="space-y-2">
      <span class="text-xs font-medium text-stone-600 uppercase tracking-wider">自定义颜色</span>
      <div class="flex items-center gap-2">
        <button
          class="flex-1 h-10 rounded-lg border-2 border-stone-200 hover:border-stone-400 transition-colors flex items-center justify-between px-3"
          @click="openColorPicker"
        >
          <div class="flex items-center gap-2">
            <div
              class="w-6 h-6 rounded-md border border-stone-300 shadow-inner"
              :style="{ backgroundColor: currentColor }"
            />
            <span class="text-sm font-mono text-stone-600">{{ currentColor.toUpperCase() }}</span>
          </div>
          <Pipette class="w-4 h-4 text-stone-400" />
        </button>
        <input
          ref="colorPickerRef"
          type="color"
          :value="currentColor"
          class="sr-only"
          @input="handleColorPickerChange"
        />
      </div>
    </div>
  </div>
</template>
