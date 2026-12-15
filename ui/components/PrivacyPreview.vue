<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { EyeOff, Undo2, ShieldCheck } from '@lucide/vue'
import Dialog from './Dialog.vue'
import { configured } from '../lib/api'
import { redact } from '../lib/safety'

const props = defineProps<{ initial: string }>()
const emit = defineEmits<{ close: []; apply: [text: string] }>()
const editor = ref<HTMLTextAreaElement>()
const trail = ref([props.initial])
const text = computed(() => trail.value.at(-1)!)
const selection = ref<[number, number]>([0, 0])
const changed = computed(() => trail.value.length > 1)
const canHide = computed(() => {
  const value = text.value.slice(...selection.value)
  return !!value.trim() && !/[【】]/.test(value)
})

function readSelection() {
  const box = editor.value
  if (box) selection.value = [box.selectionStart, box.selectionEnd]
}
function resetSelection() {
  selection.value = [0, 0]
  nextTick(() => editor.value?.setSelectionRange(0, 0))
}
function hide() {
  if (!canHide.value) return
  const [start, end] = selection.value
  const masked = text.value.slice(0, start) + '【隐私已隐藏】' + text.value.slice(end)
  trail.value.push(redact(masked).text)
  resetSelection()
}
function undo() {
  if (changed.value) trail.value.pop()
  resetSelection()
}
</script>
<template>
  <Dialog title="脱敏预览" @close="emit('close')">
    <p class="subtle">
      截图留在本机。点击「开始检测」后，以下文字将发送到检测服务{{
        configured === false ? '，当前使用本地规则。' : '，可能由 DeepSeek 辅助分析。'
      }}
    </p>
    <label class="field">
      待发送的文字
      <textarea
        ref="editor"
        class="control"
        :value="text"
        readonly
        spellcheck="false"
        rows="5"
        aria-describedby="preview-help"
        @select="readSelection"
        @keyup="readSelection"
        @mouseup="readSelection"
      ></textarea>
    </label>
    <p id="preview-help" class="fine">
      自动处理可能有遗漏。可选中姓名、住址等内容，再点「隐藏选中内容」。
    </p>
    <div class="actions">
      <button class="chip" :disabled="!canHide" @mousedown.prevent @click="hide">
        <EyeOff :size="16" />
        隐藏选中内容
      </button>
      <button class="link" :disabled="!changed" @click="undo">
        <Undo2 />
        撤销
      </button>
      <span role="status" class="fine" v-if="changed">已手动隐藏 {{ trail.length - 1 }} 处</span>
    </div>
    <button class="btn full" @click="emit('apply', text)">
      <ShieldCheck :size="18" />
      应用并返回输入框
    </button>
    <p class="fine centered">应用后会替换输入框里的原文，此时不会发送。</p>
  </Dialog>
</template>
<style scoped>
.field {
  margin: 18px 0 8px;
}
.control {
  background: #f6f9fe;
  line-height: 1.8;
  cursor: text;
  -webkit-user-select: text;
  user-select: text;
}
.actions {
  margin: 14px 0 24px;
  gap: 15px;
}
.chip {
  min-height: 36px;
}
.centered {
  margin-top: 10px;
}
</style>
