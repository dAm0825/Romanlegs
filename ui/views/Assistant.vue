<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowUp,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clipboard,
  LoaderCircle,
  MessagesSquare,
  Plus,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Quote,
  LockKeyhole,
} from '@lucide/vue'
import { useTask, configured, unavailable } from '../lib/api'
import { copyText, draft, imageDraft } from '../lib/store'
import { themes, isTopic, practiceLink, courseLink } from '../lib/topics'
import { redact, crisisFor, crisisHint, type Crisis } from '../lib/safety'
import { guide, inferTopic, type Exchange } from '../lib/guidance'
import { useReading } from '../lib/speech'
import Evidence from '../components/Evidence.vue'
import Dialog from '../components/Dialog.vue'
const route = useRoute(),
  router = useRouter()
const { busy, error, run, cancel } = useTask()
const { possible, toggle, reading, stop } = useReading()
const conversation = ref<Exchange[]>([]),
  pending = ref(''),
  source = ref<Exchange>()
const composer = ref<HTMLTextAreaElement>(),
  log = ref<HTMLElement>(),
  confirm = ref(false)
const context = isTopic(route.query.topic) ? themes[route.query.topic].title : '可疑消息'
const initial =
  route.query.context === 'money'
    ? '遇到' + context + '，已经转账了，怎么紧急止付？'
    : route.query.context === 'access'
      ? '遇到' + context + '，已经泄露信息了，如何保护账户？'
      : route.query.context === 'verify'
        ? '遇到' + context + '，怎样核实对方身份？'
        : ''
const input = ref(initial)
const prompts = [
  '客服让我开屏幕共享退款，靠谱吗？',
  '兼职返了 20 元，现在要垫付怎么办？',
  '室友发来熟悉的语音借钱，怎么核实？',
  '我已经转账了，怎么止付？',
]
const suggestions = computed(() =>
  conversation.value.at(-1)?.help
    ? ['需要保留哪些证据？', '如何保护账户？']
    : ['怎么核实身份？', '怎么拒绝对方？', '怎么留证？'],
)
const preview = computed(() => redact(input.value))
const danger = computed(() => crisisFor(input.value, conversation.value.at(-1)?.question))
const inFlight = computed(() => crisisFor(pending.value, conversation.value.at(-1)?.question))
function help(mode?: Crisis) {
  window.dispatchEvent(new CustomEvent('emergency', { detail: mode }))
}
function scroll() {
  nextTick(() => {
    if (log.value) log.value.scrollTop = log.value.scrollHeight
  })
}
function startOver() {
  cancel()
  stop()
  conversation.value = []
  input.value = ''
  error.value = ''
  pending.value = ''
  confirm.value = false
  composer.value?.focus()
}
async function ask(text = input.value) {
  if (busy.value) return
  const clean = redact(text)
  if (clean.text.length < 2) {
    error.value = '请再补充一点信息。'
    return
  }
  pending.value = clean.text
  input.value = ''
  stop()
  const hidden = clean.items.reduce((n, i) => n + i.count, 0)
  const promise = run(
    (signal) => guide(clean.text, conversation.value, hidden, signal),
    (answer) => {
      conversation.value.push(answer)
      if (conversation.value.length > 25) conversation.value.shift()
    },
  )
  scroll()
  await promise
  if (error.value) input.value = clean.text
  pending.value = ''
  scroll()
}
function interrupt() {
  input.value = pending.value
  cancel()
}
function analyze(question: string) {
  draft.value = question
  imageDraft.value = false
  router.push('/scan')
}
const currentTopic = computed(() => conversation.value.at(-1)?.topic || inferTopic(input.value))
</script>
<template>
  <div class="wrap view assistant">
    <section class="panel bot">
      <div class="flex-between head">
        <div class="flex">
          <img src="/art/buddy.webp" alt="" width="43" />
          <div>
            <h1>小辨 · AI 助手</h1>
            <p class="fine">
              {{
                unavailable
                  ? '暂未连接到服务'
                  : configured === null
                    ? '正在连接服务'
                    : configured
                      ? 'DeepSeek 已配置 · 请勿发送隐私'
                      : '本地模式 · 反诈知识库'
              }}
            </p>
          </div>
        </div>
        <button
          class="chip"
          @click="conversation.length || input || busy ? (confirm = true) : startOver()"
        >
          <Plus />
          新对话
        </button>
      </div>
      <div class="stream" ref="log" role="log" aria-label="本次对话" aria-live="polite">
        <div v-if="!conversation.length && !busy" class="welcome">
          <img src="/art/buddy.webp" width="84" alt="" />
          <h2>你好，我是小辨</h2>
          <p>告诉我对方是谁、让你做什么。我们一起找出可疑的地方。</p>
          <div class="prompts">
            <button v-for="q in prompts" :key="q" @click="ask(q)">
              {{ q }}
              <ArrowRight :size="16" />
            </button>
          </div>
        </div>
        <section v-for="(t, i) in conversation" :key="i" class="turn">
          <p class="user">{{ t.question }}</p>
          <div class="source-label">
            <Sparkles :size="16" />
            {{ t.provider }}
            <small v-if="t.hidden">已隐藏 {{ t.hidden }} 处信息</small>
          </div>
          <button v-if="t.help" class="alert crisis" @click="help(t.help)">
            <ShieldAlert :size="17" />
            {{ crisisHint[t.help] }} · 查看步骤
            <ChevronRight :size="15" />
          </button>
          <p class="reply">{{ t.answer }}</p>
          <div class="actions">
            <button class="link" v-if="t.evidence.length || t.cases.length" @click="source = t">
              <Quote />
              查看依据 ({{ t.evidence.length + t.cases.length }})
            </button>
            <button class="icon-button" @click="copyText(t.answer)" aria-label="复制答复">
              <Clipboard />
            </button>
            <button
              v-if="possible"
              class="icon-button"
              @click="toggle(t.answer)"
              :aria-label="reading === t.answer ? '停止朗读' : '朗读答复'"
            >
              <VolumeX v-if="reading === t.answer" />
              <Volume2 v-else />
            </button>
          </div>
          <div v-if="t.topic" class="actions">
            <RouterLink class="chip" :to="practiceLink(t.topic)">
              <MessagesSquare />
              练习{{ themes[t.topic].title }}
            </RouterLink>
            <RouterLink class="chip" :to="courseLink(themes[t.topic].course)">
              <BookOpen />
              查看短课
            </RouterLink>
          </div>
        </section>
        <div v-if="busy">
          <p class="user">{{ pending }}</p>
          <button v-if="inFlight" class="alert crisis" @click="help(inFlight)">
            {{ crisisHint[inFlight] }} · 查看步骤
          </button>
          <div class="flex mt running">
            <LoaderCircle :size="18" class="spin" />
            正在检索资料，整理核验建议…
            <button class="link" @click="interrupt">取消</button>
          </div>
        </div>
      </div>
      <div class="bottom">
        <div v-if="conversation.length && !busy" class="followups">
          <button class="chip" v-for="q in suggestions" :key="q" @click="ask(q)">{{ q }}</button>
        </div>
        <div v-if="error" role="alert" class="alert mb">
          {{ error }}
          <button class="link" @click="ask()">重试</button>
        </div>
        <button v-if="danger" @click="help(danger)" class="alert mb crisis">
          {{ crisisHint[danger] }} · 查看步骤
          <ChevronRight :size="16" />
        </button>
        <div class="box">
          <textarea
            ref="composer"
            v-model="input"
            :readonly="busy"
            maxlength="1500"
            aria-label="咨询内容"
            placeholder="说说你的疑问，注意保护隐私…"
            @input="error = ''"
            @keydown.enter.exact="!$event.isComposing && ($event.preventDefault(), ask())"
          ></textarea>
          <button class="btn" aria-label="发送问题" :disabled="busy || !input.trim()" @click="ask()">
            <ArrowUp />
          </button>
        </div>
        <p class="fine privacy">
          <LockKeyhole :size="13" />
          {{
            preview.items.length
              ? '发送前将隐藏检测到的敏感信息'
              : '本页不保存对话。回答仅供参考，请独立核实。'
          }}
        </p>
      </div>
    </section>
    <div class="stack aside">
      <section class="panel pad highlight">
        <h2 class="block-title">
          <ScanLine />
          想查一条具体消息？
        </h2>
        <p>检测原话或截图，逐句查看可疑信号和应对步骤。</p>
        <button class="btn full mt" @click="analyze(input || conversation.at(-1)?.question || '')">
          前往风险检测
          <ArrowRight :size="17" />
        </button>
      </section>
      <section class="panel pad">
        <h2 class="block-title">
          <BookOpen />
          相关资料
        </h2>
        <template v-if="conversation.length">
          <p class="fine mb">最近一问 · {{ conversation.at(-1)?.matches.join('、') || '核验参考' }}</p>
          <Evidence
            :docs="conversation.at(-1)!.evidence.slice(0, 2)"
            :articles="conversation.at(-1)!.cases.slice(0, 1)"
          />
          <RouterLink v-if="currentTopic" :to="practiceLink(currentTopic)" class="link mt">
            演练{{ themes[currentTopic].title }}
            <ArrowRight />
          </RouterLink>
        </template>
        <template v-else>
          <p class="fine mb">提问后，这里会显示相关知识和报道。也可以从这些主题开始。</p>
          <RouterLink
            v-for="item in [
              { id: 'red-lines', name: '高风险操作红线' },
              { id: 'verification', name: '怎样核实对方身份' },
              { id: 'voice', name: '识别 AI 拟声求助' },
            ]"
            :key="item.id"
            :to="courseLink(item.id)"
            class="quick flex-between"
          >
            {{ item.name }}
            <ChevronRight :size="16" />
          </RouterLink>
        </template>
      </section>
      <button class="urgent flex" @click="help(danger || inFlight || conversation.at(-1)?.help)">
        <ShieldAlert :size="17" />
        已经转账或泄露信息？紧急帮助
      </button>
    </div>
    <Dialog v-if="source" title="本次回答的核验资料" @close="source = undefined">
      <p class="fine mb">匹配线索 · {{ source.matches.join('、') || '上下文检索' }}</p>
      <Evidence :docs="source.evidence" :articles="source.cases" />
    </Dialog>
    <Dialog v-if="confirm" title="开始新对话？" @close="confirm = false">
      <p class="subtle mb">当前问题和回复会清空，无法恢复。</p>
      <div class="actions">
        <button class="btn" @click="startOver">新对话</button>
        <button class="btn soft" @click="confirm = false">保留对话</button>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.assistant {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(304px, 30%);
  gap: 23px;
  align-items: start;
  padding-top: 30px;
}
.bot {
  height: clamp(650px, calc(100dvh - 138px), 980px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.head {
  padding: 17px 25px;
  border-bottom: 1px solid var(--line);
}
.head h1 {
  font-size: 18px;
}
.head .flex {
  gap: 12px;
}
.head img,
.welcome img {
  border-radius: 50%;
}
.head .fine {
  font-size: 12px;
  margin-top: 2px;
}
.stream {
  flex: 1;
  overflow: auto;
  padding: 26px 32px;
  scrollbar-width: thin;
  background: linear-gradient(#f3f8ff, white 235px);
  overscroll-behavior: contain;
}
.welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  text-align: center;
}
.welcome img {
  box-shadow:
    0 0 0 5px #fff,
    0 8px 20px #3766d330;
  margin: 5px 0 21px;
}
.welcome h2 {
  font-size: 26px;
}
.welcome p {
  margin: 10px 0 26px;
  color: var(--muted);
}
.prompts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  max-width: 710px;
  width: 100%;
}
.prompts button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 16px;
  font-size: 14px;
  text-align: left;
  color: var(--text);
  border-radius: 14px;
  border: 1px solid var(--line);
  background: #f9fbff;
  transition: all 0.2s;
}
.prompts button:hover {
  border-color: #b9d1ff;
  background: #f1f7ff;
  color: var(--blue);
}
.prompts svg {
  color: var(--blue);
}
.bottom {
  padding: 8px 28px 15px;
}
.box {
  display: flex;
  align-items: end;
  padding: 13px 14px 13px 18px;
  border: 1px solid #c1d9ff;
  box-shadow: 0 4px 22px #3278ff0d;
  border-radius: 17px;
  gap: 10px;
}
.box:focus-within {
  border-color: #4484f8;
}
.box textarea {
  flex: 1;
  min-width: 0;
  resize: none;
  border: none;
  outline: none;
  font-size: 16px;
  height: 65px;
}
.box .btn {
  border-radius: 50%;
  width: 42px;
  height: 42px;
  min-height: 42px;
  padding: 0;
  flex: none;
}
.privacy {
  font-size: 12px;
  text-align: center;
  margin-top: 10px;
}
.privacy svg {
  margin-right: 4px;
}
.followups {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
  overflow-x: auto;
  scrollbar-width: thin;
}
.followups .chip,
.turn .chip {
  font-size: 13px;
  min-height: 32px;
  padding: 5px 12px;
}
.user,
.reply {
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.user {
  width: fit-content;
  max-width: 81%;
  padding: 11px 17px;
  margin: 0 0 20px auto;
  background: #2666ea;
  color: white;
  border-radius: 16px 4px 16px 16px;
}
.source-label,
.running,
.urgent {
  color: var(--blue);
  font-size: 14px;
  font-weight: 600;
}
.source-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 9px;
}
.source-label small {
  color: var(--muted);
  font-weight: 400;
}
.turn {
  margin-bottom: 22px;
}
.turn:last-child {
  margin-bottom: 0;
}
.turn .actions {
  margin-top: 7px;
}
.turn .link {
  font-size: 13px;
}
.turn .icon-button svg {
  width: 16px;
}
.crisis {
  margin: 10px 0;
  display: flex;
  align-items: center;
  gap: 5px;
  text-align: left;
}
.highlight {
  background: linear-gradient(120deg, #f6fdff, #ebf1ff);
  color: var(--text);
}
.highlight h2 {
  color: var(--ink);
}
.quick {
  font-size: 14px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
}
.quick:hover {
  color: var(--blue);
}
.urgent {
  justify-content: center;
  color: #bb4724;
}
@media (max-width: 900px) {
  .assistant {
    grid-template-columns: minmax(0, 1fr);
    padding: 18px 0;
  }
  .aside {
    display: none;
  }
  .bot {
    height: calc(100dvh - 101px);
    min-height: 535px;
  }
}
@media (max-width: 620px) {
  .assistant {
    width: 100%;
    padding: 0;
  }
  .bot {
    height: calc(100dvh - 60px);
    min-height: 480px;
    border: 0;
    border-radius: 0;
  }
  .head {
    padding: 12px 17px;
  }
  .head img {
    width: 36px;
  }
  .head h1 {
    font-size: 16px;
  }
  .head .fine {
    font-size: 11px;
  }
  .stream {
    padding: 17px;
  }
  .welcome img {
    width: 66px;
    margin: 6px 0 15px;
  }
  .welcome h2 {
    font-size: 22px;
  }
  .welcome p {
    font-size: 14px;
    margin: 8px 0 19px;
  }
  .prompts {
    grid-template-columns: 1fr;
    gap: 9px;
  }
  .prompts button {
    font-size: 13px;
    padding: 12px;
  }
  .bottom {
    padding: 9px 15px 12px;
  }
  .box {
    padding: 10px 12px;
  }
  .box .btn {
    height: 37px;
    width: 37px;
    min-height: 37px;
  }
  .box textarea {
    height: 52px;
  }
  .privacy {
    font-size: 11px;
    margin-top: 6px;
  }
  .reply {
    font-size: 15px;
  }
  .head .chip {
    font-size: 12px;
  }
  .user {
    max-width: 90%;
  }
  .followups {
    gap: 6px;
  }
  .followups .chip {
    padding: 4px 8px;
    font-size: 12px;
  }
}
</style>
