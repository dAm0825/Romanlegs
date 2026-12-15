<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  FileQuestion,
  BookOpenCheck,
  ClipboardList,
  Download,
  Copy,
  Puzzle,
  ShieldAlert,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  MessagesSquare,
} from '@lucide/vue'
import Evidence from '../components/Evidence.vue'
import Signals from '../components/Signals.vue'
import { getReport, dateText, copyText, download } from '../lib/store'
import { reportTone } from '../lib/triage'
import { emergencySteps, linkedCases, type EmergencyMode, emergencyLabels } from '../lib/safety'
import { scenarioFor, practiceLink, themes, courseFor, courseLink, art } from '../lib/topics'
import { isModel } from '../lib/api'
import { passFragment } from '../lib/lab/bridge'
const router = useRouter()
function openPuzzle() {
  if (!report.value) return
  passFragment('检测报告', report.value.source_message)
  router.push('/lab')
}
const route = useRoute()
const report = computed(() => getReport(String(route.params.id)))
const scenario = computed(
  () =>
    report.value &&
    scenarioFor(report.value.raw?.category || report.value.category, report.value.source_message),
)
const mode = ref<EmergencyMode>(
  report.value?.qualifier === 'money'
    ? 'money'
    : report.value?.qualifier === 'access'
      ? 'access'
      : 'verify',
)
const modes: EmergencyMode[] = ['verify', 'access', 'money']
const steps = computed(() => {
  const v = [...emergencySteps[mode.value]]
  if (mode.value === 'verify' && scenario.value)
    v[1] = '通过' + themes[scenario.value].verify + '独立核实，不使用对方发来的链接或号码。'
  return v
})
const tags = computed(() =>
  report.value?.redactions.map((item) => item.kind + ' × ' + item.count).join('、'),
)
const total = computed(
  () => steps.value.filter((_, i) => report.value?.done.includes(mode.value + i)).length,
)
const matches = computed(() =>
  report.value
    ? linkedCases(report.value.related_cases, report.value.source_message, report.value.category)
    : [],
)

function help() {
  window.dispatchEvent(new CustomEvent('emergency', { detail: mode.value }))
}
const reply = computed(
  () =>
    '我不会在这里转账、共享屏幕或提供验证码。有需要我会通过' +
    (scenario.value ? themes[scenario.value].verify : '官方渠道') +
    '自行核实。',
)
const exportText = computed(() =>
  report.value
    ? [
        report.value.report_markdown,
        '',
        '## 我的处置清单 · ' + emergencyLabels[mode.value],
        ...steps.value.map(
          (step, index) =>
            '- [' + (report.value!.done.includes(mode.value + index) ? 'x' : ' ') + '] ' + step,
        ),
      ].join('\n')
    : '',
)
</script>
<template>
  <div class="view wrap">
    <div class="flex-between mb">
      <RouterLink to="/scan" class="back">
        <ArrowLeft />
        重新检测
      </RouterLink>
      <div class="actions" v-if="report">
        <button class="link" @click="copyText(exportText)">
          <Copy />
          复制报告
        </button>
        <button class="link" @click="download('明辨-风险报告-' + report.id + '.md', exportText)">
          <Download />
          保存报告
        </button>
      </div>
    </div>
    <template v-if="report">
      <section class="verdict panel" :class="reportTone(report)">
        <div v-if="report.raw" class="override">
          <ShieldAlert v-if="!['notice', 'context'].includes(report.qualifier || '')" />
          <ShieldCheck v-else />
        </div>
        <div v-else class="dial">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="53" />
            <circle pathLength="100" cx="60" cy="60" r="53" :stroke-dasharray="report.score + ' 100'" />
          </svg>
          <div>
            <strong>{{ report.score }}</strong>
            <small>风险指数</small>
          </div>
        </div>
        <div class="result">
          <div class="verdict-title">
            <h1>{{ report.level }}</h1>
            <b>{{ report.category }}</b>
          </div>
          <p>{{ report.summary }}</p>
          <div class="meta">
            <span class="flex">
              <Sparkles v-if="isModel(report.provider)" :size="15" />
              <ShieldCheck v-else :size="15" />
              {{
                report.raw
                  ? '情境复核'
                  : isModel(report.provider)
                    ? 'AI 辅助分析'
                    : report.provider === '本地安全提示'
                      ? report.provider
                      : '本地规则与知识库'
              }}
            </span>
            · {{ dateText(report.created_at) }}
            <span v-if="tags">· 已隐藏 {{ tags }}</span>
          </div>
        </div>
        <div class="report-meta">
          <span>报告编号 {{ report.id }}</span>
          <span v-if="!report.raw">风险指数为规则分，非诈骗概率</span>
          <b v-if="report.private">不留存，离开页面后失效</b>
        </div>
      </section>

      <div class="split">
        <div class="stack">
          <Signals :report="report" />
          <button class="btn soft full" @click="openPuzzle">
            <Puzzle :size="17" />
            带入线索拼图，补充后续消息
          </button>
          <section class="panel pad grounding">
            <h2 class="block-title">
              <BookOpenCheck />
              判断依据
            </h2>
            <p class="analysis">
              {{
                report.explanation === '系统检测到：'
                  ? '上下文线索有限，无法确认对方身份或意图。请补充对方的原话和诉求后再次检测。'
                  : report.explanation
              }}
            </p>
            <details v-if="report.modelNote" class="advice">
              <summary>
                AI 补充分析
                <ChevronDown :size="16" />
              </summary>
              <p class="analysis mt">{{ report.modelNote }}</p>
            </details>
            <details v-if="report.raw" class="advice">
              <summary>
                查看原始规则分
                <ChevronDown :size="16" />
              </summary>
              <p class="fine mt">
                {{ report.raw.score }} / 100 ·
                {{
                  report.raw.category
                }}。规则分来自关键词匹配，未充分考虑语境，不代表诈骗概率。本报告优先显示情境复核后的行动建议。
              </p>
            </details>
            <details v-if="report.actions.length" class="advice">
              <summary>
                查看{{ isModel(report.provider) ? ' AI ' : '' }}处置建议
                <ChevronDown :size="16" />
              </summary>
              <ol class="steps">
                <li v-for="(a, i) in report.actions" :key="i">{{ a }}</li>
              </ol>
            </details>
            <p class="fine mb">
              知识库匹配 {{ report.evidence.length }} 条 · 相关报道 {{ matches.length }} 条
            </p>
            <Evidence :docs="report.evidence" :articles="matches" />
          </section>
        </div>
        <div class="stack">
          <section class="panel pad">
            <div class="flex-between">
              <h2 class="block-title">
                <ClipboardList />
                现在怎么做
              </h2>
              <b class="mb subtle">{{ total }} / {{ steps.length }}</b>
            </div>
            <div class="tabs">
              <button v-for="m in modes" :key="m" :aria-pressed="mode === m" @click="mode = m">
                {{ emergencyLabels[m] }}
              </button>
            </div>
            <div class="checklist">
              <label
                v-for="(s, i) in steps"
                :key="mode + i"
                :class="{ checked: report.done.includes(mode + i) }"
              >
                <input type="checkbox" v-model="report.done" :value="mode + i" />
                <span>{{ s }}</span>
              </label>
            </div>
            <button v-if="mode === 'verify'" class="btn full soft" @click="copyText(reply)">
              <Copy :size="17" />
              复制拒绝话术
            </button>
            <button v-else class="btn warn full" @click="help">
              <ShieldAlert :size="18" />
              查看紧急帮助
            </button>
            <RouterLink
              class="follow"
              :to="{ path: '/assistant', query: { topic: scenario, context: mode } }"
            >
              <Sparkles :size="17" />
              向 AI 助手追问
              <ChevronRight :size="16" />
            </RouterLink>
          </section>
          <section v-if="scenario" class="practice panel pad" :class="themes[scenario].tint">
            <img :src="art(themes[scenario].art)" alt="" width="115" />
            <div class="mini flex">
              <MessagesSquare :size="16" />
              推荐演练
            </div>
            <h2>{{ themes[scenario].title }}</h2>
            <RouterLink :to="practiceLink(scenario)" class="btn sm">
              练习如何拒绝
              <ArrowRight :size="16" />
            </RouterLink>
          </section>
          <RouterLink class="link" :to="courseLink(courseFor(report.category, report.source_message))">
            学习相关反诈知识
            <ArrowRight />
          </RouterLink>
        </div>
      </div>
    </template>
    <section v-else class="panel empty">
      <FileQuestion />
      <strong>当前浏览器找不到这份报告</strong>
      <p>报告可能未保存、已移除，或保存在另一个本机账户中。</p>
      <RouterLink class="btn" to="/scan">开始新检测</RouterLink>
    </section>
  </div>
</template>
<style scoped>
.back {
  margin-bottom: 0;
}
.actions {
  gap: 20px;
}
.verdict {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 28px 32px;
  margin-bottom: 24px;
  background: linear-gradient(105deg, var(--tint), white 72%);
}
.override {
  display: grid;
  place-items: center;
  border-radius: 50%;
  width: clamp(62px, 8vw, 92px);
  aspect-ratio: 1;
  color: var(--accent);
  background: #ffffffb0;
}
.override svg {
  width: 58%;
  height: 58%;
}
.dial {
  width: 118px;
  position: relative;
  flex: none;
  text-align: center;
}
.dial svg {
  width: 100%;
  transform: rotate(-90deg);
  fill: none;
  stroke: var(--wash);
  stroke-width: 8;
}
.dial circle + circle {
  stroke: var(--accent);
  stroke-linecap: round;
  animation: draw 0.75s ease;
}
@keyframes draw {
  from {
    stroke-dasharray: 0 100;
  }
}
.dial div {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  line-height: 1.3;
}
.dial strong {
  color: var(--accent);
  font-size: 38px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}
.dial small {
  font-size: 12px;
  color: var(--muted);
}
.result {
  flex: 1;
}
.verdict-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}
h1 {
  font-size: 30px;
  color: var(--accent);
}
.verdict-title b {
  color: var(--text);
  font-size: 18px;
}
.result p {
  line-height: 1.8;
  margin: 9px 0 12px;
  color: var(--text);
  max-width: 44em;
}
.result .flex {
  gap: 5px;
}
.report-meta {
  color: var(--muted);
  font-size: 13px;
  display: grid;
  justify-items: end;
  gap: 6px;
}
.report-meta b {
  color: var(--ink);
}
.analysis {
  color: var(--text);
  line-height: 1.85;
  margin-bottom: 20px;
}
summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  font-weight: 600;
  color: var(--blue);
}
summary::-webkit-details-marker {
  display: none;
}
.advice {
  margin-bottom: 25px;
}
.advice[open] svg {
  transform: rotate(180deg);
}
.checklist {
  display: grid;
  gap: 16px;
  margin: 22px 0;
}
.checklist label {
  display: flex;
  align-items: start;
  gap: 10px;
  line-height: 1.75;
  cursor: pointer;
  color: #334869;
  font-size: 14px;
}
.checklist input {
  margin: 4px 0 0;
}
.checklist label.checked {
  color: #7789a3;
  text-decoration: line-through;
}
.follow {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--blue);
  padding-top: 19px;
}
.practice {
  position: relative;
  overflow: hidden;
  background: linear-gradient(125deg, #fff, var(--tint));
  isolation: isolate;
}
.mini {
  font-weight: 600;
  font-size: 14px;
  color: var(--accent);
}
.practice img {
  position: absolute;
  bottom: 10%;
  right: 5%;
  width: 36%;
  max-width: 143px;
  z-index: -1;
}
.practice h2 {
  margin: 8px 0 16px;
}
@media (max-width: 1050px) {
  .report-meta {
    display: none;
  }
  .report-meta:has(b) {
    display: block;
  }
  .report-meta:has(b) span {
    display: none;
  }
  .verdict {
    padding: 22px;
  }
  .actions {
    gap: 12px;
  }
  .tabs button {
    padding-inline: 5px;
  }
}
@media (max-width: 850px) {
  .split > .stack:first-child {
    display: contents;
  }
  .grounding {
    order: 2;
  }
  .report-meta {
    display: block;
    font-size: 12px;
  }
  .report-meta span:first-child {
    display: none;
  }
}
@media (max-width: 600px) {
  .verdict {
    display: grid;
    gap: 10px 16px;
    grid-template-columns: 75px 1fr;
    padding: 18px;
    margin-bottom: 16px;
  }
  .result {
    display: contents;
  }
  .dial {
    width: 75px;
  }
  .dial strong {
    font-size: 25px;
  }
  .dial small {
    font-size: 10px;
  }
  .verdict-title {
    display: block;
  }
  h1 {
    font-size: 23px;
  }
  .verdict-title b {
    font-size: 15px;
  }
  .result p,
  .result .meta {
    grid-column: 1/-1;
    margin: 0;
  }
  .result .meta {
    font-size: 12px;
  }
  .result p {
    font-size: 14px;
  }
  .practice img {
    max-width: 115px;
  }
  .report-meta {
    grid-column: 1/-1;
  }
  .report-meta b {
    display: block;
  }
  .actions {
    gap: 10px;
  }
  .link,
  .back {
    font-size: 12px;
  }
}
</style>
