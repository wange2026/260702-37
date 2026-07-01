<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Eye, EyeOff, ChevronUp, ChevronDown, Pencil, Check, X, Image as ImageIcon } from 'lucide-vue-next'
import type { Layer } from '../../composables/useLayers'

const props = defineProps<{
  layer: Layer
  isActive: boolean
  isFirst: boolean
  isLast: boolean
}>()

const emit = defineEmits<{
  select: [id: string]
  toggleVisibility: [id: string]
  moveUp: [id: string]
  moveDown: [id: string]
  rename: [id: string, name: string]
}>()

const isEditing = ref(false)
const editName = ref('')
const thumbnailSrc = ref<string>('')
const thumbnailRef = ref<HTMLCanvasElement | null>(null)

const thumbnailOpacity = computed(() =>
  props.layer.visible ? props.layer.opacity : 0.3
)

const generateThumbnail = () => {
  if (!props.layer.canvas) return
  const src = props.layer.canvas
  const dst = thumbnailRef.value
  if (!dst) return
  const maxW = 48
  const maxH = 36
  const scale = Math.min(maxW / src.width, maxH / src.height)
  dst.width = Math.floor(src.width * scale)
  dst.height = Math.floor(src.height * scale)
  const ctx = dst.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, dst.width, dst.height)
  ctx.globalAlpha = props.layer.opacity
  ctx.drawImage(src, 0, 0, dst.width, dst.height)
  ctx.globalAlpha = 1
  thumbnailSrc.value = dst.toDataURL()
}

watch(
  () => [props.layer.canvas, props.layer.opacity, props.layer.id],
  () => {
    nextTick(generateThumbnail)
  },
  { immediate: true, deep: false }
)

const startEdit = () => {
  editName.value = props.layer.name
  isEditing.value = true
  nextTick(() => {
    const input = document.getElementById(`layer-name-${props.layer.id}`) as HTMLInputElement
    input?.focus()
    input?.select()
  })
}

const cancelEdit = () => {
  isEditing.value = false
  editName.value = ''
}

const confirmEdit = () => {
  const newName = editName.value.trim()
  if (newName && newName !== props.layer.name) {
    emit('rename', props.layer.id, newName)
  }
  isEditing.value = false
  editName.value = ''
}

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') confirmEdit()
  else if (e.key === 'Escape') cancelEdit()
}
</script>

<template>
  <div
    class="group relative flex items-center gap-2 p-2 rounded-lg border transition-all duration-200 cursor-pointer"
    :class="[
      isActive
        ? 'bg-ocher/15 border-ocher shadow-sm'
        : 'bg-white border-gray-200 hover:bg-beige/40 hover:border-gray-300',
      !layer.visible && 'opacity-60',
    ]"
    @click="emit('select', layer.id)"
  >
    <div
      class="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r transition-all duration-300"
      :class="isActive ? 'bg-ocher scale-100' : 'bg-transparent scale-0'"
    />

    <div
      class="relative flex-shrink-0 w-12 h-9 bg-gray-100 rounded overflow-hidden border border-gray-200"
      :style="{ opacity: thumbnailOpacity }"
    >
      <canvas ref="thumbnailRef" class="hidden" />
      <img
        v-if="thumbnailSrc"
        :src="thumbnailSrc"
        class="w-full h-full object-contain"
        alt=""
      />
      <div
        v-else
        class="w-full h-full flex items-center justify-center text-gray-400"
      >
        <ImageIcon class="w-5 h-5" />
      </div>
    </div>

    <div class="flex-1 min-w-0">
      <div v-if="!isEditing" class="flex items-center gap-1">
        <span
          class="text-sm font-medium truncate transition-colors"
          :class="isActive ? 'text-dark-brown' : 'text-gray-700'"
          :title="layer.name"
        >
          {{ layer.name }}
        </span>
        <button
          class="flex-shrink-0 p-1 rounded opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-gray-200"
          @click.stop="startEdit"
          title="重命名"
        >
          <Pencil class="w-3 h-3 text-gray-500" />
        </button>
      </div>
      <div v-else class="flex items-center gap-1" @click.stop>
        <input
          :id="`layer-name-${layer.id}`"
          v-model="editName"
          type="text"
          class="flex-1 min-w-0 px-2 py-0.5 text-sm rounded border border-ocher focus:outline-none focus:ring-1 focus:ring-ocher bg-white"
          @keydown="handleKeydown"
        />
        <button
          class="p-1 rounded hover:bg-green-100 transition-colors"
          @click="confirmEdit"
          title="确认"
        >
          <Check class="w-3.5 h-3.5 text-green-600" />
        </button>
        <button
          class="p-1 rounded hover:bg-red-100 transition-colors"
          @click="cancelEdit"
          title="取消"
        >
          <X class="w-3.5 h-3.5 text-red-500" />
        </button>
      </div>
      <div class="flex items-center gap-1 mt-0.5">
        <div class="flex-1 h-1 bg-gray-200 rounded-full overflow-hidden">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="isActive ? 'bg-ocher' : 'bg-gray-400'"
            :style="{ width: `${layer.opacity * 100}%` }"
          />
        </div>
        <span class="text-[10px] text-gray-400 flex-shrink-0 tabular-nums">
          {{ Math.round(layer.opacity * 100) }}%
        </span>
      </div>
    </div>

    <div class="flex flex-col items-center gap-0.5">
      <button
        class="p-1 rounded transition-all duration-200"
        :class="[
          isLast
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-500 hover:bg-gray-200 hover:text-dark-brown',
        ]"
        :disabled="isLast"
        @click.stop="emit('moveUp', layer.id)"
        title="上移"
      >
        <ChevronUp class="w-4 h-4" />
      </button>
      <button
        class="p-1 rounded transition-all duration-200"
        :class="[
          isFirst
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-500 hover:bg-gray-200 hover:text-dark-brown',
        ]"
        :disabled="isFirst"
        @click.stop="emit('moveDown', layer.id)"
        title="下移"
      >
        <ChevronDown class="w-4 h-4" />
      </button>
    </div>

    <button
      class="flex-shrink-0 p-1.5 rounded-lg transition-all duration-200"
      :class="[
        layer.visible
          ? 'bg-beige text-dark-brown hover:bg-ocher/20'
          : 'bg-gray-100 text-gray-400 hover:bg-gray-200',
      ]"
      @click.stop="emit('toggleVisibility', layer.id)"
      :title="layer.visible ? '隐藏图层' : '显示图层'"
    >
      <Eye v-if="layer.visible" class="w-4 h-4" />
      <EyeOff v-else class="w-4 h-4" />
    </button>
  </div>
</template>
