<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  Star,
  Download,
  Copy,
  RefreshCw,
  X,
  Sparkles,
  Lightbulb,
  Palette,
  LayoutGrid,
  Check,
  Share2,
} from 'lucide-vue-next'
import type { ScoreResult } from '../../composables/useScore'

const props = defineProps<{
  show: boolean
  score: ScoreResult | null
  animProgress: {
    total: number
    creativity: number
    colorHarmony: number
    coverage: number
  }
  displayComment: string
  typewriterRunning: boolean
  stars: number
  levelLabel: string
  previewImage?: string
}>()

const emit = defineEmits<{
  close: []
  download: []
  copy: []
  recreate: []
  share: []
  skipTypewriter: []
}>()

const copySuccess = ref(false)
const downloadHover = ref(false)
const starAnimated = ref<boolean[]>([false, false, false, false, false])

const scoreColor = computed(() => {
  if (!props.score) return 'from-gray-400 to-gray-500'
  const t = props.score.total
  if (t >= 90) return 'from-yellow-400 via-amber-500 to-orange-500'
  if (t >= 75) return 'from-forest-green via-emerald-500 to-teal-500'
  if (t >= 60) return 'from-lake-blue via-blue-500 to-indigo-500'
  if (t >= 40) return 'from-lavender-purple via-purple-500 to-pink-500'
  return 'from-gray-400 via-slate-500 to-gray-600'
})

const scoreRingColor = computed(() => {
  if (!props.score) return '#9CA3AF'
  const t = props.score.total
  if (t >= 90) return '#F59E0B'
  if (t >= 75) return '#2E7D32'
  if (t >= 60) return '#0277BD'
  if (t >= 40) return '#6A1B9A'
  return '#6B7280'
})

const levelBadgeClass = computed(() => {
  if (!props.score) return 'bg-gray-100 text-gray-600'
  const t = props.score.total
  if (t >= 90) return 'bg-gradient-to-r from-yellow-100 to-amber-100 text-amber-700 border-amber-200'
  if (t >= 75) return 'bg-gradient-to-r from-green-100 to-emerald-100 text-emerald-700 border-emerald-200'
  if (t >= 60) return 'bg-gradient-to-r from-blue-100 to-indigo-100 text-indigo-700 border-indigo-200'
  if (t >= 40) return 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border-purple-200'
  return 'bg-gradient-to-r from-gray-100 to-slate-100 text-slate-600 border-slate-200'
})

const dimensions = computed(() => [
  {
    key: 'creativity',
    label: '创意性',
    value: props.animProgress.creativity,
    target: props.score?.creativity ?? 0,
    icon: Lightbulb,
    color: 'from-lavender-purple to-pink-500',
    description: '图层丰富度与想象力',
  },
  {
    key: 'colorHarmony',
    label: '色彩和谐度',
    value: props.animProgress.colorHarmony,
    target: props.score?.colorHarmony ?? 0,
    icon: Palette,
    color: 'from-sunset-orange to-ocher',
    description: '颜色搭配的协调性',
  },
  {
    key: 'coverage',
    label: '覆盖完整度',
    value: props.animProgress.coverage,
    target: props.score?.coverage ?? 0,
    icon: LayoutGrid,
    color: 'from-lake-blue to-forest-green',
    description: '画面填充与饱满度',
  },
])

const circumference = 2 * Math.PI * 54
const progressOffset = computed(() => {
  const percent = props.animProgress.total / 100
  return circumference * (1 - percent)
})

watch(
  () => props.show,
  (val) => {
    if (val) {
      starAnimated.value = [false, false, false, false, false]
      copySuccess.value = false
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          starAnimated.value[i] = true
        }, 400 + i * 120)
      }
    }
  }
)

const handleCopy = async () => {
  emit('copy')
  copySuccess.value = true
  setTimeout(() => {
    copySuccess.value = false
  }, 2000)
}

const handleBackdropClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) {
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="show"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        @click="handleBackdropClick"
      >
        <div class="absolute inset-0 bg-dark-brown/60 backdrop-blur-sm" />

        <div
          class="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden transform"
        >
          <div
            class="absolute inset-0 bg-gradient-to-br opacity-[0.08] pointer-events-none"
            :class="scoreColor"
          />

          <div
            class="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b pointer-events-none opacity-40"
            :class="scoreColor"
          />

          <button
            class="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 backdrop-blur-sm text-gray-500 hover:text-dark-brown hover:bg-white shadow-sm transition-all duration-200 hover:scale-110"
            @click="emit('close')"
          >
            <X class="w-5 h-5" />
          </button>

          <div class="relative z-10 px-6 pt-8 pb-4 text-center">
            <div
              class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-4 animate-[fadeInDown_0.5s_ease]"
              :class="levelBadgeClass"
            >
              <Sparkles class="w-3.5 h-3.5" />
              {{ levelLabel || '—' }}
            </div>

            <div class="flex justify-center mb-4">
              <div class="relative">
                <svg class="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    fill="none"
                    stroke="#F5E6D3"
                    stroke-width="10"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    fill="none"
                    :stroke="scoreRingColor"
                    stroke-width="10"
                    stroke-linecap="round"
                    :stroke-dasharray="circumference"
                    :stroke-dashoffset="progressOffset"
                    class="transition-all duration-1000 ease-out"
                    :style="{ filter: `drop-shadow(0 0 6px ${scoreRingColor}40)` }"
                  />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    class="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-b tabular-nums"
                    :class="scoreColor"
                  >
                    {{ animProgress.total }}
                  </span>
                  <span class="text-xs font-medium text-gray-500 -mt-1">总分</span>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-center gap-1.5 mb-6">
              <template v-for="i in 5" :key="i">
                <Star
                  class="w-7 h-7 transition-all duration-500"
                  :class="[
                    i <= stars
                      ? 'text-amber-400 scale-100 drop-shadow-[0_0_4px_rgba(251,191,36,0.5)]'
                      : 'text-gray-200 scale-90',
                    starAnimated[i - 1] && i <= stars
                      ? 'animate-[starPop_0.4s_ease]'
                      : '',
                  ]"
                  :fill="i <= stars ? 'currentColor' : 'none'"
                />
              </template>
            </div>
          </div>

          <div class="relative z-10 px-6 pb-6 space-y-4">
            <div class="grid grid-cols-3 gap-3">
              <div
                v-for="(dim, idx) in dimensions"
                :key="dim.key"
                class="p-3 rounded-2xl bg-gradient-to-br from-beige/40 to-white border border-beige/60 shadow-sm"
                :style="{ animationDelay: `${200 + idx * 100}ms` }"
              >
                <div class="flex items-center gap-1.5 mb-2">
                  <div
                    class="p-1 rounded-lg bg-gradient-to-br text-white"
                    :class="dim.color"
                  >
                    <component :is="dim.icon" class="w-3.5 h-3.5" />
                  </div>
                  <span class="text-[11px] font-bold text-gray-700 truncate">
                    {{ dim.label }}
                  </span>
                </div>
                <div class="flex items-baseline gap-0.5 mb-1.5">
                  <span
                    class="text-xl font-black tabular-nums bg-clip-text text-transparent bg-gradient-to-r"
                    :class="dim.color"
                  >
                    {{ dim.value }}
                  </span>
                  <span class="text-[10px] text-gray-400">/100</span>
                </div>
                <div class="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out"
                    :class="dim.color"
                    :style="{ width: `${dim.value}%` }"
                  />
                </div>
                <p class="text-[9px] text-gray-400 mt-1.5 leading-tight">
                  {{ dim.description }}
                </p>
              </div>
            </div>

            <div
              class="relative p-4 rounded-2xl border overflow-hidden"
              :class="levelBadgeClass"
            >
              <div class="absolute top-2 right-2 opacity-20">
                <Lightbulb class="w-8 h-8" />
              </div>
              <div class="relative">
                <div class="flex items-center gap-1.5 mb-2">
                  <Sparkles class="w-4 h-4" />
                  <span class="text-xs font-bold">AI 评语</span>
                </div>
                <p
                  class="text-sm leading-relaxed font-medium min-h-[3em]"
                  @click="typewriterRunning && emit('skipTypewriter')"
                >
                  {{ displayComment }}
                  <span
                    v-if="typewriterRunning"
                    class="inline-block w-0.5 h-4 ml-0.5 bg-current align-middle animate-pulse"
                  />
                </p>
                <p
                  v-if="typewriterRunning"
                  class="text-[10px] text-gray-500 mt-1.5 opacity-60"
                >
                  点击跳过打字机效果
                </p>
              </div>
            </div>

            <div class="flex items-stretch gap-2 pt-1">
              <button
                class="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 bg-gradient-to-r from-lake-blue to-forest-green text-white"
                :class="{ 'ring-2 ring-forest-green ring-offset-2': downloadHover }"
                @mouseenter="downloadHover = true"
                @mouseleave="downloadHover = false"
                @click="emit('download')"
              >
                <Download class="w-4.5 h-4.5" />
                <span>下载作品</span>
              </button>

              <button
                class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm border-2 transition-all duration-200"
                :class="[
                  copySuccess
                    ? 'bg-forest-green text-white border-forest-green'
                    : 'bg-white text-dark-brown border-beige hover:border-ocher hover:bg-beige/40 hover:shadow-sm',
                ]"
                @click="handleCopy"
              >
                <Check v-if="copySuccess" class="w-4.5 h-4.5" />
                <Copy v-else class="w-4.5 h-4.5" />
                <span class="whitespace-nowrap">{{ copySuccess ? '已复制' : '复制评语' }}</span>
              </button>

              <button
                class="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 bg-gradient-to-r from-sunset-orange to-ocher text-white"
                @click="emit('recreate')"
              >
                <RefreshCw class="w-4.5 h-4.5 transition-transform duration-300 hover:rotate-180" />
                <span>重新创作</span>
              </button>
            </div>

            <button
              class="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-gray-500 hover:text-dark-brown hover:bg-beige/50 transition-all duration-200"
              @click="emit('share')"
            >
              <Share2 class="w-4 h-4" />
              <span>分享给朋友</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from > div:last-child,
.modal-leave-to > div:last-child {
  transform: scale(0.9) translateY(20px);
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes starPop {
  0% {
    transform: scale(0.5) rotate(-15deg);
    opacity: 0;
  }
  60% {
    transform: scale(1.3) rotate(10deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}
</style>
