<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { Camera, LoaderCircle } from '@lucide/vue'
import { decode } from '../../lib/lab/readCode'
import Dialog from '../Dialog.vue'
const video = ref<HTMLVideoElement>()
const message = ref('等待摄像头授权…')
const error = ref('')
const emit = defineEmits<{ close: []; read: [value: string] }>()
let stream: MediaStream | undefined
let next: ReturnType<typeof setTimeout>
let done = false
function stop() {
  done = true
  clearTimeout(next)
  stream?.getTracks().forEach((t) => t.stop())
  if (video.value) video.value.srcObject = null
}
function cancel() {
  stop()
  emit('close')
}
function hide() {
  if (document.hidden) cancel()
}
function inspect() {
  const frame = video.value
  if (!frame || done) return
  try {
    const text = frame.readyState >= 2 && decode(frame, frame.videoWidth, frame.videoHeight, 800)
    if (text) {
      stop()
      emit('read', text)
      return
    }
  } catch {
    stop()
    error.value = '该设备无法读取画面，请改用截图。'
    return
  }
  next = setTimeout(inspect, 360)
}
onMounted(async () => {
  document.addEventListener('visibilitychange', hide)
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    })
    if (done || !video.value) {
      stop()
      return
    }
    video.value.srcObject = stream
    await video.value.play()
    if (done) return
    message.value = '请将单个二维码放入画面。识别后会自动关闭摄像头。'
    inspect()
  } catch {
    stop()
    error.value = '摄像头未授权或不可用，请上传二维码图片。'
  }
})
onBeforeUnmount(() => {
  stop()
  document.removeEventListener('visibilitychange', hide)
})
</script>
<template>
  <Dialog title="本机扫码" @close="cancel">
    <p class="alert mb" v-if="error" role="alert">{{ error }}</p>
    <template v-else>
      <video ref="video" autoplay muted playsinline aria-label="取景画面"></video>
      <p class="flex fine mt mb" role="status">
        <LoaderCircle class="spin" :size="15" />
        {{ message }}
      </p>
      <p class="fine mb">
        <Camera :size="15" />
        只识别当前画面，不录制、不上传。
      </p>
    </template>
    <button class="btn soft full" @click="cancel">关闭扫码</button>
  </Dialog>
</template>
<style scoped>
video {
  width: 100%;
  max-height: 45dvh;
  object-fit: contain;
  border-radius: 16px;
  background: #182747;
}
</style>
