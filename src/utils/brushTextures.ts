export type BrushType = 'smooth' | 'rough' | 'splash' | 'watercolor' | 'crayon'

export interface BrushConfig {
  size: number
  color: string
  opacity?: number
  pressure?: number
  seed?: number
}

export interface StrokePoint {
  x: number
  y: number
  pressure: number
  timestamp: number
}

class SeededRandom {
  private seed: number

  constructor(seed: number = Date.now()) {
    this.seed = seed
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280
    return this.seed / 233280
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min)
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) {
    return `rgba(0, 0, 0, ${alpha})`
  }
  const r = parseInt(result[1], 16)
  const g = parseInt(result[2], 16)
  const b = parseInt(result[3], 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  config: BrushConfig
): void {
  if (points.length < 2) return

  const { size, color, opacity = 1, seed } = config
  const random = new SeededRandom(seed ?? 42)

  ctx.save()
  ctx.strokeStyle = hexToRgba(color, opacity)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)

  for (let i = 1; i < points.length - 1; i++) {
    const current = points[i]
    const next = points[i + 1]
    const midX = (current.x + next.x) / 2
    const midY = (current.y + next.y) / 2
    const avgPressure = (current.pressure + next.pressure) / 2
    ctx.lineWidth = size * avgPressure
    ctx.quadraticCurveTo(current.x, current.y, midX, midY)
  }

  if (points.length >= 2) {
    const last = points[points.length - 1]
    const prev = points[points.length - 2]
    ctx.lineTo(last.x, last.y)
    ctx.lineWidth = size * prev.pressure
  }

  ctx.stroke()
  ctx.restore()
}

export function drawRoughStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  config: BrushConfig
): void {
  if (points.length < 2) return

  const { size, color, opacity = 1, seed } = config
  const random = new SeededRandom(seed ?? 123)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = hexToRgba(color, opacity * 0.7)

  const layers = 3

  for (let layer = 0; layer < layers; layer++) {
    ctx.globalAlpha = (1 - layer * 0.2) * opacity
    ctx.lineWidth = size * (1 - layer * 0.15)

    ctx.beginPath()

    for (let i = 0; i < points.length; i++) {
      const point = points[i]
      const jitter = size * 0.2
      const offsetX = random.range(-jitter, jitter)
      const offsetY = random.range(-jitter, jitter)
      const px = point.x + offsetX
      const py = point.y + offsetY

      if (i === 0) {
        ctx.moveTo(px, py)
      } else {
        const prev = points[i - 1]
        const prevOffsetX = random.range(-jitter, jitter)
        const prevOffsetY = random.range(-jitter, jitter)
        const cpx = (prev.x + point.x) / 2 + prevOffsetX
        const cpy = (prev.y + point.y) / 2 + prevOffsetY
        ctx.quadraticCurveTo(cpx, cpy, px, py)
      }
    }

    ctx.stroke()
  }

  ctx.restore()
}

export function drawSplashStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  config: BrushConfig
): void {
  if (points.length < 1) return

  const { size, color, opacity = 1, seed } = config
  const random = new SeededRandom(seed ?? 456)

  ctx.save()
  ctx.fillStyle = hexToRgba(color, opacity)

  for (let i = 0; i < points.length; i++) {
    const point = points[i]
    const pressure = point.pressure

    const mainRadius = size * pressure * 0.5
    ctx.beginPath()
    ctx.arc(point.x, point.y, mainRadius, 0, Math.PI * 2)
    ctx.fill()

    const splashCount = Math.floor(random.range(5, 15) * pressure)
    for (let j = 0; j < splashCount; j++) {
      const angle = random.next() * Math.PI * 2
      const distance = random.range(size * 0.3, size * 1.5)
      const splashRadius = random.range(0.5, Math.max(1, size * 0.15 * pressure))
      const sx = point.x + Math.cos(angle) * distance
      const sy = point.y + Math.sin(angle) * distance

      ctx.globalAlpha = opacity * random.range(0.3, 0.9)
      ctx.beginPath()
      ctx.arc(sx, sy, splashRadius, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.globalAlpha = opacity
  }

  ctx.restore()
}

export function drawWatercolorStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  config: BrushConfig
): void {
  if (points.length < 2) return

  const { size, color, opacity = 0.6, seed } = config
  const random = new SeededRandom(seed ?? 789)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const waterLayers = 4

  for (let layer = 0; layer < waterLayers; layer++) {
    ctx.globalAlpha = opacity * (0.15 + layer * 0.08)
    ctx.strokeStyle = color
    ctx.lineWidth = size * (1.2 - layer * 0.2)
    ctx.filter = `blur(${layer * 0.5}px)`

    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)

    for (let i = 1; i < points.length; i++) {
      const point = points[i]
      const prev = points[i - 1]
      const jitter = size * 0.15
      const offsetX = random.range(-jitter, jitter)
      const offsetY = random.range(-jitter, jitter)
      const cpx = (prev.x + point.x) / 2 + offsetX
      const cpy = (prev.y + point.y) / 2 + offsetY
      ctx.quadraticCurveTo(cpx, cpy, point.x + offsetX, point.y + offsetY)
    }

    ctx.stroke()
  }

  ctx.filter = 'none'
  ctx.globalAlpha = opacity * 0.3
  ctx.strokeStyle = color
  ctx.lineWidth = size * 0.6
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)

  for (let i = 1; i < points.length; i++) {
    const point = points[i]
    const prev = points[i - 1]
    const cpx = (prev.x + point.x) / 2
    const cpy = (prev.y + point.y) / 2
    ctx.quadraticCurveTo(cpx, cpy, point.x, point.y)
  }
  ctx.stroke()

  ctx.restore()
}

export function drawCrayonStroke(
  ctx: CanvasRenderingContext2D,
  points: StrokePoint[],
  config: BrushConfig
): void {
  if (points.length < 2) return

  const { size, color, opacity = 0.85, seed } = config
  const random = new SeededRandom(seed ?? 101)

  ctx.save()
  ctx.lineCap = 'square'
  ctx.lineJoin = 'bevel'
  ctx.strokeStyle = hexToRgba(color, opacity)

  const passes = 5

  for (let pass = 0; pass < passes; pass++) {
    ctx.globalAlpha = opacity * (0.15 + pass * 0.05)
    ctx.lineWidth = size * (0.8 + random.range(-0.3, 0.3))

    ctx.beginPath()

    for (let i = 0; i < points.length; i++) {
      const point = points[i]
      const angle = Math.atan2(
        points[Math.min(i + 1, points.length - 1)].y - points[Math.max(i - 1, 0)].y,
        points[Math.min(i + 1, points.length - 1)].x - points[Math.max(i - 1, 0)].x
      )
      const perpAngle = angle + Math.PI / 2
      const offset = random.range(-size * 0.4, size * 0.4)
      const px = point.x + Math.cos(perpAngle) * offset
      const py = point.y + Math.sin(perpAngle) * offset

      if (i === 0) {
        ctx.moveTo(px, py)
      } else {
        ctx.lineTo(px, py)
      }
    }

    ctx.stroke()
  }

  ctx.restore()
}

export function drawStroke(
  ctx: CanvasRenderingContext2D,
  brushType: BrushType,
  points: StrokePoint[],
  config: BrushConfig
): void {
  switch (brushType) {
    case 'smooth':
      drawSmoothStroke(ctx, points, config)
      break
    case 'rough':
      drawRoughStroke(ctx, points, config)
      break
    case 'splash':
      drawSplashStroke(ctx, points, config)
      break
    case 'watercolor':
      drawWatercolorStroke(ctx, points, config)
      break
    case 'crayon':
      drawCrayonStroke(ctx, points, config)
      break
    default:
      drawSmoothStroke(ctx, points, config)
  }
}

export function createBrushPreview(
  ctx: CanvasRenderingContext2D,
  brushType: BrushType,
  config: BrushConfig,
  width: number = 120,
  height: number = 60
): void {
  ctx.clearRect(0, 0, width, height)

  const points: StrokePoint[] = []
  const segments = 20
  const startY = height / 2
  const amplitude = height * 0.2

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const x = t * width
    const y = startY + Math.sin(t * Math.PI * 2) * amplitude
    points.push({
      x,
      y,
      pressure: 0.5 + Math.sin(t * Math.PI) * 0.5,
      timestamp: i
    })
  }

  drawStroke(ctx, brushType, points, config)
}
