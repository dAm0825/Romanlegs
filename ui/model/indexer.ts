import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Tokenizer } from '@huggingface/tokenizers'
import { encode } from './encoder'
import { documents, weightsHash } from '../lib/lab/library'

const root = 'ui/public/semantic/'
const digest = (value: Uint8Array | string) => createHash('sha256').update(value).digest('hex')
export async function prepareIndex() {
  const weights = readFileSync(root + 'bge-zh-int8.onnx')
  if (digest(weights) !== weightsHash) throw new Error('BGE model checksum mismatch')
  const tokenizer = readFileSync(root + 'tokenizer.json', 'utf8')
  const config = readFileSync(root + 'tokenizer_config.json', 'utf8')
  const version = digest(
    [
      weightsHash,
      tokenizer,
      config,
      JSON.stringify(documents),
      readFileSync('ui/model/encoder.ts', 'utf8'),
    ].join('\n'),
  )
  const file = root + 'vectors.bin'
  const runtime = 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded'
  copyFileSync(runtime + '.wasm', root + 'ort-wasm-simd-threaded.wasm')
  const loader = readFileSync(runtime + '.mjs', 'utf8').replace(/^[ \t]+$/gm, '')
  writeFileSync(root + 'ort-wasm-simd-threaded.mjs', loader)
  if (
    existsSync(file) &&
    existsSync(root + 'stamp') &&
    readFileSync(root + 'stamp', 'utf8') === version &&
    readFileSync(file).length === documents.length * 512 * 4
  )
    return
  const ort = await import('onnxruntime-web')
  ort.env.wasm.numThreads = 1
  const model = await ort.InferenceSession.create(new Uint8Array(weights), {
    executionProviders: ['wasm'],
  })
  try {
    const words = new Tokenizer(JSON.parse(tokenizer), JSON.parse(config))
    const vectors = new Float32Array(documents.length * 512)
    for (const [i, text] of documents.entries())
      vectors.set(await encode(ort, model, words, text), i * 512)
    writeFileSync(file, new Uint8Array(vectors.buffer))
    writeFileSync(root + 'stamp', version)
  } finally {
    await model.release()
  }
}
