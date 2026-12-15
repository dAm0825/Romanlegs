// This worker receives only local text. None of the resource requests contain user data.
import * as ort from 'onnxruntime-web/wasm'
import { Tokenizer } from '@huggingface/tokenizers'
import { encode } from '../../model/encoder'
import { weightsHash } from './library'

const base = new URL('/semantic/', self.location.origin).href
ort.env.wasm.numThreads = 1
ort.env.wasm.proxy = false
ort.env.wasm.wasmPaths = base
const announce = (label: string) => self.postMessage({ label })
async function asset(name: string) {
  const res = await fetch(base + name)
  if (!res.ok) throw new Error('模型资源暂不可用')
  return res
}
async function load() {
  announce('正在读取本机模型与资料索引…')
  const [body, words, config, bank, wasm] = await Promise.all([
    asset('bge-zh-int8.onnx'),
    asset('tokenizer.json'),
    asset('tokenizer_config.json'),
    asset('vectors.bin'),
    asset('ort-wasm-simd-threaded.wasm'),
  ])
  // Static servers may append a charset; instantiate from bytes regardless of MIME parameters.
  ort.env.wasm.wasmBinary = await wasm.arrayBuffer()
  const raw = await body.arrayBuffer()
  if (crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', raw)
    const actual = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
    if (actual !== weightsHash) throw new Error('文件校验失败')
  }
  announce('启动中文语义模型…')
  const tokenizer = new Tokenizer(await words.json(), await config.json())
  const vectors = new Float32Array(await bank.arrayBuffer())
  const model = await ort.InferenceSession.create(new Uint8Array(raw), { executionProviders: ['wasm'] })
  return { model, tokenizer, vectors }
}
let loaded: ReturnType<typeof load> | undefined
let latest = 0
self.onmessage = async ({ data }: { data: { id: number; text: string; layout: number[] } }) => {
  latest = data.id
  try {
    const { model, vectors, tokenizer } = await (loaded ??= load())
    // Overlapping windows include the middle of long messages, including passages between screenshots.
    // The overlap preserves a phrase when it crosses a window boundary.
    const chunks: string[] = []
    for (let start = 0; start < data.text.length; start += 282) {
      chunks.push(data.text.slice(start, start + 330))
      if (start + 330 >= data.text.length) break
    }
    const scores = data.layout.map(() => -1)
    for (const [i, chunk] of chunks.entries()) {
      if (latest !== data.id) return
      announce(
        chunks.length === 1
          ? '正在比较语义和关键词…'
          : '正在比较第 ' + (i + 1) + ' / ' + chunks.length + ' 段',
      )
      const vector = await encode(ort, model, tokenizer, chunk)
      let offset = 0
      const cosine = () => {
        let value = 0
        for (const x of vector) value += x * vectors[offset++]
        return value
      }
      for (const [j, n] of data.layout.entries()) {
        const original = cosine()
        const score = n === 2 ? Math.max(original, original * 0.28 + cosine() * 0.72) : original
        scores[j] = Math.max(score, scores[j])
      }
      if (offset !== vectors.length || !scores.every(Number.isFinite)) throw new Error('索引不匹配')
      if (chunks.length > 1) await new Promise((resolve) => setTimeout(resolve, 0))
    }
    self.postMessage({ id: data.id, scores })
  } catch {
    self.postMessage({ id: data.id, failed: true })
  }
}
