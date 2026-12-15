import type * as Runtime from 'onnxruntime-web'
import type { Tokenizer } from '@huggingface/tokenizers'

// The indexer and the browser must agree on WordPiece, CLS pooling and L2 normalization.
export async function encode(
  ort: typeof Runtime,
  model: Runtime.InferenceSession,
  tokenizer: Tokenizer,
  text: string,
) {
  const { ids } = tokenizer.encode(text)
  const input = ids.length <= 512 ? ids : [...ids.slice(0, 250), ...ids.slice(-262)]
  const tensor = (values: number[]) =>
    new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, values.length])
  const output = await model.run({
    input_ids: tensor(input),
    attention_mask: tensor(input.map(() => 1)),
    token_type_ids: tensor(input.map(() => 0)),
  })
  const raw = output.last_hidden_state
  const cls = (raw.data as Float32Array).slice(0, 512)
  raw.dispose()
  const norm = Math.hypot(...cls)
  if (!Number.isFinite(norm) || !norm) throw new Error('无法提取语义特征')
  return cls.map((x) => x / norm)
}
