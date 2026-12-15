import { ref, onScopeDispose } from 'vue'
import type { News, Question, Scenario } from './types'

export async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController()
  function stop() {
    controller.abort()
  }
  if (signal?.aborted) stop()
  signal?.addEventListener('abort', stop)
  const timer = setTimeout(stop, body ? 55000 : 12000)
  try {
    const response = await fetch('/api/' + path, {
      method: body ? 'POST' : 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new Error('没有连上明辨服务，请检查本地服务是否已启动。')
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || '服务暂时不可用，请稍后重试。')
    return result as T
  } catch (e) {
    if (controller.signal.aborted)
      throw new Error(signal?.aborted ? '已取消' : '等待超时，请检查网络后重试。')
    if (e instanceof TypeError) throw new Error('连接失败，请检查网络后重试。')
    throw e
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', stop)
  }
}
export const errorText = (e: unknown) => (e instanceof Error ? e.message : '暂时无法完成，请稍后重试。')
export const isModel = (provider: string) => /模型|deepseek/i.test(provider)
export const configured = ref<boolean | null>(null)
export const unavailable = ref(false)
export async function health() {
  try {
    const info = await request<{ model_configured: boolean }>('health')
    configured.value = info.model_configured
  } catch {
    configured.value = null
    unavailable.value = true
  }
}
// Share read-only data between views. Failed loads remain retryable.
function collection<T>(path: string, key: string) {
  const data = ref<T[]>([]) as import('vue').Ref<T[]>
  const error = ref(''),
    busy = ref(false)
  async function load() {
    if (data.value.length || busy.value) return
    busy.value = true
    error.value = ''
    try {
      const result = await request<Record<string, T[]>>(path)
      if (!result[key]?.length) throw new Error('暂无内容，请稍后重试。')
      data.value = result[key]
    } catch (e) {
      error.value = errorText(e)
    } finally {
      busy.value = false
    }
  }
  return () => {
    void load()
    return { data, busy, error, load }
  }
}
export const useNews = collection<News>('news', 'cases')
export const useScenarios = collection<Scenario>('scenarios', 'scenarios')
export const useQuiz = collection<Question>('challenges', 'questions')

// A request belongs to one view and one attempt. Ignore late completions after navigation.
export function useTask() {
  const busy = ref(false),
    error = ref('')
  let active: AbortController | undefined
  function cancel() {
    active?.abort()
    active = undefined
    busy.value = false
  }
  onScopeDispose(cancel)
  async function run<T>(task: (signal: AbortSignal) => Promise<T>, apply: (result: T) => void) {
    if (busy.value) return
    error.value = ''
    busy.value = true
    const job = (active = new AbortController())
    try {
      const result = await task(job.signal)
      if (!job.signal.aborted) apply(result)
    } catch (e) {
      if (!job.signal.aborted) error.value = errorText(e)
    } finally {
      if (active === job) {
        busy.value = false
        active = undefined
      }
    }
  }
  return { busy, error, cancel, run }
}
