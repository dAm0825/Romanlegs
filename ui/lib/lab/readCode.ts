import jsQR from 'jsqr'

export function decode(source: CanvasImageSource, width: number, height: number, edge = 1720) {
  if (!width || !height) return ''
  const scale = Math.min(1, edge / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return ''
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(source, 0, 0, canvas.width, canvas.height)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height)
  canvas.width = 0
  return jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: 'attemptBoth' })?.data || ''
}
export async function readCode(blob: Blob) {
  if (
    blob.size > 12 * 1024 * 1024 ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(blob.type.split(';')[0].trim())
  )
    throw new Error('请使用小于 12 MB 的 JPG、PNG 或 WebP 图片。')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(blob)
  } catch {
    throw new Error('图片无法读取，请换一张清晰的截图。')
  }
  try {
    const text = decode(bitmap, bitmap.width, bitmap.height)
    if (!text) throw new Error('没找到清晰的二维码。请裁剪到单个完整二维码，保留白边后重试。')
    return text
  } finally {
    bitmap.close()
  }
}
