import { ref, computed, reactive } from 'vue'

export interface ScoreResult {
  total: number
  creativity: number
  colorHarmony: number
  coverage: number
  comment: string
}

export interface ScoringInput {
  layerCount: number
  colors: string[]
  textures: string[]
  coverageRatio: number
  stoneShape: string
}

const COMMENT_TEMPLATES = {
  excellent: [
    '太棒了！这是一件大师级的作品！',
    '不可思议！你的艺术天赋令人惊叹！',
    '完美之作！充满了创意与情感！',
    '这绝对是展览级别的作品！',
  ],
  great: [
    '非常出色！你的创作充满个性！',
    '太精彩了！色彩搭配非常和谐！',
    '优秀的作品！细节处理得很棒！',
    '真不错！你的石头画很有感觉！',
  ],
  good: [
    '不错的作品！继续加油！',
    '挺好的！可以再多一些细节！',
    '已经很棒了！尝试更多颜色吧！',
    '有创意！再深入一些会更好！',
  ],
  average: [
    '还不错，继续练习吧！',
    '有进步空间，多多尝试！',
    '基础不错，可以丰富一下内容！',
    '继续努力，你会更棒的！',
  ],
  needsWork: [
    '刚开始，勇敢尝试更多吧！',
    '不要担心，多画几次就好了！',
    '每一次创作都是进步！',
    '慢慢来，享受创作的过程！',
  ],
}

const getRandomComment = (level: keyof typeof COMMENT_TEMPLATES): string => {
  const templates = COMMENT_TEMPLATES[level]
  return templates[Math.floor(Math.random() * templates.length)]
}

const getScoreLevel = (total: number): keyof typeof COMMENT_TEMPLATES => {
  if (total >= 90) return 'excellent'
  if (total >= 75) return 'great'
  if (total >= 60) return 'good'
  if (total >= 40) return 'average'
  return 'needsWork'
}

const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}

const rgbToHsl = (r: number, g: number, b: number): { h: number; s: number; l: number } => {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 }
}

const calculateColorHarmony = (colors: string[]): number => {
  if (colors.length === 0) return 0
  if (colors.length === 1) return 60

  const hslColors = colors
    .map(hexToRgb)
    .filter((c): c is { r: number; g: number; b: number } => c !== null)
    .map((c) => rgbToHsl(c.r, c.g, c.b))

  if (hslColors.length < 2) return 60

  const hues = hslColors.map((c) => c.h)
  const hueMean = hues.reduce((a, b) => a + b, 0) / hues.length

  let hueVariance = 0
  for (const hue of hues) {
    const diff = Math.abs(hue - hueMean)
    const normalizedDiff = Math.min(diff, 360 - diff)
    hueVariance += normalizedDiff * normalizedDiff
  }
  hueVariance = Math.sqrt(hueVariance / hues.length)

  let harmonyScore: number
  if (hueVariance < 20) {
    harmonyScore = 70 + (20 - hueVariance) * 1.5
  } else if (hueVariance < 60) {
    harmonyScore = 85 - (hueVariance - 20) * 0.375
  } else if (hueVariance < 120) {
    harmonyScore = 70 + (hueVariance - 60) * 0.25
  } else if (hueVariance < 180) {
    harmonyScore = 85 - (hueVariance - 120) * 0.25
  } else {
    harmonyScore = 70
  }

  const saturationVariance = hslColors.reduce((acc, c) => acc + c.s, 0) / hslColors.length
  if (saturationVariance < 20) {
    harmonyScore -= 10
  }

  const lightnessValues = hslColors.map((c) => c.l)
  const hasDark = lightnessValues.some((l) => l < 40)
  const hasLight = lightnessValues.some((l) => l > 60)
  if (hasDark && hasLight) {
    harmonyScore += 5
  }

  return Math.min(100, Math.max(0, Math.round(harmonyScore)))
}

const calculateCreativity = (layerCount: number, colors: string[], textures: string[]): number => {
  let score = 0

  const layerScore = Math.min(layerCount * 10, 30)
  score += layerScore

  const colorScore = Math.min(colors.length * 5, 30)
  score += colorScore

  const uniqueTextures = new Set(textures).size
  const textureScore = Math.min(uniqueTextures * 10, 20)
  score += textureScore

  const uniqueColors = new Set(colors).size
  const varietyScore = uniqueColors >= 5 ? 20 : uniqueColors * 4
  score += varietyScore

  return Math.min(100, Math.max(0, Math.round(score)))
}

const calculateCoverage = (ratio: number): number => {
  if (ratio <= 0) return 0
  return Math.min(100, Math.max(0, Math.round(ratio * 100)))
}

export const scoringAlgorithm = (input: ScoringInput): ScoreResult => {
  const coverage = calculateCoverage(input.coverageRatio)
  const colorHarmony = calculateColorHarmony(input.colors)
  const creativity = calculateCreativity(input.layerCount, input.colors, input.textures)

  const total = Math.round(coverage * 0.35 + colorHarmony * 0.3 + creativity * 0.35)

  const level = getScoreLevel(total)
  const comment = getRandomComment(level)

  return {
    total,
    creativity,
    colorHarmony,
    coverage,
    comment,
  }
}

export function useScore() {
  const currentScore = ref<ScoreResult | null>(null)
  const isScoring = ref<boolean>(false)
  const showResult = ref<boolean>(false)
  const animationProgress = reactive({
    total: 0,
    creativity: 0,
    colorHarmony: 0,
    coverage: 0,
  })
  const displayComment = ref<string>('')
  const typewriterRunning = ref<boolean>(false)

  const scoreLevel = computed(() => {
    if (!currentScore.value) return null
    const { total } = currentScore.value
    if (total >= 90) return { level: 'excellent', label: '大师级', stars: 5 }
    if (total >= 75) return { level: 'great', label: '优秀', stars: 4 }
    if (total >= 60) return { level: 'good', label: '良好', stars: 3 }
    if (total >= 40) return { level: 'average', label: '一般', stars: 2 }
    return { level: 'needsWork', label: '加油', stars: 1 }
  })

  const lerp = (start: number, end: number, t: number): number => {
    return start + (end - start) * t
  }

  const easeOutCubic = (t: number): number => {
    return 1 - Math.pow(1 - t, 3)
  }

  const animateNumbers = async (target: ScoreResult, duration = 1500) => {
    const startTime = performance.now()
    const startTotal = animationProgress.total
    const startCreativity = animationProgress.creativity
    const startColorHarmony = animationProgress.colorHarmony
    const startCoverage = animationProgress.coverage

    return new Promise<void>((resolve) => {
      const animate = (currentTime: number) => {
        const elapsed = currentTime - startTime
        const t = Math.min(elapsed / duration, 1)
        const easedT = easeOutCubic(t)

        animationProgress.total = Math.round(lerp(startTotal, target.total, easedT))
        animationProgress.creativity = Math.round(lerp(startCreativity, target.creativity, easedT))
        animationProgress.colorHarmony = Math.round(lerp(startColorHarmony, target.colorHarmony, easedT))
        animationProgress.coverage = Math.round(lerp(startCoverage, target.coverage, easedT))

        if (t < 1) {
          requestAnimationFrame(animate)
        } else {
          resolve()
        }
      }
      requestAnimationFrame(animate)
    })
  }

  const typewriterComment = async (comment: string, speed = 60) => {
    typewriterRunning.value = true
    displayComment.value = ''
    for (let i = 0; i < comment.length; i++) {
      displayComment.value += comment[i]
      await new Promise((resolve) => setTimeout(resolve, speed))
    }
    typewriterRunning.value = false
  }

  const skipTypewriter = () => {
    if (currentScore.value) {
      displayComment.value = currentScore.value.comment
      typewriterRunning.value = false
    }
  }

  const evaluate = async (input: ScoringInput): Promise<ScoreResult> => {
    isScoring.value = true
    showResult.value = false

    animationProgress.total = 0
    animationProgress.creativity = 0
    animationProgress.colorHarmony = 0
    animationProgress.coverage = 0
    displayComment.value = ''

    await new Promise((resolve) => setTimeout(resolve, 500))

    const result = scoringAlgorithm(input)
    currentScore.value = result

    showResult.value = true

    await animateNumbers(result)
    void typewriterComment(result.comment)

    isScoring.value = false

    return result
  }

  const quickEvaluate = (input: ScoringInput): ScoreResult => {
    const result = scoringAlgorithm(input)
    currentScore.value = result
    animationProgress.total = result.total
    animationProgress.creativity = result.creativity
    animationProgress.colorHarmony = result.colorHarmony
    animationProgress.coverage = result.coverage
    displayComment.value = result.comment
    showResult.value = true
    return result
  }

  const resetScore = () => {
    currentScore.value = null
    isScoring.value = false
    showResult.value = false
    animationProgress.total = 0
    animationProgress.creativity = 0
    animationProgress.colorHarmony = 0
    animationProgress.coverage = 0
    displayComment.value = ''
    typewriterRunning.value = false
  }

  const closeResult = () => {
    showResult.value = false
  }

  const getStarFilled = (starIndex: number): boolean => {
    if (!scoreLevel.value) return false
    return starIndex < scoreLevel.value.stars
  }

  return {
    currentScore,
    isScoring,
    showResult,
    animationProgress,
    displayComment,
    typewriterRunning,
    scoreLevel,
    evaluate,
    quickEvaluate,
    resetScore,
    closeResult,
    skipTypewriter,
    getStarFilled,
    scoringAlgorithm,
  }
}
