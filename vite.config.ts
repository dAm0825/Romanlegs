import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { prepareIndex } from './ui/model/indexer'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

// Serve OCR assets from our own origin. No third party can see the screenshot.
const ocr = 'ui/public/ocr'
mkdirSync(ocr, { recursive: true })
for (const file of [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  '@tesseract.js-data/chi_sim/4.0.0_best_int/chi_sim.traineddata.gz',
])
  copyFileSync('node_modules/' + file, ocr + '/' + file.split('/').pop())
const licenses = [
  'vue',
  'vue-router',
  '@lucide/vue',
  'tesseract.js',
  'tesseract.js-core',
  'jsqr',
  'tldts',
  '@huggingface/tokenizers',
]
writeFileSync(
  'ui/public/licenses.txt',
  licenses
    .map(
      (name) =>
        name +
        '\n' +
        readFileSync(
          'node_modules/' + name + (name === 'tesseract.js' ? '/LICENSE.md' : '/LICENSE'),
          'utf8',
        ),
    )
    .join('\n\n') +
    '\nChinese language data: tesseract-ocr/tessdata_fast (Apache-2.0).\n' +
    '\nONNX Runtime Web 1.22.0 (Microsoft)\n' +
    readFileSync('ui/model/ort-license', 'utf8').trimEnd() +
    '\n\nBAAI/bge-small-zh-v1.5. ONNX conversion by Xenova.\nhttps://huggingface.co/Xenova/bge-small-zh-v1.5/tree/75c43b069aac4d136ba6bc1122f995fedcfd2781\n' +
    readFileSync('ui/model/bge-license', 'utf8').trimEnd() +
    '\n\nSimulated training voices synthesized with MeloTTS-Chinese, standard speaker (MyShell.ai).\n' +
    readFileSync('ui/model/melo-license', 'utf8').trimEnd() +
    '\n',
)

export default defineConfig(async () => {
  await prepareIndex()
  return {
    worker: { format: 'es' as const },
    optimizeDeps: { include: ['@huggingface/tokenizers', 'onnxruntime-web/wasm', 'jsqr', 'tldts'] },
    root: 'ui',
    plugins: [vue()],
    server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:' + (process.env.PORT || '8000') } },
    build: { outDir: '../app', emptyOutDir: true, target: 'es2020' },
  }
})
