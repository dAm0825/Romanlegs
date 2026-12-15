<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  RotateCcw,
  Lightbulb,
  Send,
  LoaderCircle,
  Check,
  BookOpen,
  Volume2,
  VolumeX,
  ShieldCheck,
  PhoneOff,
  Sparkles,
  Undo2,
  TriangleAlert,
} from '@lucide/vue'
import { useRoute } from 'vue-router'
import { takeExcerpt } from '../lib/replay'
import { themes, art, courseLink, type Topic } from '../lib/topics'
import { useScenarios, request, useTask, configured } from '../lib/api'
import { progress } from '../lib/store'
import { localScenes, script, historyOf, promptHint, phases, review, type Turn } from '../lib/training'
import { redact } from '../lib/safety'
import { useReading } from '../lib/speech'
import Dialog from './Dialog.vue'
import type { Feedback } from '../lib/types'
const props = defineProps<{ topic: Topic }>()
const theme = themes[props.topic]
const excerpt = useRoute().query.from === 'excerpt' ? takeExcerpt(props.topic) : ''
const { data: scenarios, error: loadError, load } = useScenarios()
const { busy, error, run, cancel } = useTask()
const { toggle, possible, stop, reading } = useReading()
const local = localScenes[props.topic]
const scenario = computed(() => local || scenarios.value.find((s) => s.id === props.topic))
const turns = ref<Turn[]>([]),
  input = ref(''),
  retry = ref<Turn>(),
  confirm = ref(false),
  hint = ref(false),
  finished = ref(false)
const len = computed(() => turns.value.length)
const turn = computed(() => Math.min(2, len.value))
const latest = computed(() => turns.value.at(-1))
const incoming = computed(() => latest.value?.next || excerpt || scenario.value?.opening || '')
const score = computed(() =>
  len.value ? Math.round(turns.value.reduce((sum, t) => sum + t.points, 0) / len.value) : 0,
)
const log = ref<HTMLElement>(),
  compose = ref<HTMLTextAreaElement>(),
  coach = ref<HTMLElement>()
let session = Date.now()
const attempt = ref(0)
const improvement = ref('')
function scroll() {
  nextTick(() => {
    if (log.value) log.value.scrollTop = log.value.scrollHeight
  })
}
watch([busy, incoming, finished], scroll)
function send() {
  if (!input.value.trim() || busy.value || !scenario.value || finished.value) return
  stop()
  const user = redact(input.value).text
  const current = incoming.value
  const history = historyOf(turns.value, current, user)
  run(
    (signal) =>
      local
        ? Promise.resolve({
            provider: '本地情景引擎',
            reply: '',
            feedback: '',
            safer_reply: '',
            risk_delta: 0,
            finished: false,
          })
        : request<Feedback>('practice', { scenario_id: props.topic, history }, signal),
    (data) => {
      const entry = review(props.topic, scenario.value!, len.value, current, user, data)
      improvement.value = retry.value
        ? '改写前「' + retry.value.rating + '」 → 现在「' + entry.rating + '」'
        : ''
      turns.value.push(entry)
      input.value = ''
      hint.value = false
      retry.value = undefined
      if (len.value >= 3) complete()
      else scroll()
    },
  )
}
function complete() {
  stop()
  finished.value = true
  if (len.value === 3) {
    const record = {
      id: session,
      scenario: props.topic,
      score: score.value,
      date: new Date().toISOString(),
      missed: turns.value.flatMap((t, i) => (t.rating === '稳妥' ? [] : [i])),
    }
    progress.value.practice = [
      record,
      ...progress.value.practice.filter((item) => item.id !== session),
    ].slice(0, 60)
  }
  window.scrollTo({ top: 0 })
}
function rewind(index: number) {
  stop()
  retry.value = turns.value[index]
  turns.value = turns.value.slice(0, index)
  finished.value = false
  attempt.value++
  hint.value = false
  input.value = ''
  error.value = ''
  improvement.value = ''
  scroll()
  nextTick(() => compose.value?.focus({ preventScroll: true }))
  window.scrollTo({ top: 0 })
}
function reset() {
  cancel()
  stop()
  retry.value = undefined
  confirm.value = false
  finished.value = false
  hint.value = false
  improvement.value = ''
  turns.value = []
  attempt.value = 0
  input.value = ''
  error.value = ''
  session = Date.now()
  window.scrollTo({ top: 0 })
}
function fill() {
  input.value = script(props.topic, turn.value)
  compose.value?.focus()
}
</script>
<template>
  <div>
    <div class="flex-between mb">
      <RouterLink to="/practice" class="back">
        <ArrowLeft />
        所有场景
      </RouterLink>
      <button v-if="!finished" class="back" @click="len || input ? (confirm = true) : reset()">
        <RefreshCw />
        重新开始
      </button>
    </div>
    <div v-if="loadError && !local" class="panel empty">
      <p>{{ loadError }}</p>
      <button class="btn" @click="load">重新加载</button>
    </div>
    <div v-else-if="!scenario" class="empty">
      <LoaderCircle class="spin" />
      正在载入场景
    </div>
    <template v-else-if="!finished">
      <div class="page-title">
        <div class="flex">
          <h1>{{ theme.title }}</h1>
          <span class="pill" :class="theme.tint">{{ excerpt ? '原句演练' : '模拟对话' }}</span>
        </div>
        <div class="timeline">
          <div v-for="(phase, i) in phases" :key="phase" :class="{ on: i <= turn }">
            <b>
              <Check v-if="i < turn" :size="14" />
              <template v-else>{{ i + 1 }}</template>
            </b>
            {{ phase }}
          </div>
        </div>
      </div>
      <div class="arena split">
        <section class="panel chat">
          <div class="chat-head flex-between">
            <div class="flex">
              <img :src="art(theme.art)" width="52" alt="" />
              <div>
                <h2>{{ theme.role }}</h2>
                <p class="fine">
                  {{ excerpt && !len ? '你的原句' : '虚构角色' }} · 第 {{ turn + 1 }} / 3 轮
                </p>
              </div>
            </div>
            <button class="chip end" :disabled="busy" @click="complete">
              <PhoneOff />
              结束对话
            </button>
          </div>
          <div ref="log" class="conversation" aria-live="polite">
            <p class="chat-tip">演练中请勿填写真实的个人或支付信息</p>
            <div v-for="(t, i) in turns" :key="i" class="pair">
              <div class="bubble">{{ t.incoming }}</div>
              <div class="mine bubble">{{ t.user }}</div>
              <div class="rating" :class="t.rating === '稳妥' ? 'safe' : 'weak'">
                <ShieldCheck v-if="t.rating === '稳妥'" :size="15" />
                <TriangleAlert v-else :size="15" />
                {{ t.rating }}
                <button :disabled="busy" @click="rewind(i)">
                  <Undo2 :size="14" />
                  改写这轮
                </button>
              </div>
            </div>
            <div class="incoming">
              <div class="bubble">{{ incoming }}</div>
              <button
                v-if="possible"
                class="icon-button"
                :aria-label="reading ? '停止朗读' : '朗读对方消息'"
                @click="toggle(incoming)"
              >
                <VolumeX v-if="reading" />
                <Volume2 v-else />
              </button>
            </div>
            <div v-if="retry" class="replay">
              上次回答「{{ retry.user }}」· {{ retry.rating }}，这次试试别的说法。
            </div>
            <div v-if="busy" class="flex thinking">
              <LoaderCircle :size="15" class="spin" />
              正在分析你的回答…
              <button class="link" @click="cancel">取消</button>
            </div>
          </div>
          <div class="composer">
            <div class="controls flex-between">
              <button class="link" @click="hint = !hint" :aria-expanded="hint">
                <Lightbulb />
                {{ hint ? '收起提示' : '给我提示' }}
              </button>
              <button
                v-if="latest"
                class="link last"
                @click="coach?.scrollIntoView({ block: 'center' })"
              >
                上轮点评
                <ArrowRight />
              </button>
              <span class="fine">{{ input.length }} / 300</span>
            </div>
            <div v-if="hint" class="note">
              <p>{{ promptHint(topic, turn) }}</p>
              <button @click="fill" class="link" :disabled="busy">
                填入参考回答
                <ArrowRight />
              </button>
            </div>
            <div class="compose-box">
              <textarea
                ref="compose"
                :readonly="busy"
                v-model="input"
                placeholder="你会怎样回复？"
                aria-label="演练回复"
                maxlength="300"
                @keydown.enter.exact="!$event.isComposing && ($event.preventDefault(), send())"
              ></textarea>
              <button class="btn" :disabled="busy || !input.trim()" @click="send">
                <Send :size="17" />
                发送
              </button>
            </div>
            <div v-if="error" class="alert mt" role="alert">
              {{ error }}
              <button class="link" @click="send">重试</button>
            </div>
          </div>
        </section>
        <aside class="stack">
          <section ref="coach" class="panel coach pad">
            <div class="flex coach-head">
              <img src="/art/buddy.webp" alt="" width="52" />
              <div>
                <h2>小辨教练</h2>
                <span class="fine">
                  {{ latest ? latest.provider : configured && !local ? 'AI 情景演练' : '本地情景演练' }}
                </span>
              </div>
            </div>
            <template v-if="latest">
              <div class="flex-between mt">
                <b>第 {{ len }} 轮反馈</b>
                <span class="pill" :class="latest.rating === '稳妥' ? 'mint' : 'orange'">
                  {{ latest.rating }}
                </span>
              </div>
              <p class="feedback">{{ latest.analysis }}</p>
              <div class="note">
                <b>可以这样说</b>
                <p>{{ latest.safer }}</p>
              </div>
              <div class="fine mt" v-if="improvement">{{ improvement }}</div>
              <button class="link mt" :disabled="busy" @click="rewind(len - 1)">
                <Undo2 />
                回到上一轮改写
              </button>
            </template>
            <template v-else>
              <h3>这一局，练什么？</h3>
              <p class="feedback">{{ scenario.goal }}</p>
              <div class="note">
                试着用自己的话回复。我会在每一轮后指出你做对的地方，以及可以改进的细节。
              </div>
            </template>
          </section>
          <div class="panel pad guide">
            <h3 class="flex">
              <Sparkles :size="18" />
              练习规则
            </h3>
            <p>三轮后复盘。每轮稳妥得 100 分，可改进得 40 分，有风险得 0 分，取均分。</p>
            <p>现实中遇到可疑要求，立即终止联系。这里也可以随时结束，不必继续应对。</p>
          </div>
        </aside>
      </div>
    </template>
    <template v-else>
      <section class="summary panel pad">
        <div class="headline">
          <img :src="art(len === 3 ? 'trophy' : 'shield')" width="116" alt="" />
          <div>
            <p class="meta">
              {{ theme.title }} · {{ len }} / 3 轮{{ attempt ? ' · 改写 ' + attempt + ' 次' : '' }}
            </p>
            <h1>{{ len === 3 ? '演练复盘' : '已结束对话' }}</h1>
            <p>
              {{
                len === 3
                  ? '刚才哪些选择保护了你？再看一遍关键时刻。'
                  : '停止接触也是自我保护。这次未计入完整演练成绩。'
              }}
            </p>
          </div>
        </div>
        <div v-if="len === 3" class="grade">
          <strong>{{ score }}</strong>
          / 100
          <p>本次安全分</p>
        </div>
      </section>
      <div class="split">
        <div class="stack">
          <section v-for="(t, i) in turns" :key="i" class="panel pad recap">
            <div class="flex-between">
              <h2>{{ i + 1 }} · {{ phases[i] }}</h2>
              <b class="pill" :class="t.rating === '稳妥' ? 'mint' : 'orange'">
                {{ t.rating }} · {{ t.points }} 分
              </b>
            </div>
            <blockquote>{{ t.incoming }}</blockquote>
            <p>
              <b>你的回复</b>
              {{ t.user }}
            </p>
            <p>
              <b>{{ t.provider }}</b>
              {{ t.analysis }}
            </p>
            <div class="note">参考回答 · {{ t.safer }}</div>
            <button class="link" @click="rewind(i)">
              <RotateCcw />
              从这里重来
            </button>
          </section>
          <div v-if="!len" class="panel pad">
            <h2 class="block-title">下一步，独立核实</h2>
            <p>{{ promptHint(topic, 2) }}</p>
          </div>
        </div>
        <div class="stack">
          <section class="panel pad">
            <h2 class="block-title">
              <ShieldCheck />
              带走这一点
            </h2>
            <p>{{ scenario.goal }}</p>
            <div v-if="improvement" class="note mt">{{ improvement }}</div>
            <button class="btn full mt" @click="reset">
              <RefreshCw :size="17" />
              重新演练
            </button>
            <RouterLink to="/dashboard" class="btn soft full mt">
              查看成长记录
              <ArrowRight :size="17" />
            </RouterLink>
            <RouterLink :to="courseLink(theme.course)" class="link mt">
              <BookOpen />
              学习相关短课
            </RouterLink>
          </section>
        </div>
      </div>
    </template>
    <Dialog v-if="confirm" title="重新开始这次演练？" @close="confirm = false">
      <p class="subtle mb">本次对话和未发送的回复将被清空。</p>
      <div class="actions">
        <button class="btn" @click="reset">重新开始</button>
        <button class="btn ghost" @click="confirm = false">继续本轮</button>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.back {
  margin: 0;
}
.page-title {
  margin-bottom: 24px;
}
.page-title .flex {
  gap: 14px;
}
.timeline,
.timeline div {
  display: flex;
  align-items: center;
}
.timeline div {
  gap: 8px;
  font-size: 14px;
  color: var(--muted);
}
.timeline div + div:before {
  content: '';
  height: 1px;
  width: clamp(20px, 3vw, 50px);
  background: #ccd8eb;
  margin-inline: 12px;
}
.timeline b {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #e6edf7;
}
.timeline .on {
  color: var(--blue);
  font-weight: 650;
}
.on b {
  background: var(--blue);
  color: white;
}
.arena {
  grid-template-columns: minmax(0, 1.88fr) minmax(308px, 1fr);
}
.chat {
  overflow: hidden;
}
.chat-head {
  padding: 15px 23px;
}
.chat-head h2,
.coach-head h2,
.recap h2 {
  font-size: 18px;
}
.end {
  color: #c34439;
  background: #fff5f1;
  border-color: #ffe7de;
}
.end:hover {
  color: #b43629;
  background: #ffe9df;
  border-color: #ffd5c4;
}
.conversation {
  height: clamp(300px, 39vh, 515px);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 22px 26px;
  background: radial-gradient(ellipse at 0 0, #eaf4ff, transparent 60%), #f4f7fd;
  border-block: 1px solid #e4edf9;
}
.chat-tip {
  text-align: center;
  font-size: 12px;
  color: #657896;
  margin-bottom: 22px;
}
.bubble {
  width: fit-content;
  max-width: 82%;
  border-radius: 4px 17px 17px 17px;
  background: #fff;
  padding: 14px 18px;
  line-height: 1.85;
  font-size: 16px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  box-shadow: 0 3px 14px #112c5f08;
}
.incoming {
  display: flex;
  align-items: center;
  gap: 7px;
}
.mine {
  margin: 18px 0 0 auto;
  color: white;
  background: linear-gradient(115deg, #3980fb, #255ce9);
  border-radius: 17px 4px 17px 17px;
}
.rating {
  justify-content: flex-end;
  display: flex;
  gap: 5px;
  align-items: center;
  font-size: 13px;
  margin: 9px 0 17px;
}
.safe {
  color: var(--good);
}
.weak {
  color: #ae5007;
}
.rating button {
  color: var(--muted);
  border-left: 1px solid #dce4f1;
  padding-left: 10px;
  margin-left: 5px;
  display: inline-flex;
  gap: 4px;
  align-items: center;
}
.rating button:hover {
  color: var(--blue);
}
.replay,
.thinking {
  font-size: 13px;
  color: var(--muted);
  margin-top: 16px;
  overflow-wrap: anywhere;
}
.composer {
  padding: 16px 24px 23px;
}
.compose-box {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  margin-top: 12px;
}
.compose-box textarea {
  flex: 1;
  min-width: 0;
  border: 1px solid #dce7f5;
  border-radius: 13px;
  padding: 13px;
  font-size: 16px;
  resize: none;
  height: 78px;
}
.compose-box .btn {
  min-width: 105px;
}
.last {
  display: none;
}
.composer .note {
  margin: 12px 0;
}
.note .link {
  margin-top: 6px;
}
.coach {
  background: linear-gradient(145deg, #eaf3ff, white 54%);
}
.coach-head {
  gap: 13px;
  border-bottom: 1px solid #dbe7f7;
  padding-bottom: 17px;
}
.coach-head img {
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 5px 10px #18327712;
}
.coach h3 {
  margin-top: 20px;
  font-size: 17px;
}
.feedback,
.guide p,
.recap p {
  margin: 12px 0 18px;
  line-height: 1.9;
  color: var(--text);
}
.guide h3 {
  font-size: 16px;
}
.guide svg {
  color: var(--blue);
}
.guide p {
  font-size: 14px;
  margin-bottom: 0;
}
.summary,
.headline {
  display: flex;
  gap: 20px;
  align-items: center;
}
.summary {
  justify-content: space-between;
  background: linear-gradient(120deg, #fff, #e6efff);
  margin-bottom: 24px;
}
.summary h1 {
  margin: 5px 0;
  font-size: 30px;
}
.summary p {
  color: var(--text);
}
.grade {
  color: var(--blue);
  text-align: center;
  flex: none;
  padding-right: 30px;
}
.grade strong {
  font-size: 46px;
  line-height: 1.2;
}
.grade p {
  font-size: 14px;
}
.recap blockquote {
  background: #f3f6fb;
  padding: 12px 18px;
  border-radius: 10px;
  margin: 16px 0;
}
.recap p b {
  margin-right: 12px;
  color: var(--ink);
}
.recap .link {
  margin-top: 16px;
}
@media (max-width: 850px) {
  .arena {
    grid-template-columns: 1fr;
  }
  .last {
    display: flex;
  }
  .summary,
  .headline {
    flex-wrap: wrap;
  }
  .summary img {
    width: 76px;
  }
  .grade {
    font-size: 13px;
  }
  .grade strong {
    font-size: 26px;
  }
}
@media (max-width: 600px) {
  .timeline {
    width: 100%;
    justify-content: space-between;
  }
  .timeline div {
    font-size: 12px;
    gap: 5px;
  }
  .timeline div + div:before {
    display: none;
  }
  .timeline b {
    width: 22px;
    height: 22px;
  }
  .page-title {
    gap: 16px;
    margin-bottom: 18px;
  }
  .conversation {
    height: clamp(242px, 35dvh, 345px);
    padding: 14px;
  }
  .chat-head {
    padding: 12px 14px;
  }
  .chat-head h2 {
    font-size: 16px;
  }
  .chat-head img {
    width: 40px;
  }
  .chat-head .fine {
    font-size: 11px;
  }
  .bubble {
    font-size: 15px;
    padding: 12px 14px;
    max-width: 88%;
  }
  .composer {
    padding: 13px;
  }
  .compose-box {
    gap: 8px;
  }
  .compose-box .btn {
    min-width: 0;
    padding-inline: 13px;
  }
  .compose-box textarea {
    height: 68px;
    padding: 9px;
  }
  .summary {
    gap: 9px;
  }
  .summary img {
    display: none;
  }
  .summary h1 {
    font-size: 24px;
  }
  .grade p {
    display: inline-block;
    margin-left: 10px;
  }
  .headline p {
    font-size: 14px;
  }
  .guide {
    display: none;
  }
}
</style>
