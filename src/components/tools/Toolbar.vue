<script setup lang="ts">
import { ref } from 'vue'
import {
  Undo2,
  Redo2,
  Trash2,
  Save,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gem,
  Download,
  Plus,
} from 'lucide-vue-next'
import type { Stone } from '@/composables/useStone'
import { cn } from '@/lib/utils'

const props = defineProps<{
  stones: Stone[]
  selectedStoneId: string | undefined
  canUndo: boolean
  canRedo: boolean
}>()

const emit = defineEmits<{
  (e: 'selectStone', id: string): void
  (e: 'prevStone'): void
  (e: 'nextStone'): void
  (e: 'addStone'): void
  (e: 'undo'): void
  (e: 'redo'): void
  (e: 'clear'): void
  (e: 'save'): void
  (e: 'export'): void
}>()

const isDropdownOpen = ref(false)

const selectedStone = () => props.stones.find((s) => s.id === props.selectedStoneId)

const toggleDropdown = () => {
  isDropdownOpen.value = !isDropdownOpen.value
}

const handleSelectStone = (id: string) => {
  emit('selectStone', id)
  isDropdownOpen.value = false
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    isDropdownOpen.value = false
  }
}

const getShapeLabel = (shape: Stone['shape']) => {
  const map: Record<Stone['shape'], string> = {
    oval: '椭圆',
    round: '圆形',
    irregular: '不规则',
    heart: '心形',
    rectangle: '方形',
  }
  return map[shape] || shape
}
</script>

<template>
  <header
    class="h-16 bg-white border-b border-stone-200 flex items-center px-4 gap-4 shadow-sm"
    @keydown="handleKeydown"
  >
    <div class="flex items-center gap-2 pr-4 border-r border-stone-200">
      <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
        <Gem class="w-5 h-5 text-white" />
      </div>
      <div>
        <h1 class="text-lg font-bold text-stone-800 leading-tight">石头画创作</h1>
        <p class="text-[11px] text-stone-500">Stone Art Studio</p>
      </div>
    </div>

    <div class="relative">
      <div class="flex items-center gap-2">
        <button
          class="p-2 rounded-lg hover:bg-stone-100 text-stone-500 hover:text-stone-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          :disabled="stones.length <= 1"
          @click="emit('prevStone')"
          title="上一块石头"
        >
          <ChevronLeft class="w-5 h-5" />
        </button>

        <div class="relative">
          <button
            class="flex items-center gap-2 px-4 py-2 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg transition-colors min-w-[200px]"
            @click="toggleDropdown"
          >
            <div
              class="w-8 h-8 rounded-md border-2 border-stone-300 shadow-inner flex-shrink-0"
              :style="{ backgroundColor: selectedStone()?.baseColor || '#ccc' }"
            />
            <div class="flex-1 text-left min-w-0">
              <div class="text-sm font-medium text-stone-800 truncate">
                {{ selectedStone()?.name || '选择石头' }}
              </div>
              <div class="text-[11px] text-stone-500">
                {{ selectedStone() ? `${getShapeLabel(selectedStone()!.shape)} · ${selectedStone()!.width}×${selectedStone()!.height}` : '请选择' }}
              </div>
            </div>
            <ChevronDown
              class="w-4 h-4 text-stone-400 transition-transform flex-shrink-0"
              :class="{ 'rotate-180': isDropdownOpen }"
            />
          </button>

          <div
            v-if="isDropdownOpen"
            class="absolute top-full left-0 mt-2 w-[320px] bg-white rounded-xl shadow-xl border border-stone-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150"
          >
            <div class="max-h-80 overflow-y-auto p-2">
              <button
                v-for="stone in stones"
                :key="stone.id"
                class="w-full flex items-center gap-3 p-3 rounded-lg transition-all"
                :class="cn(
                  stone.id === selectedStoneId
                    ? 'bg-amber-50 border border-amber-200'
                    : 'hover:bg-stone-50 border border-transparent'
                )"
                @click="handleSelectStone(stone.id)"
              >
                <div
                  class="w-12 h-12 rounded-lg border-2 flex-shrink-0"
                  :class="stone.id === selectedStoneId ? 'border-amber-400' : 'border-stone-300'"
                  :style="{ backgroundColor: stone.baseColor }"
                />
                <div class="flex-1 text-left min-w-0">
                  <div class="text-sm font-semibold text-stone-800">{{ stone.name }}</div>
                  <div class="text-xs text-stone-500 flex items-center gap-2">
                    <span>{{ getShapeLabel(stone.shape) }}</span>
                    <span class="text-stone-300">·</span>
                    <span class="font-mono">{{ stone.width }}×{{ stone.height }}</span>
                  </div>
                </div>
                <div
                  v-if="stone.id === selectedStoneId"
                  class="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center flex-shrink-0"
                >
                  <svg class="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
              </button>
            </div>
            <div class="border-t border-stone-100 p-2 bg-stone-50/50">
              <button
                class="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white border border-dashed border-stone-300 hover:border-amber-400 hover:bg-amber-50 text-stone-600 hover:text-amber-700 text-sm font-medium transition-all"
                @click="emit('addStone')"
              >
                <Plus class="w-4 h-4" />
                添加随机石头
              </button>
            </div>
          </div>
        </div>

        <button
          class="p-2 rounded-lg hover:bg-stone-100 text-stone-500 hover:text-stone-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          :disabled="stones.length <= 1"
          @click="emit('nextStone')"
          title="下一块石头"
        >
          <ChevronRight class="w-5 h-5" />
        </button>
      </div>
    </div>

    <div class="flex-1" />

    <div class="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
      <button
        class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        :class="canUndo ? 'text-stone-700 hover:bg-white hover:shadow-sm' : 'text-stone-400'"
        :disabled="!canUndo"
        @click="emit('undo')"
        title="撤销 (Ctrl+Z)"
      >
        <Undo2 class="w-4 h-4" />
        <span class="hidden sm:inline">撤销</span>
      </button>
      <button
        class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        :class="canRedo ? 'text-stone-700 hover:bg-white hover:shadow-sm' : 'text-stone-400'"
        :disabled="!canRedo"
        @click="emit('redo')"
        title="重做 (Ctrl+Y)"
      >
        <Redo2 class="w-4 h-4" />
        <span class="hidden sm:inline">重做</span>
      </button>
    </div>

    <div class="h-8 w-px bg-stone-200" />

    <button
      class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
      @click="emit('clear')"
      title="清空画布"
    >
      <Trash2 class="w-4 h-4" />
      <span class="hidden sm:inline">清空</span>
    </button>

    <button
      class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-800 transition-colors"
      @click="emit('export')"
      title="导出图片"
    >
      <Download class="w-4 h-4" />
      <span class="hidden sm:inline">导出</span>
    </button>

    <button
      class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md hover:shadow-lg hover:from-amber-600 hover:to-orange-600 transition-all"
      @click="emit('save')"
      title="保存作品"
    >
      <Save class="w-4 h-4" />
      <span>保存</span>
    </button>
  </header>
</template>
