export interface Point {
  x: number
  y: number
}

export interface StoneConfig {
  width: number
  height: number
  seed?: number
  irregularity?: number
  baseColor?: string
  shadowColor?: string
  highlightColor?: string
}

export interface StoneResult {
  path: Point[]
  bezierPath: Path2D
  clipPath: string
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function generateBasePoints(config: StoneConfig): Point[] {
  const { width, height, seed, irregularity = 0.25 } = config
  const random = new SeededRandom(seed ?? Math.floor(Math.random() * 100000))
  const points: Point[] = []
  const numPoints = Math.floor(random.range(10, 16))
  const cx = width / 2
  const cy = height / 2

  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2
    const baseRadiusX = (width / 2) * (0.75 + random.range(-irregularity * 0.3, irregularity * 0.3))
    const baseRadiusY = (height / 2) * (0.75 + random.range(-irregularity * 0.3, irregularity * 0.3))
    const perturbation = random.range(-irregularity, irregularity)
    const radiusX = baseRadiusX * (1 + perturbation * 0.25)
    const radiusY = baseRadiusY * (1 + perturbation * 0.25)
    const anglePerturb = random.range(-0.1, 0.1)

    points.push({
      x: cx + Math.cos(angle + anglePerturb) * radiusX,
      y: cy + Math.sin(angle + anglePerturb) * radiusY
    })
  }

  return points
}

export function generateStonePoints(config: StoneConfig): Point[] {
  return generateBasePoints(config)
}

export function generateBezierPath(points: Point[]): Path2D {
  const path = new Path2D()
  const len = points.length

  if (len < 2) return path

  path.moveTo(points[0].x, points[0].y)

  for (let i = 0; i < len; i++) {
    const current = points[i]
    const next = points[(i + 1) % len]
    const nextNext = points[(i + 2) % len]
    const prev = points[(i - 1 + len) % len]

    const cp1x = current.x + (next.x - prev.x) / 6
    const cp1y = current.y + (next.y - prev.y) / 6
    const cp2x = next.x - (nextNext.x - current.x) / 6
    const cp2y = next.y - (nextNext.y - current.y) / 6

    path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, next.x, next.y)
  }

  path.closePath()
  return path
}

export function generateClipPathSVG(points: Point[]): string {
  if (points.length === 0) return ''

  const len = points.length
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)} `

  for (let i = 0; i < len; i++) {
    const current = points[i]
    const next = points[(i + 1) % len]
    const nextNext = points[(i + 2) % len]
    const prev = points[(i - 1 + len) % len]

    const cp1x = (current.x + (next.x - prev.x) / 6).toFixed(2)
    const cp1y = (current.y + (next.y - prev.y) / 6).toFixed(2)
    const cp2x = (next.x - (nextNext.x - current.x) / 6).toFixed(2)
    const cp2y = (next.y - (nextNext.y - current.y) / 6).toFixed(2)

    d += `C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x.toFixed(2)} ${next.y.toFixed(2)} `
  }

  d += 'Z'
  return d
}

export function createStoneShape(config: StoneConfig): StoneResult {
  const points = generateStonePoints(config)
  const bezierPath = generateBezierPath(points)
  const clipPath = generateClipPathSVG(points)

  return {
    path: points,
    bezierPath,
    clipPath
  }
}

export function drawStoneTexture(
  ctx: CanvasRenderingContext2D,
  config: StoneConfig,
  stone: StoneResult
): void {
  const { width, height, baseColor = '#a89078', shadowColor = '#6b5344', highlightColor = '#d4c4a8' } = config
  const { bezierPath } = stone

  ctx.save()
  ctx.clip(bezierPath)

  const gradient = ctx.createRadialGradient(
    width * 0.35,
    height * 0.3,
    0,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.6
  )
  gradient.addColorStop(0, highlightColor)
  gradient.addColorStop(0.5, baseColor)
  gradient.addColorStop(1, shadowColor)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  addStoneNoise(ctx, config)
  addStoneVeins(ctx, config)
  addStoneEdgeShadow(ctx, config, stone)

  ctx.restore()
}

function addStoneNoise(ctx: CanvasRenderingContext2D, config: StoneConfig): void {
  const { width, height, seed } = config
  const random = new SeededRandom((seed ?? 0) + 1000)
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data

  for (let i = 0; i < data.length; i += 4) {
    const noise = random.range(-20, 20)
    data[i] = Math.max(0, Math.min(255, data[i] + noise))
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise))
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise))
  }

  ctx.putImageData(imageData, 0, 0)
}

function addStoneVeins(ctx: CanvasRenderingContext2D, config: StoneConfig): void {
  const { width, height, seed, shadowColor = '#6b5344' } = config
  const random = new SeededRandom((seed ?? 0) + 2000)
  const numVeins = Math.floor(random.range(3, 7))

  ctx.globalAlpha = 0.15
  ctx.strokeStyle = shadowColor
  ctx.lineWidth = 1

  for (let i = 0; i < numVeins; i++) {
    const startX = random.range(width * 0.1, width * 0.9)
    const startY = random.range(height * 0.1, height * 0.9)
    const segments = Math.floor(random.range(4, 8))

    ctx.beginPath()
    ctx.moveTo(startX, startY)

    let currentX = startX
    let currentY = startY

    for (let j = 0; j < segments; j++) {
      const angle = random.range(0, Math.PI * 2)
      const length = random.range(width * 0.05, width * 0.2)
      currentX += Math.cos(angle) * length
      currentY += Math.sin(angle) * length

      const cp1x = currentX + random.range(-20, 20)
      const cp1y = currentY + random.range(-20, 20)

      ctx.quadraticCurveTo(cp1x, cp1y, currentX, currentY)
    }

    ctx.stroke()
  }

  ctx.globalAlpha = 1
}

function addStoneEdgeShadow(
  ctx: CanvasRenderingContext2D,
  config: StoneConfig,
  stone: StoneResult
): void {
  const { width, height, shadowColor = '#3d2f25' } = config
  const { bezierPath } = stone

  ctx.save()
  ctx.clip(bezierPath)

  const edgeGradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.55
  )
  edgeGradient.addColorStop(0, 'rgba(0,0,0,0)')
  edgeGradient.addColorStop(1, shadowColor + '66')

  ctx.fillStyle = edgeGradient
  ctx.fillRect(0, 0, width, height)
  ctx.restore()
}

export function generateStone(ctx: CanvasRenderingContext2D, config: StoneConfig): StoneResult {
  const stone = createStoneShape(config)
  drawStoneTexture(ctx, config, stone)
  return stone
}
