export interface ColorRGB {
  r: number
  g: number
  b: number
}

export interface ColorHSL {
  h: number
  s: number
  l: number
}

export interface CoverageResult {
  score: number
  totalPixels: number
  paintedPixels: number
  percentage: number
}

export interface ColorHarmonyResult {
  score: number
  dominantColors: ColorHSL[]
  harmonyType: string
  dominantPercentage: number[]
}

export interface CreativityResult {
  score: number
  colorVariety: number
  strokeDiversity: number
  composition: number
  layers: number
  uniqueStrokes: number
}

export interface ScoringResult {
  totalScore: number
  grade: string
  coverage: CoverageResult
  colorHarmony: ColorHarmonyResult
  creativity: CreativityResult
  comments: {
    overall: string
    coverage: string
    colorHarmony: string
    creativity: string
    suggestions: string[]
  }
}

export interface ScoringConfig {
  maskCanvas: HTMLCanvasElement
  drawingCanvas: HTMLCanvasElement
  stoneClipPath?: Path2D
  strokeCount?: number
  brushTypesUsed?: Set<string>
}

function rgbToHsl(r: number, g: number, b: number): ColorHSL {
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
        h = ((g - b) / d + (g < b ? 6 : 0))
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  return { h: h * 360, s: s * 100, l: l * 100 }
}

function colorDistance(c1: ColorHSL, c2: ColorHSL): number {
  const dh = Math.min(Math.abs(c1.h - c2.h), 360 - Math.abs(c1.h - c2.h)) / 180
  const ds = Math.abs(c1.s - c2.s) / 100
  const dl = Math.abs(c1.l - c2.l) / 100
  return Math.sqrt(dh * dh * 0.5 + ds * ds * 0.3 + dl * dl * 0.2)
}

function isPaintedPixel(r: number, g: number, b: number, baseR: number, baseG: number, baseB: number): boolean {
  const dr = r - baseR
  const dg = g - baseG
  const db = b - baseB
  const distance = Math.sqrt(dr * dr + dg * dg + db * db)
  return distance > 25
}

export function calculateCoverage(config: ScoringConfig): CoverageResult {
  const { drawingCanvas, stoneClipPath } = config
  const ctx = drawingCanvas.getContext('2d')
  if (!ctx) {
    return { score: 0, totalPixels: 0, paintedPixels: 0, percentage: 0 }
  }

  const width = drawingCanvas.width
  const height = drawingCanvas.height

  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = width
  tempCanvas.height = height
  const tempCtx = tempCanvas.getContext('2d')
  if (!tempCtx) {
    return { score: 0, totalPixels: 0, paintedPixels: 0, percentage: 0 }
  }

  if (stoneClipPath) {
    tempCtx.save()
    tempCtx.clip(stoneClipPath)
    tempCtx.drawImage(drawingCanvas, 0, 0)
    tempCtx.restore()
  } else {
    tempCtx.drawImage(drawingCanvas, 0, 0)
  }

  const imageData = tempCtx.getImageData(0, 0, width, height)
  const data = imageData.data

  let totalPixels = 0
  let paintedPixels = 0
  let sumR = 0
  let sumG = 0
  let sumB = 0
  let stonePixelCount = 0

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a > 0) {
      totalPixels++
      sumR += data[i]
      sumG += data[i + 1]
      sumB += data[i + 2]
      stonePixelCount++
    }
  }

  const avgR = stonePixelCount > 0 ? sumR / stonePixelCount : 168
  const avgG = stonePixelCount > 0 ? sumG / stonePixelCount : 144
  const avgB = stonePixelCount > 0 ? sumB / stonePixelCount : 120

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a > 0) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      if (isPaintedPixel(r, g, b, avgR, avgG, avgB)) {
        paintedPixels++
      }
    }
  }

  const percentage = totalPixels > 0 ? (paintedPixels / totalPixels) * 100 : 0

  let score = 0
  if (percentage >= 80) {
    score = 100
  } else if (percentage >= 60) {
    score = 80 + ((percentage - 60) / 20) * 20
  } else if (percentage >= 40) {
    score = 60 + ((percentage - 40) / 20) * 20
  } else if (percentage >= 20) {
    score = 40 + ((percentage - 20) / 20) * 20
  } else {
    score = percentage * 2
  }
  score = Math.min(100, Math.max(0, score))

  return {
    score,
    totalPixels,
    paintedPixels,
    percentage
  }
}

export function calculateColorHarmony(config: ScoringConfig): ColorHarmonyResult {
  const { drawingCanvas, stoneClipPath } = config
  const ctx = drawingCanvas.getContext('2d')
  if (!ctx) {
    return { score: 50, dominantColors: [], harmonyType: '未知', dominantPercentage: [] }
  }

  const width = drawingCanvas.width
  const height = drawingCanvas.height

  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = width
  tempCanvas.height = height
  const tempCtx = tempCanvas.getContext('2d')
  if (!tempCtx) {
    return { score: 50, dominantColors: [], harmonyType: '未知', dominantPercentage: [] }
  }

  if (stoneClipPath) {
    tempCtx.save()
    tempCtx.clip(stoneClipPath)
    tempCtx.drawImage(drawingCanvas, 0, 0)
    tempCtx.restore()
  } else {
    tempCtx.drawImage(drawingCanvas, 0, 0)
  }

  const scale = 0.2
  const sw = Math.floor(width * scale)
  const sh = Math.floor(height * scale)

  const smallCanvas = document.createElement('canvas')
  smallCanvas.width = sw
  smallCanvas.height = sh
  const sCtx = smallCanvas.getContext('2d')
  if (!sCtx) {
    return { score: 50, dominantColors: [], harmonyType: '未知', dominantPercentage: [] }
  }
  sCtx.drawImage(tempCanvas, 0, 0, sw, sh)
  const imageData = sCtx.getImageData(0, 0, sw, sh)
  const data = imageData.data

  const colorBuckets: Map<string, { hsl: ColorHSL; count: number }> = new Map()
  const bucketSize = 20

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a > 20) {
      const hsl = rgbToHsl(data[i], data[i + 1], data[i + 2])
      if (hsl.s > 10 && hsl.l > 15 && hsl.l < 90) {
        const bucketH = Math.round(hsl.h / bucketSize) * bucketSize
        const bucketS = Math.round(hsl.s / 25) * 25
        const bucketL = Math.round(hsl.l / 25) * 25
        const key = `${bucketH}-${bucketS}-${bucketL}`

        if (colorBuckets.has(key)) {
          const bucket = colorBuckets.get(key)!
          bucket.count++
        } else {
          colorBuckets.set(key, { hsl, count: 1 })
        }
      }
    }
  }

  const sortedBuckets = Array.from(colorBuckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const totalCount = sortedBuckets.reduce((sum, b) => sum + b.count, 0)
  const dominantColors = sortedBuckets.map((b) => b.hsl)
  const dominantPercentage = sortedBuckets.map((b) => (b.count / totalCount) * 100)

  let harmonyScore = 50
  let harmonyType = '未知'

  if (dominantColors.length >= 2) {
    const hueDistances: number[] = []
    for (let i = 0; i < dominantColors.length; i++) {
      for (let j = i + 1; j < dominantColors.length; j++) {
        hueDistances.push(Math.min(
          Math.abs(dominantColors[i].h - dominantColors[j].h),
          360 - Math.abs(dominantColors[i].h - dominantColors[j].h)
        ))
      }
    }

    const avgDistance = hueDistances.reduce((a, b) => a + b, 0) / hueDistances.length

    if (avgDistance < 30) {
      harmonyType = '同类色'
      harmonyScore = 85
    } else if (avgDistance >= 30 && avgDistance < 60) {
      harmonyType = '邻近色'
      harmonyScore = 90
    } else if (avgDistance >= 120 && avgDistance < 180) {
      harmonyType = '对比色'
      harmonyScore = 75
    } else if (Math.abs(avgDistance - 180) < 20) {
      harmonyType = '互补色'
      harmonyScore = 70
    } else {
      harmonyType = '多色搭配'
      harmonyScore = 65
    }

    const saturationVariance = dominantColors.reduce((sum, c) => sum + Math.abs(c.s - 50), 0) / dominantColors.length
    if (saturationVariance > 30) {
      harmonyScore -= 10
    }
  } else if (dominantColors.length === 1) {
    harmonyType = '单色'
    harmonyScore = 70
  } else {
    harmonyType = '未检测到'
    harmonyScore = 30
  }

  harmonyScore = Math.min(100, Math.max(0, harmonyScore))

  return {
    score: harmonyScore,
    dominantColors,
    harmonyType,
    dominantPercentage
  }
}

export function calculateCreativity(config: ScoringConfig): CreativityResult {
  const { strokeCount = 0, brushTypesUsed = new Set() } = config

  const strokeCountScore = Math.min(100, (strokeCount / 200) * 100)
  const brushDiversityScore = Math.min(100, (brushTypesUsed.size / 5) * 100)

  const colorVariety = Math.min(100, 70)
  const layers = Math.min(100, 80)
  const uniqueStrokes = Math.min(100, 75)

  const composition = 0

  const score = Math.round(
    strokeCountScore * 0.25 +
    brushDiversityScore * 0.3 +
    colorVariety * 0.2 +
    layers * 0.15 +
    uniqueStrokes * 0.1
  )

  return {
    score,
    colorVariety,
    strokeDiversity: brushDiversityScore,
    composition,
    layers,
    uniqueStrokes
  }
}

function getGrade(score: number): string {
  if (score >= 90) return 'S'
  if (score >= 80) return 'A'
  if (score >= 70) return 'B'
  if (score >= 60) return 'C'
  if (score >= 50) return 'D'
  return 'E'
}

function generateCoverageComment(coverage: CoverageResult): string {
  if (coverage.score >= 80) {
    return `画面覆盖率达到 ${coverage.percentage.toFixed(1)}%，石头表面被充分利用，构图饱满！`
  }
  if (coverage.score >= 60) {
    return `覆盖率为 ${coverage.percentage.toFixed(1)}%，画面主体明确，还有拓展空间。`
  }
  if (coverage.score >= 40) {
    return `覆盖率为 ${coverage.percentage.toFixed(1)}%，建议增加一些细节来丰富画面。`
  }
  return `覆盖率仅 ${coverage.percentage.toFixed(1)}%，石头表面还有很大创作空间哦~`
}

function generateHarmonyComment(harmony: ColorHarmonyResult): string {
  const typeMap: Record<string, string> = {
    '同类色': '同类色系搭配，柔和统一，给人宁静舒适的感觉',
    '邻近色': '邻近色搭配，自然过渡，和谐雅致',
    '对比色': '对比色搭配，视觉冲击力强，活力四射',
    '互补色': '互补色搭配，张力十足，个性鲜明',
    '多色搭配': '丰富的色彩搭配，层次多样，精彩纷呈',
    '单色': '单色创作，简约大方，专注细节',
    '未检测到': '尝试添加更多色彩让作品更生动'
  }
  return `色彩搭配：${typeMap[harmony.harmonyType] || harmony.harmonyType}`
}

function generateCreativityComment(creativity: CreativityResult): string {
  if (creativity.score >= 80) {
    return '创意十足！笔触丰富多样，展现了独特的艺术表现力！'
  }
  if (creativity.score >= 60) {
    return '创意表现不错，笔触有自己的风格。'
  }
  if (creativity.score >= 40) {
    return '可以尝试更多不同的画笔和色彩组合，展现更多创意。'
  }
  return '大胆尝试不同的画笔和技法，释放你的创意！'
}

function generateSuggestions(
  coverage: CoverageResult,
  harmony: ColorHarmonyResult,
  creativity: CreativityResult
): string[] {
  const suggestions: string[] = []

  if (coverage.score < 60) {
    suggestions.push('可以在空白区域添加更多图案或装饰元素')
  }

  if (harmony.score < 70) {
    suggestions.push('尝试使用邻近色或同类色搭配，让色彩更和谐')
  }

  if (creativity.strokeDiversity < 60) {
    suggestions.push('多多尝试不同的画笔纹理，增加作品表现力')
  }

  if (suggestions.length === 0) {
    suggestions.push('继续保持，尝试更细腻的笔触和丰富的细节刻画')
    suggestions.push('可以尝试加入一些装饰性元素，让作品更加独特')
  }

  return suggestions.slice(0, 3)
}

function generateOverallComment(totalScore: number, grade: string): string {
  const comments: Record<string, string> = {
    'S': '太完美了！这是一件令人惊艳的石头画作品，展现了卓越的艺术天赋！',
    'A': '非常棒的作品！构图和谐，色彩搭配得当，创意十足！',
    'B': '不错的作品！整体效果良好，继续加油会更出色！',
    'C': '作品有一定的基础，继续练习会有更大进步！',
    'D': '作品初具雏形，多加练习，潜力无限！',
    'E': '刚开始创作，别灰心，每一笔都是进步的开始！'
  }
  return comments[grade] || '继续努力创作！'
}

export function calculateOverallScore(config: ScoringConfig): ScoringResult {
  const coverage = calculateCoverage(config)
  const colorHarmony = calculateColorHarmony(config)
  const creativity = calculateCreativity(config)

  const totalScore = Math.round(
    coverage.score * 0.35 +
    colorHarmony.score * 0.35 +
    creativity.score * 0.30
  )

  const grade = getGrade(totalScore)

  const overallComment = generateOverallComment(totalScore, grade)
  const coverageComment = generateCoverageComment(coverage)
  const harmonyComment = generateHarmonyComment(colorHarmony)
  const creativityComment = generateCreativityComment(creativity)
  const suggestions = generateSuggestions(coverage, colorHarmony, creativity)

  return {
    totalScore,
    grade,
    coverage,
    colorHarmony,
    creativity,
    comments: {
      overall: overallComment,
      coverage: coverageComment,
      colorHarmony: harmonyComment,
      creativity: creativityComment,
      suggestions
    }
  }
}
