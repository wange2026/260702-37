<script setup lang="ts">
import { computed } from 'vue'
import {
  Award,
  Sparkles,
  Loader2,
  Palette,
  Layers,
  Brush,
  CheckCircle2,
} from 'lucide-vue-next'

const props = defineProps<{
  progress: number
  isScoring: boolean
  layerCount: number
  colorCount: number
  textureCount: number
  hasActiveWork: boolean
}>()

const emit = defineEmits<{
  score: []
}>()

const progressPercent = computed(() => Math.min(Math.max(props.progress * 100, 0), 100))

const progressLabel = computed(() => {
  const p = progressPercent.value
  if (p < 20) return '开始创作吧'
  if (p < 40) return '初见雏形'
  if (p < 60) return '逐渐成型'
  if (p < 80) return '接近完成'
  if (p < 95) return '即将大功告成'
  return '完美收官'
})

const progressColor = computed(() => {
  const p = progressPercent.value
  if (p < 40) return 'from-lake-blue to-lavender-purple'
  if (p < 70) return 'from-lavender-purple to-sunset-orange'
  if (p < 90) return 'from-sunset-orange to-forest-green'
  return 'from-forest-green to-ocher'
})

const milestones = computed(() => [
  { label: '创建图层', done: props.layerCount >= 1, icon: Layers },
  { label: '使用颜色', done: props.colorCount >= 2, icon: Palette },
  { label: '添加纹理', done: props.textureCount >= 1, icon: Brush },
  { label: '完成创作', done: progressPercent.value >= 80, icon: CheckCircle2 },
])
</script>

<template>
  <div class="bg-white/90 backdrop-blur-sm border-t border-beige shadow-[0_-4px_20px_rgba(139,69,19,0.08)]">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 py-4">
      <div class="flex flex-col lg:flex-row lg:items-center gap-4">
        <div class="flex-1 space-y-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="p-1.5 rounded-lg bg-gradient-to-br from-sunset-orange/20 to-ocher/20">
                <Sparkles class="w-4 h-4 text-sunset-orange" />
              </div>
              <div>
                <h4 class="text-sm font-bold text-dark-brown flex items-center gap-1.5">
                  创作完成度
                  <span
                    class="text-xs font-normal px-2 py-0.5 rounded-full transition-colors duration-300"
                    :class="{
                      'bg-lake-blue/10 text-lake-blue': progressPercent < 40,
                      'bg-lavender-purple/10 text-lavender-purple': progressPercent >= 40 && progressPercent < 70,
                      'bg-sunset-orange/10 text-sunset-orange': progressPercent >= 70 && progressPercent < 90,
                      'bg-forest-green/10 text-forest-green': progressPercent >= 90,
                    }"
                  >
                    {{ progressLabel }}
                  </span>
                </h4>
                <p class="text-[11px] text-gray-500 mt-0.5">
                  完成度越高，评分结果越准确
                </p>
              </div>
            </div>
            <div class="flex items-baseline gap-1">
              <span
                class="text-2xl font-black tabular-nums transition-all duration-500"
                :class="{
                  'text-gray-400': progressPercent < 40,
                  'text-lavender-purple': progressPercent >= 40 && progressPercent < 70,
                  'text-sunset-orange': progressPercent >= 70 && progressPercent < 90,
                  'text-forest-green': progressPercent >= 90,
                }"
              >
                {{ Math.round(progressPercent) }}
              </span>
              <span class="text-sm font-medium text-gray-400">%</span>
            </div>
          </div>

          <div class="relative h-3 bg-beige/60 rounded-full overflow-hidden shadow-inner">
            <div
              class="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out bg-gradient-to-r"
              :class="progressColor"
              :style="{ width: `${progressPercent}%` }"
            >
              <div class="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />
              <div
                v-if="progressPercent > 5 && progressPercent < 100"
                class="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white/50 to-transparent animate-pulse"
              />
            </div>
            <div class="absolute inset-0 flex items-center px-1">
              <div
                v-for="(m, i) in milestones"
                :key="i"
                class="flex-1 flex items-center justify-start last:justify-end"
                :style="{ marginLeft: i === 0 ? '-2px' : '0', marginRight: i === milestones.length - 1 ? '-2px' : '0' }"
              >
                <div
                  class="w-2.5 h-2.5 rounded-full border-2 transition-all duration-300"
                  :class="[
                    m.done
                      ? 'bg-white border-forest-green shadow-[0_0_0_2px_rgba(46,125,50,0.2)]'
                      : 'bg-white/80 border-gray-300',
                  ]"
                >
                  <component
                    v-if="m.done"
                    :is="m.icon"
                    class="w-full h-full p-0.5 text-forest-green -translate-y-[1px]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="hidden sm:flex items-center justify-between gap-2">
            <div
              v-for="(m, i) in milestones"
              :key="i"
              class="flex items-center gap-1.5 text-[11px] transition-colors duration-300"
              :class="m.done ? 'text-forest-green font-medium' : 'text-gray-400'"
            >
              <component :is="m.icon" class="w-3 h-3" />
              <span>{{ m.label }}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3 lg:border-l lg:border-beige lg:pl-6">
          <div class="hidden md:grid grid-cols-3 gap-3 text-center">
            <div class="px-2 py-1.5 rounded-lg bg-beige/40">
              <div class="text-lg font-bold text-ocher tabular-nums">{{ layerCount }}</div>
              <div class="text-[10px] text-gray-500">图层</div>
            </div>
            <div class="px-2 py-1.5 rounded-lg bg-beige/40">
              <div class="text-lg font-bold text-lake-blue tabular-nums">{{ colorCount }}</div>
              <div class="text-[10px] text-gray-500">颜色</div>
            </div>
            <div class="px-2 py-1.5 rounded-lg bg-beige/40">
              <div class="text-lg font-bold text-lavender-purple tabular-nums">{{ textureCount }}</div>
              <div class="text-[10px] text-gray-500">纹理</div>
            </div>
          </div>

          <button
            class="group relative flex items-center gap-2 px-6 py-3 rounded-xl text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-lg"
            :class="[
              isScoring
                ? 'bg-gradient-to-r from-gray-400 to-gray-500'
                : progressPercent >= 60
                  ? 'bg-gradient-to-r from-sunset-orange via-ocher to-dark-brown'
                  : 'bg-gradient-to-r from-lake-blue to-lavender-purple',
            ]"
            :disabled="isScoring || !hasActiveWork"
            @click="emit('score')"
          >
            <div
              class="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"
            />
            <Loader2
              v-if="isScoring"
              class="w-5 h-5 animate-spin relative z-10"
            />
            <Award
              v-else
              class="w-5 h-5 relative z-10 transition-transform duration-300 group-hover:rotate-12"
            />
            <span class="relative z-10">
              {{ isScoring ? '正在评分...' : progressPercent >= 60 ? '立即评分' : '提前评分' }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
