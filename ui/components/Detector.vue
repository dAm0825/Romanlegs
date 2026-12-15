<script setup lang="ts">
import { computed, ref, nextTick, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import {
  ImagePlus,
  Clipboard,
  ScanLine,
  LoaderCircle,
  X,
  ShieldCheck,
  TriangleAlert,
  LockKeyhole,
  ChevronRight,
} from '@lucide/vue'
import { samples } from '../lib/topics'
import { redact, clues } from '../lib/safety'
import { draft, imageDraft, saveReport, progress, notify } from '../lib/store'
import { interpret, classify } from '../lib/triage'
import type { RiskReport } from '../lib/types'
import { useTask, request, configured } from '../lib/api'
const PrivacyPreview = defineAsyncComponent(() => import('./PrivacyPreview.vue'))
const previewOpen = ref(false)
function applyPreview(text: string) {
  previewOpen.value = false
  load(text, imageDraft.value)
  changed.value = true
}
const props = defineProps<{ compact?: boolean }>()
const router = useRouter()
const { busy, run, error, cancel } = useTask()
const input = ref<HTMLTextAreaElement>(),
  file = ref<HTMLInputElement>()
const dragging = ref(false),
  ocrStatus = ref(''),
  changed = ref(false)
const retain = ref(progress.value.profile.save)
const cleaned = computed(() => redact(draft.value))
const signals = computed(() => [...new Set(clues(cleaned.value.text).map((x) => x.label))])
const instant = computed(() => {
  const all = clues(cleaned.value.text)
  if (!all.length || classify(cleaned.value.text) === 'notice') return ''
  return (all.find((item) => item.label === '诱导付款' || item.label === '索取隐私') || all[0]).tip
})
const urgentHelp = computed(() => ['money', 'access'].includes(classify(draft.value) || ''))
const localPreview = computed(() => cleaned.value.items.reduce((n, i) => n + i.count, 0))
const sampleCount = computed(() => (props.compact ? 3 : 6))
function load(text: string, image = false) {
  if (busy.value) return
  draft.value = text
  imageDraft.value = image
  changed.value = false
  error.value = ''
  nextTick(() => input.value?.focus({ preventScroll: true }))
}
function help() {
  window.dispatchEvent(new CustomEvent('emergency', { detail: classify(draft.value) }))
}
async function paste() {
  try {
    if (!navigator.clipboard?.readText) throw new Error()
    const text = await navigator.clipboard.readText()
    if (!text) {
      notify('剪贴板没有文字。如需识别截图，请直接粘贴到输入框。')
      return
    }
    load(text)
  } catch {
    input.value?.focus()
    notify('请在输入框中按 Ctrl / ⌘ + V 或长按粘贴。')
  }
}
function fromClipboard(event: ClipboardEvent) {
  const item = event.clipboardData?.files?.[0]
  if (item) {
    event.preventDefault()
    importFile(item)
  }
}
async function importFile(item?: File) {
  dragging.value = false
  if (file.value) file.value.value = ''
  if (!item || busy.value) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(item.type) || item.size > 12 * 1024 * 1024) {
    error.value = '请选择 12 MB 以内的 JPG、PNG 或 WebP 截图。'
    return
  }
  ocrStatus.value = '正在启动本机文字识别…'
  await run(
    async (signal) => {
      try {
        const { recognize } = await import('../lib/ocr')
        const text = await recognize(item, signal, (s) => (ocrStatus.value = s))
        if (!text) throw new Error()
        return text
      } catch {
        throw new Error('未能提取文字，请裁剪清晰的聊天区域后重试，或直接粘贴文字。')
      }
    },
    (text) => {
      draft.value = draft.value.trim() ? [draft.value, text].join('\n') : text
      imageDraft.value = true
      changed.value = false
      nextTick(() => input.value?.focus())
    },
  )
}
function detect() {
  if (busy.value) return
  const { text, items } = cleaned.value
  if (text.length < 8 || draft.value.trim().length < 8) {
    if (urgentHelp.value) {
      help()
      return
    }
    error.value = '请提供至少 8 个字符，最好包含对方的身份和具体要求。'
    input.value?.focus()
    return
  }
  if (draft.value.length > 20000 || text.length > 20000) {
    error.value = '消息过长，请精简到 20,000 字以内。'
    return
  }
  ocrStatus.value = ''
  run(
    (signal) => request<RiskReport>('detect', { message: text }, signal),
    (r) => {
      saveReport(
        interpret({
          ...r,
          redactions: [...items, ...r.redactions],
          source_message: text,
          input: imageDraft.value ? 'image' : 'text',
          done: [],
          private: !retain.value,
        }),
      )
      draft.value = ''
      imageDraft.value = false
      router.push('/report/' + r.id)
    },
  )
}
function onInput() {
  error.value = ''
  changed.value = true
  if (!draft.value) imageDraft.value = false
}
</script>
<template>
  <div class="detector" :class="{ compact }">
    <div
      class="writer"
      :class="{ dragging }"
      @drop.prevent="importFile($event.dataTransfer?.files[0])"
      @dragover.prevent="dragging = true"
      @dragleave.self="dragging = false"
    >
      <textarea
        ref="input"
        v-model="draft"
        :readonly="busy"
        aria-label="可疑消息内容"
        maxlength="20000"
        placeholder="粘贴可疑聊天、短信，或上传截图…"
        @input="onInput"
        @paste="fromClipboard"
        @keydown.ctrl.enter.prevent="detect"
        @keydown.meta.enter.prevent="detect"
      ></textarea>
      <button v-if="draft && !busy" class="icon-button clear" aria-label="清空消息" @click="load('')">
        <X />
      </button>
      <div class="writer-actions">
        <input
          type="file"
          ref="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          @change="importFile(file?.files?.[0])"
        />
        <button
          class="tool"
          :disabled="busy"
          @click="file?.click()"
          title="截图仅在本机识别，不会上传原图"
        >
          <ImagePlus />
          上传截图
        </button>
        <span class="bar"></span>
        <button class="tool" :disabled="busy" @click="paste">
          <Clipboard />
          粘贴
          <span>文本</span>
        </button>
        <button class="btn go" @click="detect" :disabled="busy">
          <ScanLine />
          开始检测
        </button>
      </div>
      <div v-if="busy" class="wait" role="status">
        <LoaderCircle class="spin" />
        <div>
          <strong>{{ ocrStatus || '正在分析可疑话术…' }}</strong>
          <p>
            {{
              ocrStatus
                ? '原图只在本机处理'
                : signals.length
                  ? '本机已标记：' + signals.slice(0, 3).join('、')
                  : '正在匹配知识库和公开案例'
            }}
          </p>
        </div>
        <button class="link" @click="cancel">取消</button>
      </div>
      <div class="drag" v-if="dragging">松开即可在本机识别截图</div>
    </div>
    <div v-if="busy && !ocrStatus && instant && !urgentHelp" class="note mt">
      <b>本机预检 ·</b>
      {{ instant }}
    </div>
    <div v-if="error" class="alert mt" role="alert">{{ error }}</div>
    <div v-if="urgentHelp" class="alert mt flex-between">
      <span>
        {{
          classify(draft) === 'access'
            ? '请立即停止共享，保护账户安全。'
            : '如已转账，先联系银行止付并报警。'
        }}
      </span>
      <button class="link" @click="help">
        紧急帮助
        <ChevronRight />
      </button>
    </div>
    <div v-if="imageDraft && !changed && !busy" class="note mt">
      <TriangleAlert :size="16" />
      请先校对识别结果，删除姓名等隐私，再点击检测。
    </div>
    <div v-if="(draft || !compact) && !busy" class="under">
      <button v-if="draft.trim()" class="fine flex preview-link" @click="previewOpen = true">
        <LockKeyhole :size="14" />
        {{ configured === false ? '本地分析' : '可能由云端分析' }} ·
        <b>脱敏预览{{ localPreview ? ' (' + localPreview + ')' : '' }}</b>
      </button>
      <span v-else class="fine flex">
        <LockKeyhole :size="14" />
        提交前请删除真实姓名、密码等隐私
      </span>
      <PrivacyPreview
        v-if="previewOpen"
        :initial="cleaned.text"
        @close="previewOpen = false"
        @apply="applyPreview"
      />
      <label class="checkbox">
        <input type="checkbox" v-model="retain" :disabled="busy" />
        本机保存报告
      </label>
    </div>
    <div class="samples" v-if="(!compact || !draft) && !busy">
      <span>{{ compact ? '试一试' : '填入示例' }}</span>
      <button
        v-for="item in samples.slice(0, sampleCount)"
        :key="item.label"
        :disabled="busy"
        :aria-pressed="draft === item.text"
        @click="load(item.text)"
      >
        {{ item.label }}
      </button>
    </div>
    <div v-if="!compact" class="tip fine">
      <ShieldCheck :size="16" />
      原图仅在浏览器识别。检测时仅提交处理后的文字，配置大模型时会由模型辅助分析。
    </div>
  </div>
</template>
<style scoped>
.writer {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 19px;
  border: 1px solid #d7e4f8;
  padding: 19px;
  background: white;
  transition:
    box-shadow 0.23s,
    border-color 0.23s;
}
.writer:focus-within,
.writer.dragging {
  border-color: #5e9bff;
  box-shadow: 0 0 0 4px #408bff15;
}
textarea {
  font-size: 16px;
  width: 100%;
  display: block;
  background: transparent;
  line-height: 1.75;
  min-height: 205px;
  outline: none;
  border: none;
  padding: 0 22px 0 1px;
  margin-bottom: 12px;
  scrollbar-width: thin;
}
.clear {
  position: absolute;
  right: 5px;
  top: 7px;
  width: 30px;
  height: 30px;
}
.clear svg {
  width: 17px;
  height: 17px;
}
.writer-actions,
.tool,
.samples,
.under,
.wait,
.tip {
  display: flex;
  align-items: center;
}
.writer-actions {
  gap: 16px;
}
.tool {
  color: #536581;
  font-size: 14px;
  min-height: 38px;
  font-weight: 500;
}
.tool svg {
  margin-right: 7px;
  width: 18px;
  height: 18px;
}
.tool:hover {
  color: var(--blue);
}
.bar {
  width: 1px;
  height: 16px;
  background: #dfe6ee;
}
.go {
  margin-left: auto;
  gap: 9px;
  padding-inline: 24px;
  font-size: 16px;
  height: 46px;
}
.go svg {
  width: 20px;
  height: 20px;
  stroke-width: 2.2;
}
.alert .link {
  flex-shrink: 0;
}
.under {
  margin-top: 12px;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.under .fine {
  gap: 5px;
  color: #4e6381;
}
.preview-link {
  min-height: 32px;
}
.preview-link b {
  color: #1a53c2;
  font-weight: 600;
}
.preview-link:hover b {
  text-decoration: underline;
}
.checkbox {
  font-size: 13px;
}
.samples {
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 18px;
  font-size: 13px;
  color: #5d728e;
}
.samples > span {
  margin-right: 2px;
}
.samples button {
  border-radius: 32px;
  background: #f4f7fd;
  min-height: 31px;
  padding: 4px 13px;
  transition:
    background 0.18s,
    color 0.18s;
  color: #425778;
  border: 1px solid #e7eef8;
}
.samples button:hover,
.samples button[aria-pressed='true'] {
  color: var(--blue);
  background: #eaf2ff;
  border-color: #b4d2ff;
}
.compact .writer {
  border-radius: 21px;
  box-shadow:
    0 12px 32px #3277d417,
    0 2px 5px #3d73d009,
    0 0 0 4px #ffffff63;
  border: 1.5px solid #bbd8ff;
  padding: 19px 18px 16px 21px;
}
.compact .writer:focus-within {
  border-color: #5291ff;
  box-shadow:
    0 12px 35px #3277d42d,
    0 0 0 4px #ffffffa8;
}
.compact textarea {
  height: 78px;
  min-height: 78px;
  resize: none;
  padding-right: 15px;
}
.compact .samples button {
  background: #ffffffa1;
  border-color: #dae6f9;
}
.compact .samples button:hover {
  background: #fff;
  border-color: #abcbf4;
}
.tip {
  margin-top: 22px;
  align-items: flex-start;
  gap: 6px;
  line-height: 1.7;
}
.tip svg {
  margin-top: 3px;
  color: var(--good);
}
.wait,
.drag {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  justify-content: center;
  gap: 16px;
  background: #f6fbfff7;
  backdrop-filter: blur(5px);
  color: var(--blue);
  padding: 18px;
}
.wait p {
  font-size: 13px;
  color: var(--text);
  margin-top: 5px;
}
.wait .link {
  flex-shrink: 0;
}
.drag {
  display: grid;
  place-content: center;
  pointer-events: none;
}
@media (max-width: 920px) {
  .writer-actions {
    gap: 12px;
  }
  .go {
    padding-inline: 16px;
    font-size: 15px;
  }
  .tool {
    font-size: 13px;
  }
  .tool svg {
    margin-right: 5px;
  }
  .compact .writer {
    padding: 16px;
  }
  .samples {
    gap: 7px;
  }
}
@media (max-width: 600px) {
  .writer,
  .compact .writer {
    padding: 14px;
    border-radius: 16px;
  }
  .compact textarea {
    height: 83px;
    min-height: 83px;
  }
  .writer-actions {
    gap: 10px;
  }
  .go {
    gap: 6px;
    height: 41px;
    min-height: 41px;
    font-size: 14px;
    padding: 8px 14px;
  }
  .go svg,
  .tool svg {
    width: 17px;
    height: 17px;
  }
  .samples {
    font-size: 12px;
    gap: 6px;
    margin-top: 14px;
  }
  .samples button {
    padding: 4px 10px;
  }
  .tool span {
    display: none;
  }
  .under {
    gap: 0;
  }
  .under .fine {
    font-size: 12px;
  }
  .checkbox {
    font-size: 12px;
    gap: 3px;
  }
  .checkbox input {
    width: 15px;
    height: 15px;
  }
  .compact .samples {
    flex-wrap: nowrap;
  }
  .wait {
    gap: 9px;
  }
  .wait p {
    font-size: 12px;
  }
  .wait strong {
    font-size: 14px;
  }
}
@media (max-width: 380px) {
  .go {
    padding-inline: 10px;
  }
  .writer-actions {
    gap: 7px;
  }
  .bar,
  .samples > span {
    display: none;
  }
  .tool {
    font-size: 12px;
  }
  .go svg {
    display: none;
  }
  .compact .samples {
    justify-content: space-between;
  }
  .samples button {
    padding: 4px 8px;
  }
}
</style>
