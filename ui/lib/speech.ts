import { ref, onScopeDispose } from 'vue'

export function useReading() {
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const reading = ref('')
  const possible = ref(false)
  const engine = window.speechSynthesis
  const voices = () => engine.getVoices().filter((v) => v.localService && /^zh|^cmn/i.test(v.lang))
  const sync = () => (possible.value = !!voices().length)
  if (supported) {
    sync()
    engine.addEventListener('voiceschanged', sync)
  }
  function stop() {
    if (supported && reading.value) engine.cancel()
    reading.value = ''
  }
  function toggle(text: string) {
    const current = reading.value
    stop()
    if (!possible.value || current === text) return
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.voice = voices().find((v) => /CN/i.test(v.lang)) || voices()[0]
    if (!utterance.voice) return
    utterance.onend = utterance.onerror = () => {
      if (reading.value === text) reading.value = ''
    }
    reading.value = text
    engine.speak(utterance)
  }
  onScopeDispose(() => {
    stop()
    if (supported) engine.removeEventListener('voiceschanged', sync)
  })
  return { possible, toggle, reading, stop }
}
