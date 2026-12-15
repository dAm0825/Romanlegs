import { createWorker, OEM, PSM } from 'tesseract.js'

// Bound memory on large phone screenshots. Keep original pixels inside this browser.
async function prepare(file: File) {
  const source = await createImageBitmap(file)
  try {
    const scale = Math.min(1.8, 1650 / source.width, 3600 / source.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(source.width * scale)
    canvas.height = Math.round(source.height * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx || canvas.width < 50 || canvas.height < 30)
      throw new Error('图片过小，试试裁剪清晰的对话区域。')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = pixels.data
    let luminance = 0
    for (let i = 0; i < data.length; i += 16) luminance += data[i + 1]
    const dark = luminance / (data.length / 16) < 112
    for (let i = 0; i < data.length; i += 4) {
      const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114
      data[i] = data[i + 1] = data[i + 2] = ((dark ? 255 - gray : gray) - 125) * 1.4 + 125
    }
    ctx.putImageData(pixels, 0, 0)
    return canvas
  } finally {
    source.close()
  }
}
export async function recognize(file: File, signal: AbortSignal, status: (s: string) => void) {
  const canvas = await prepare(file)
  const worker = await createWorker('chi_sim', OEM.LSTM_ONLY, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr/tesseract-core-lstm.wasm.js',
    langPath: '/ocr',
    workerBlobURL: false,
    logger: ({ status: step, progress }) => {
      if (!signal.aborted && step === 'recognizing text')
        status('正在识别文字 ' + Math.round(progress * 100) + '%')
    },
  })
  const stop = () => void worker.terminate()
  signal.addEventListener('abort', stop)
  try {
    if (signal.aborted) throw new Error()
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT, user_defined_dpi: '250' })
    const { data } = await worker.recognize(canvas)
    return data.text
      .replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff，。？！])/g, '')
      .replace(/\n+/g, '\n')
      .trim()
  } finally {
    signal.removeEventListener('abort', stop)
    stop()
    canvas.width = 0
  }
}
