export interface CanvasLayer {
  canvas: HTMLCanvasElement
  x?: number
  y?: number
  opacity?: number
  blendMode?: GlobalCompositeOperation
  clipPath?: Path2D
}

export interface ExportOptions {
  format?: 'image/png' | 'image/jpeg' | 'image/webp'
  quality?: number
  backgroundColor?: string
  scale?: number
  padding?: number
}

export interface ExportResult {
  success: boolean
  dataUrl?: string
  blob?: Blob
  error?: string
  width: number
  height: number
}

export function composeCanvases(
  layers: CanvasLayer[],
  options: ExportOptions = {}
): HTMLCanvasElement {
  const { backgroundColor, scale = 1, padding = 0 } = options

  let maxWidth = 0
  let maxHeight = 0

  layers.forEach((layer) => {
    const layerWidth = (layer.x ?? 0) + layer.canvas.width
    const layerHeight = (layer.y ?? 0) + layer.canvas.height
    maxWidth = Math.max(maxWidth, layerWidth)
    maxHeight = Math.max(maxHeight, layerHeight)
  })

  const outputWidth = Math.floor((maxWidth + padding * 2) * scale)
  const outputHeight = Math.floor((maxHeight + padding * 2) * scale)

  const composed = document.createElement('canvas')
  composed.width = outputWidth
  composed.height = outputHeight

  const ctx = composed.getContext('2d')
  if (!ctx) {
    return composed
  }

  if (backgroundColor) {
    ctx.fillStyle = backgroundColor
    ctx.fillRect(0, 0, outputWidth, outputHeight)
  }

  if (scale !== 1) {
    ctx.scale(scale, scale)
    ctx.translate(padding, padding)
  } else if (padding > 0) {
    ctx.translate(padding, padding)
  }

  layers.forEach((layer) => {
    const {
      canvas,
      x = 0,
      y = 0,
      opacity = 1,
      blendMode = 'source-over',
      clipPath
    } = layer

    ctx.save()
    ctx.globalAlpha = opacity
    ctx.globalCompositeOperation = blendMode

    if (clipPath) {
      ctx.clip(clipPath)
    }

    ctx.drawImage(canvas, x, y)
    ctx.restore()
  })

  return composed
}

export function canvasToDataUrl(
  canvas: HTMLCanvasElement,
  options: ExportOptions = {}
): string {
  const { format = 'image/png', quality = 0.92 } = options

  try {
    return canvas.toDataURL(format, quality)
  } catch (error) {
    console.error('转换DataURL失败:', error)
    return ''
  }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  options: ExportOptions = {}
): Promise<Blob> {
  const { format = 'image/png', quality = 0.92 } = options

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Blob转换失败'))
          }
        },
        format,
        quality
      )
    } catch (error) {
      reject(error)
    }
  })
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 100)
}

export async function exportToFile(
  layers: CanvasLayer[],
  filename: string,
  options: ExportOptions = {}
): Promise<ExportResult> {
  try {
    const composed = composeCanvases(layers, options)
    const blob = await canvasToBlob(composed, options)

    downloadBlob(blob, filename)

    return {
      success: true,
      dataUrl: canvasToDataUrl(composed, options),
      blob,
      width: composed.width,
      height: composed.height
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '导出失败',
      width: 0,
      height: 0
    }
  }
}

export async function exportAsPNG(
  layers: CanvasLayer[],
  filename: string = '石头画作品.png',
  options: ExportOptions = {}
): Promise<ExportResult> {
  return exportToFile(layers, filename, {
    ...options,
    format: 'image/png'
  })
}

export async function exportAsJPEG(
  layers: CanvasLayer[],
  filename: string = '石头画作品.jpg',
  options: ExportOptions = {}
): Promise<ExportResult> {
  return exportToFile(layers, filename, {
    ...options,
    format: 'image/jpeg',
    backgroundColor: options.backgroundColor || '#ffffff'
  })
}

export async function exportAsWebP(
  layers: CanvasLayer[],
  filename: string = '石头画作品.webp',
  options: ExportOptions = {}
): Promise<ExportResult> {
  return exportToFile(layers, filename, {
    ...options,
    format: 'image/webp'
  })
}

export async function copyToClipboard(
  layers: CanvasLayer[],
  options: ExportOptions = {}
): Promise<ExportResult> {
  try {
    if (!navigator.clipboard || !window.ClipboardItem) {
      return {
        success: false,
        error: '当前浏览器不支持剪贴板操作',
        width: 0,
        height: 0
      }
    }

    const composed = composeCanvases(layers, {
      ...options,
      backgroundColor: options.backgroundColor || '#ffffff'
    })
    const blob = await canvasToBlob(composed, { format: 'image/png' })

    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': blob
      })
    ])

    return {
      success: true,
      blob,
      dataUrl: canvasToDataUrl(composed),
      width: composed.width,
      height: composed.height
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '复制到剪贴板失败',
      width: 0,
      height: 0
    }
  }
}

export function copyImageToClipboardFallback(
  layers: CanvasLayer[],
  options: ExportOptions = {}
): ExportResult {
  try {
    const composed = composeCanvases(layers, options)
    const dataUrl = canvasToDataUrl(composed, { format: 'image/png' })

    const textarea = document.createElement('textarea')
    textarea.value = dataUrl
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()

    const success = document.execCommand('copy')
    document.body.removeChild(textarea)

    if (!success) {
      return {
        success: false,
        error: '复制失败，请手动下载',
        width: composed.width,
        height: composed.height
      }
    }

    return {
      success: true,
      dataUrl,
      width: composed.width,
      height: composed.height
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '复制失败',
      width: 0,
      height: 0
    }
  }
}

export async function safeCopyToClipboard(
  layers: CanvasLayer[],
  options: ExportOptions = {}
): Promise<ExportResult> {
  const result = await copyToClipboard(layers, options)

  if (result.success) {
    return result
  }

  return copyImageToClipboardFallback(layers, options)
}

export function getCanvasSize(layers: CanvasLayer[]): { width: number; height: number } {
  let maxWidth = 0
  let maxHeight = 0

  layers.forEach((layer) => {
    const layerWidth = (layer.x ?? 0) + layer.canvas.width
    const layerHeight = (layer.y ?? 0) + layer.canvas.height
    maxWidth = Math.max(maxWidth, layerWidth)
    maxHeight = Math.max(maxHeight, layerHeight)
  })

  return { width: maxWidth, height: maxHeight }
}

export function resizeCanvas(
  canvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number
): HTMLCanvasElement {
  const resized = document.createElement('canvas')
  resized.width = targetWidth
  resized.height = targetHeight

  const ctx = resized.getContext('2d')
  if (!ctx) {
    return canvas
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, targetWidth, targetHeight)

  return resized
}

export function addWatermark(
  canvas: HTMLCanvasElement,
  text: string,
  options: {
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center'
    fontSize?: number
    color?: string
    opacity?: number
    margin?: number
  } = {}
): HTMLCanvasElement {
  const {
    position = 'bottom-right',
    fontSize = 16,
    color = '#ffffff',
    opacity = 0.6,
    margin = 16
  } = options

  const watermarked = document.createElement('canvas')
  watermarked.width = canvas.width
  watermarked.height = canvas.height

  const ctx = watermarked.getContext('2d')
  if (!ctx) {
    return canvas
  }

  ctx.drawImage(canvas, 0, 0)

  ctx.save()
  ctx.globalAlpha = opacity
  ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
  ctx.fillStyle = color
  ctx.textBaseline = 'bottom'

  const metrics = ctx.measureText(text)
  const textWidth = metrics.width
  const textHeight = fontSize

  let x = margin
  let y = canvas.height - margin

  switch (position) {
    case 'bottom-left':
      x = margin
      y = canvas.height - margin
      break
    case 'bottom-right':
      x = canvas.width - margin - textWidth
      y = canvas.height - margin
      break
    case 'top-left':
      x = margin
      y = margin + textHeight
      break
    case 'top-right':
      x = canvas.width - margin - textWidth
      y = margin + textHeight
      break
    case 'center':
      x = (canvas.width - textWidth) / 2
      y = (canvas.height + textHeight) / 2
      break
  }

  ctx.shadowColor = 'rgba(0,0,0,0.5)'
  ctx.shadowBlur = 4
  ctx.shadowOffsetX = 1
  ctx.shadowOffsetY = 1
  ctx.fillText(text, x, y)

  ctx.restore()
  return watermarked
}

export function generateTimestampFilename(prefix: string = '石头画作品', format: string = 'png'): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  return `${prefix}_${year}${month}${day}_${hours}${minutes}${seconds}.${format}`
}
