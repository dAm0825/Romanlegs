import { ref, watch, computed, onScopeDispose, type Ref } from 'vue'
import { layout, retrieve } from './library'

export function useLocalSearch(query: Ref<string>) {
  const loading = ref(''),
    error = ref(''),
    scores = ref<number[]>()
  const enabled = ref(false)
  let worker: Worker | undefined
  let current = 0
  let timer: ReturnType<typeof setTimeout>
  let debounce: ReturnType<typeof setTimeout>
  function stop() {
    current++
    clearTimeout(timer)
    clearTimeout(debounce)
    worker?.terminate()
    worker = undefined
    enabled.value = false
    loading.value = ''
    scores.value = undefined
    error.value = ''
  }
  function fallback() {
    stop()
    error.value = '本机语义模型未能启动。仍可使用关键词检索，或重试加载。'
  }
  function run() {
    if (!query.value) return
    clearTimeout(timer)
    clearTimeout(debounce)
    enabled.value = true
    error.value = ''
    loading.value = '准备本机检索…'
    const id = ++current
    timer = setTimeout(fallback, 60000)
    try {
      if (!worker) {
        const thread = new Worker(new URL('./semantic.worker.ts', import.meta.url), { type: 'module' })
        worker = thread
        thread.onerror = () => {
          if (thread === worker) fallback()
        }
        thread.onmessage = ({ data }) => {
          if (thread !== worker) return
          if (data.label) {
            loading.value = data.label
            return
          }
          if (data.id !== current) return
          if (data.failed) {
            fallback()
            return
          }
          clearTimeout(timer)
          scores.value = data.scores
          loading.value = ''
        }
      }
      worker.postMessage({ id, text: query.value, layout })
    } catch {
      fallback()
    }
  }
  watch(
    query,
    (text) => {
      current++
      clearTimeout(timer)
      clearTimeout(debounce)
      scores.value = undefined
      if (!text) {
        stop()
        return
      }
      if (enabled.value) {
        loading.value = '资料已更新，正在重新匹配…'
        debounce = setTimeout(run, 220)
      }
    },
    { flush: 'sync' },
  )
  onScopeDispose(stop)
  const results = computed(() => retrieve(query.value, scores.value))
  return { results, neural: computed(() => !!scores.value), loading, error, run, stop }
}
