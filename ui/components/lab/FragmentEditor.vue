<script setup lang="ts">
import { computed, ref } from 'vue'
import { ImagePlus, LoaderCircle, ShieldCheck } from '@lucide/vue'
import Dialog from '../Dialog.vue'
import { useTask } from '../../lib/api'
import { channels, type Channel, type Fragment } from '../../lib/lab/bridge'
import { redact } from '../../lib/safety'
const props = defineProps<{ initial?: Fragment }>()
const emit = defineEmits<{ close: []; save: [fragment: Fragment] }>()
const text = ref(props.initial?.text || '')
const source = ref<Channel>(props.initial?.channel || '聊天')
const file = ref<HTMLInputElement>(),
  state = ref('')
const redacted = computed(() => redact(text.value))
const { busy, error, run, cancel } = useTask()
function upload(image?: File) {
  if (!image || busy.value) return
  if (file.value) file.value.value = ''
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(image.type) || image.size > 12 * 1024 * 1024) {
    error.value = '请选择 12 MB 以内的 JPG、PNG 或 WebP 图片。'
    return
  }
  state.value = '正在本机识别…'
  run(
    async (signal) => {
      try {
        const { recognize } = await import('../../lib/ocr')
        const result = await recognize(image, signal, (x) => (state.value = x))
        if (!result) throw new Error()
        return result
      } catch {
        throw new Error('识别失败，请裁剪清晰的对话区域，或手动填写。')
      }
    },
    (value) => {
      text.value = (text.value.trim() ? text.value.trim() + '\n' : '') + value
      source.value = '截图'
    },
  )
}
function paste(event: ClipboardEvent) {
  const image = event.clipboardData?.files?.[0]
  if (image) {
    event.preventDefault()
    upload(image)
  }
}
function save() {
  if (!redacted.value.text || busy.value) return
  if (redacted.value.text.length > 1500) {
    error.value = '请将这条线索精简到 1,500 字以内。'
    return
  }
  emit('save', { channel: source.value, text: redacted.value.text })
}
</script>
<template>
  <Dialog :title="initial ? '编辑线索' : '添加一条线索'" @close="emit('close')">
    <label class="field mb">
      消息来自
      <select class="control" v-model="source" :disabled="busy">
        <option v-for="kind in channels" :key="kind">{{ kind }}</option>
      </select>
    </label>
    <label class="field">
      消息内容
      <textarea
        class="control"
        v-model="text"
        rows="5"
        :readonly="busy"
        placeholder="粘贴一条聊天、通话转述或截图…"
        @input="error = ''"
        @paste="paste"
      ></textarea>
    </label>
    <div class="flex-between mt mb">
      <input
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        ref="file"
        @change="upload(file?.files?.[0])"
      />
      <button v-if="!busy" class="link" @click="file?.click()">
        <ImagePlus />
        识别截图
      </button>
      <button v-else class="link" @click="cancel">
        <LoaderCircle class="spin" />
        {{ state }} · 取消
      </button>
      <span :class="['fine', redacted.text.length > 1500 ? 'danger-text' : '']">
        {{ redacted.text.length }} / 1500
      </span>
    </div>
    <p v-if="error" class="alert mb" role="alert">{{ error }}</p>
    <div class="note mb">
      <ShieldCheck :size="16" />
      线索只在当前页使用。{{
        source === '截图' ? '请校对识别结果。' : ''
      }}请移除姓名、学校等隐私，再加入拼图。
      <details v-if="redacted.items.length">
        <summary>预览脱敏内容</summary>
        <p>{{ redacted.text }}</p>
      </details>
    </div>
    <button class="btn full" :disabled="busy || !redacted.text" @click="save">
      {{ initial ? '保存修改' : '加入拼图' }}
    </button>
  </Dialog>
</template>
<style scoped>
summary {
  cursor: pointer;
  color: var(--darkblue);
  font-weight: 600;
  margin-top: 7px;
}
details p {
  max-height: 150px;
  overflow: auto;
  margin-top: 4px;
}
</style>
