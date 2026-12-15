import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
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
const licenses = ['vue', 'vue-router', '@lucide/vue', 'tesseract.js', 'tesseract.js-core']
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
    .join('\n\n') + '\nChinese language data: tesseract-ocr/tessdata_fast (Apache-2.0).\n',
)

export default defineConfig({
  root: 'ui',
  plugins: [vue()],
  server: { host: '127.0.0.1', proxy: { '/api': 'http://127.0.0.1:' + (process.env.PORT || '8000') } },
  build: { outDir: '../app', emptyOutDir: true, target: 'es2020' },
})
