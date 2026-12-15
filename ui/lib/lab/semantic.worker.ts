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
  const [body, words, config, bank] = await Promise.all([
    asset('bge-zh-int8.onnx'),
    asset('tokenizer.json'),
    asset('tokenizer_config.json'),
    asset('vectors.bin'),
  ])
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
self.onmessage = async ({ data }: { data: { id: number; text: string; layout: number[] } }) => {
  try {
    const { model, vectors, tokenizer } = await (loaded ??= load())
    announce('正在比较语义和关键词…')
    const vector = await encode(ort, model, tokenizer, data.text)
    let offset = 0
    function cosine() {
      let value = 0
      for (const x of vector) value += x * vectors[offset++]
      return value
    }
    const scores = data.layout.map((n) => {
      const original = cosine()
      return n === 2 ? Math.max(original, original * 0.28 + cosine() * 0.72) : original
    })
    if (offset !== vectors.length || !scores.every(Number.isFinite)) throw new Error('索引不匹配')
    self.postMessage({ id: data.id, scores })
  } catch {
    self.postMessage({ id: data.id, failed: true })
  }
}
