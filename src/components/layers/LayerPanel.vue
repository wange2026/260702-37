<script setup lang="ts">
import { computed } from 'vue'
import {
  Plus,
  Trash2,
  Merge,
  Copy,
  Layers,
  ChevronUp,
  ChevronDown,
} from 'lucide-vue-next'
import LayerItem from './LayerItem.vue'
import type { Layer } from '../../composables/useLayers'

const props = defineProps<{
  layers: Layer[]
  activeLayerId: string | null
}>()

const emit = defineEmits<{
  addLayer: []
  removeLayer: [id: string]
  duplicateLayer: [id: string]
  mergeDown: [id: string]
  mergeAll: []
  selectLayer: [id: string]
  toggleVisibility: [id: string]
  moveLayerUp: [id: string]
  moveLayerDown: [id: string]
  renameLayer: [id: string, name: string]
  moveActiveUp: []
  moveActiveDown: []
}>()

const activeLayer = computed(() =>
  props.layers.find((l) => l.id === props.activeLayerId)
)

const activeIndex = computed(() =>
  props.layers.findIndex((l) => l.id === props.activeLayerId)
)

const canMergeDown = computed(() => activeIndex.value > 0)

const visibleCount = computed(() =>
  props.layers.filter((l) => l.visible).length
)

const canMergeAll = computed(() => visibleCount.value >= 2)

const canRemove = computed(() => props.layers.length > 1)

const reversedLayers = computed(() => [...props.layers].reverse())
</script>

<template>
  <div class="flex flex-col h-full bg-gradient-to-b from-beige/30 to-white rounded-2xl shadow-lg border border-beige overflow-hidden">
    <div class="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-ocher/10 to-beige border-b border-beige">
      <div class="flex items-center gap-2">
        <div class="p-1.5 rounded-lg bg-ocher/20">
          <Layers class="w-4 h-4 text-ocher" />
        </div>
        <div>
          <h3 class="text-sm font-bold text-dark-brown">图层管理</h3>
          <p class="text-[10px] text-gray-500">
            共 {{ layers.length }} 个图层 · {{ visibleCount }} 可见
          </p>
        </div>
      </div>
      <div class="flex items-center gap-1">
        <button
          class="p-1.5 rounded-lg transition-all duration-200"
          :class="[
            activeIndex && activeIndex < layers.length - 1
              ? 'text-gray-600 hover:bg-white hover:shadow-sm'
              : 'text-gray-300 cursor-not-allowed',
          ]"
          :disabled="!activeIndex || activeIndex >= layers.length - 1"
          @click="emit('moveActiveUp')"
          title="当前图层上移"
        >
          <ChevronUp class="w-4 h-4" />
        </button>
        <button
          class="p-1.5 rounded-lg transition-all duration-200"
          :class="[
            activeIndex > 0
              ? 'text-gray-600 hover:bg-white hover:shadow-sm'
              : 'text-gray-300 cursor-not-allowed',
          ]"
          :disabled="activeIndex <= 0"
          @click="emit('moveActiveDown')"
          title="当前图层下移"
        >
          <ChevronDown class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="flex items-center gap-1.5 px-3 py-2 bg-white/50 border-b border-beige/50 flex-wrap">
      <button
        class="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-ocher to-sunset-orange text-white text-xs font-medium shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
        @click="emit('addLayer')"
        title="新建图层"
      >
        <Plus class="w-3.5 h-3.5" />
        <span>新建</span>
      </button>
      <button
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
        :class="[
          canRemove
            ? 'bg-white text-sunset-orange border border-sunset-orange/30 hover:bg-sunset-orange/10 hover:border-sunset-orange/50'
            : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed',
        ]"
        :disabled="!canRemove"
        @click="activeLayerId && emit('removeLayer', activeLayerId)"
        title="删除当前图层"
      >
        <Trash2 class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">删除</span>
      </button>
      <button
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-lake-blue border border-lake-blue/30 text-xs font-medium hover:bg-lake-blue/10 hover:border-lake-blue/50 transition-all duration-200"
        @click="activeLayerId && emit('duplicateLayer', activeLayerId)"
        title="复制当前图层"
      >
        <Copy class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">复制</span>
      </button>
      <button
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
        :class="[
          canMergeDown
            ? 'bg-white text-forest-green border border-forest-green/30 hover:bg-forest-green/10 hover:border-forest-green/50'
            : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed',
        ]"
        :disabled="!canMergeDown"
        @click="activeLayerId && emit('mergeDown', activeLayerId)"
        title="向下合并一层"
      >
        <Merge class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">合并</span>
      </button>
      <button
        v-if="canMergeAll"
        class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-forest-green/90 to-forest-green text-white text-xs font-medium shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ml-auto"
        @click="emit('mergeAll')"
        title="合并所有可见图层"
      >
        <Merge class="w-3.5 h-3.5" />
        <span>全部合并</span>
      </button>
    </div>

    <div class="flex-1 overflow-y-auto p-3 space-y-2">
      <TransitionGroup name="layer-list">
        <LayerItem
          v-for="(layer, index) in reversedLayers"
          :key="layer.id"
          :layer="layer"
          :is-active="layer.id === activeLayerId"
          :is-first="index === reversedLayers.length - 1"
          :is-last="index === 0"
          @select="emit('selectLayer', $event)"
          @toggle-visibility="emit('toggleVisibility', $event)"
          @move-up="emit('moveLayerUp', $event)"
          @move-down="emit('moveLayerDown', $event)"
          @rename="(id, name) => emit('renameLayer', id, name)"
        />
      </TransitionGroup>

      <div
        v-if="layers.length === 0"
        class="flex flex-col items-center justify-center h-full text-gray-400 py-12"
      >
        <Layers class="w-12 h-12 mb-3 opacity-30" />
        <p class="text-sm">暂无图层</p>
        <p class="text-xs mt-1">点击上方"新建"按钮创建</p>
      </div>
    </div>

    <div
      v-if="activeLayer"
      class="px-4 py-2.5 bg-gradient-to-r from-beige/50 to-white border-t border-beige"
    >
      <div class="flex items-center justify-between text-xs">
        <div class="flex items-center gap-1.5 text-gray-600 truncate">
          <span class="w-2 h-2 rounded-full bg-ocher flex-shrink-0 animate-pulse" />
          <span class="truncate font-medium">当前：{{ activeLayer.name }}</span>
        </div>
        <div class="flex items-center gap-2 text-gray-500 tabular-nums flex-shrink-0">
          <span>{{ activeIndex + 1 }}/{{ layers.length }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.layer-list-move,
.layer-list-enter-active,
.layer-list-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.layer-list-enter-from {
  opacity: 0;
  transform: translateX(30px);
}

.layer-list-leave-active {
  position: absolute;
  width: calc(100% - 1.5rem);
}

.layer-list-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}
</style>
