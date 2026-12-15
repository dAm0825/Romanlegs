<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  LoaderCircle,
  Check,
  ChevronRight,
  BookOpen,
  ClipboardList,
  CheckCircle2,
  History,
} from '@lucide/vue'
import { useQuiz, request, useTask } from '../lib/api'
import { progress, notify } from '../lib/store'
import { courseLink, courseFor } from '../lib/topics'
import type { Grade, Question } from '../lib/types'
const { busy: loading, data: questions, error: loadError, load } = useQuiz()
const { busy, run, error } = useTask()
const today = new Date()
const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
const route = useRoute()
const historical = progress.value.challenges.find((c) => c.id === Number(route.query.record))
const grade = ref<Grade | undefined>(historical)
const answers = ref<Record<string, number>>({})
const cursor = ref(0),
  variant = ref(0),
  onlyWrong = ref(false)
const amount = computed(() => Object.keys(answers.value).length)
const count = computed(() => questions.value.length)
// Randomize presentation only. Send original option indices to the server.
function shuffle<T>(values: T[], salt: number) {
  let n = (seed + variant.value * 137 + salt) >>> 0
  const out = [...values]
  for (let k = out.length - 1; k > 0; k--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    const j = Math.floor((n / 4294967296) * (k + 1))
    ;[out[k], out[j]] = [out[j], out[k]]
  }
  return out
}
const order = computed(() => shuffle(questions.value, 0))
const current = computed(() => order.value[cursor.value])
const available = computed(() =>
  current.value
    ? shuffle(
        current.value.options.map((_, index) => index),
        cursor.value * 97 + 27,
      )
    : [],
)
const mistakes = computed(() => grade.value?.details.filter((d) => !d.correct) ?? [])
const review = computed(() => (onlyWrong.value ? mistakes.value : grade.value?.details || []))
const original = computed(
  () => Object.fromEntries(questions.value.map((q) => [q.id, q])) as Record<string, Question>,
)
const todayDone = computed(() =>
  progress.value.challenges.find((c) => new Date(c.date).toDateString() === today.toDateString()),
)
const resultShown = ref(!!historical)
const correcting = ref(false)
const fixes = ref<Record<string, number>>({})
const mastered = computed(() => mistakes.value.filter((d) => fixes.value[d.id] === d.answer).length)
function correctAgain() {
  correcting.value = true
  fixes.value = {}
  onlyWrong.value = true
  window.scrollTo({ top: 0 })
}
function jump(index: number) {
  cursor.value = index
  error.value = ''
  window.scrollTo({ top: 0 })
}
function choose(i: number) {
  if (!busy.value) answers.value[current.value.id] = i
}
function submit() {
  const missing = order.value.findIndex((q) => answers.value[q.id] === undefined)
  if (missing !== -1) {
    jump(missing)
    notify('还有未作答的题目，已跳到第一道未答题。')
    return
  }
  run(
    (signal) => request<Grade>('challenges/grade', { answers: answers.value }, signal),
    (result) => {
      grade.value = result
      resultShown.value = false
      progress.value.challenges = [
        { ...result, id: Date.now(), date: new Date().toISOString() },
        ...progress.value.challenges,
      ].slice(0, 30)
      onlyWrong.value = result.correct < result.total
      window.scrollTo({ top: 0 })
    },
  )
}
function restart() {
  correcting.value = false
  variant.value++
  grade.value = undefined
  answers.value = {}
  onlyWrong.value = false
  jump(0)
}
watch(grade, () => window.scrollTo({ top: 0 }))
function openLatest() {
  grade.value = todayDone.value
  resultShown.value = true
}
</script>
<template>
  <div class="wrap view challenge">
    <RouterLink to="/academy" class="back">
      <ArrowLeft />
      反诈课堂
    </RouterLink>
    <div v-if="loading" class="empty">
      <LoaderCircle class="spin" />
      正在获取挑战题目
    </div>
    <div v-else-if="loadError" class="panel empty">
      {{ loadError }}
      <button class="btn" @click="load">重试</button>
    </div>
    <template v-else-if="grade">
      <section class="panel summary">
        <img src="/art/trophy.webp" alt="" width="132" />
        <div>
          <p class="meta">
            {{ resultShown ? '历史挑战' : '本次挑战' }} · 正确 {{ grade.correct }} / {{ grade.total }} 题
          </p>
          <h1>{{ grade.level }}</h1>
          <div class="actions">
            <button class="btn sm" @click="restart">
              <RotateCcw :size="16" />
              再练一遍
            </button>
            <RouterLink to="/dashboard" class="link">
              成长记录
              <ChevronRight />
            </RouterLink>
          </div>
        </div>
        <div class="score">
          <strong>{{ grade.score }}</strong>
          分
        </div>
      </section>
      <div v-if="mistakes.length" class="panel correction">
        <div>
          <b>
            {{
              correcting
                ? '已订正 ' + mastered + ' / ' + mistakes.length + ' 题'
                : '有 ' + mistakes.length + ' 道错题'
            }}
          </b>
          <p class="fine">{{ correcting ? '订正不会改变原成绩。' : '先隐藏答案，再试一次。' }}</p>
        </div>
        <button v-if="!correcting" class="btn soft sm" @click="correctAgain">重练错题</button>
        <button v-else class="btn soft sm" @click="correcting = false">返回解析</button>
      </div>
      <div class="result-title flex-between">
        <h2>{{ correcting ? '错题订正' : '逐题复盘' }}</h2>
        <div v-if="!correcting" class="tabs">
          <button :aria-pressed="!onlyWrong" @click="onlyWrong = false">全部 {{ grade.total }}</button>
          <button :aria-pressed="onlyWrong" @click="onlyWrong = true">错题 {{ mistakes.length }}</button>
        </div>
      </div>
      <div class="stack">
        <div v-if="!review.length" class="panel empty">
          <CheckCircle2 />
          全部答对了！
          <button class="link" @click="onlyWrong = false">查看所有解析</button>
        </div>
        <section class="panel pad detail" v-for="d in review" :key="d.id">
          <div v-if="correcting">
            <span class="pill">{{ d.category }}</span>
            <h3>{{ original[d.id]?.question }}</h3>
            <div class="options">
              <button
                v-for="(line, idx) in original[d.id]?.options"
                :key="idx"
                class="option"
                :aria-pressed="fixes[d.id] === idx"
                :disabled="fixes[d.id] === d.answer && idx !== d.answer"
                @click="fixes[d.id] = Number(idx)"
              >
                <span>{{ 'ABCD'[Number(idx)] }}</span>
                {{ line }}
              </button>
            </div>
            <div v-if="fixes[d.id] !== undefined" aria-live="polite">
              <p v-if="fixes[d.id] === d.answer" class="ok">已订正 · {{ d.explanation }}</p>
              <p v-else class="alert">这个选择仍有风险。想一想，怎样才能不依赖对方提供的信息？</p>
            </div>
          </div>
          <template v-else>
            <div class="flex-between">
              <span class="pill" :class="d.correct ? 'mint' : 'danger'">
                {{ d.correct ? '答对了' : '需复习' }} · {{ d.category }}
              </span>
              <RouterLink class="link" :to="courseLink(courseFor(d.category, original[d.id]?.question))">
                <BookOpen />
                相关短课
              </RouterLink>
            </div>
            <h3>{{ original[d.id]?.question }}</h3>
            <p v-if="!d.correct" class="danger-text">
              你的选择 · {{ original[d.id]?.options[d.selected] }}
            </p>
            <p class="ok">正确选项 · {{ original[d.id]?.options[d.answer] }}</p>
            <p class="note">{{ d.explanation }}</p>
          </template>
        </section>
      </div>
    </template>
    <template v-else-if="current">
      <div class="page-title">
        <div>
          <h1>每日挑战</h1>
          <p class="lead">选择你认为最稳妥的做法，交卷后查看解析。</p>
        </div>
        <button v-if="todayDone" class="link" @click="openLatest">
          <History />
          今日上次成绩 {{ todayDone.score }} 分
        </button>
      </div>
      <div class="grid">
        <section class="panel main-quiz">
          <div class="flex-between">
            <b>第 {{ cursor + 1 }} / {{ count }} 题</b>
            <span class="pill">{{ current.category }}</span>
          </div>
          <progress :value="amount" :max="count" aria-label="作答进度" />
          <div class="page-in" :key="current.id">
            <h2>{{ current.question }}</h2>
            <div class="options">
              <button
                v-for="(idx, j) in available"
                :key="idx"
                class="option"
                :aria-pressed="answers[current.id] === idx"
                :disabled="busy"
                @click="choose(idx)"
              >
                <span>{{ 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[j] }}</span>
                {{ current.options[idx] }}
                <Check v-if="answers[current.id] === idx" :size="19" />
              </button>
            </div>
          </div>
          <div class="flex-between mt">
            <button class="btn ghost" :disabled="!cursor || busy" @click="jump(cursor - 1)">
              <ArrowLeft :size="18" />
              上一题
            </button>
            <button
              v-if="cursor < count - 1 && amount < count"
              class="btn"
              @click="jump(cursor + 1)"
              :disabled="answers[current.id] === undefined"
            >
              下一题
              <ArrowRight :size="18" />
            </button>
            <button v-else class="btn" :disabled="busy" @click="submit">
              <LoaderCircle v-if="busy" class="spin" :size="17" />
              {{ amount === count ? '提交答案' : '检查未答题' }}
            </button>
          </div>
          <p v-if="error" role="alert" class="alert mt">{{ error }} 请重新提交，答案仍在。</p>
        </section>
        <aside class="panel pad">
          <h2 class="block-title">
            <ClipboardList />
            答题卡
          </h2>
          <div class="numbers">
            <button
              v-for="(q, i) in order"
              :key="q.id"
              :class="{ answered: answers[q.id] !== undefined }"
              :aria-current="i === cursor"
              :disabled="busy"
              @click="jump(i)"
            >
              {{ i + 1 }}
            </button>
          </div>
          <p class="fine mt">
            已答 {{ amount }} 道，还有 {{ count - amount }} 道未答。可以点击题号修改选择。
          </p>
          <div class="reward">
            <img src="/art/trophy.webp" width="78" alt="" />
            <p>
              挑战 90 分
              <br />
              <b>反诈先锋</b>
            </p>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>
<style scoped>
.challenge {
  max-width: 1090px;
}
.grid {
  display: grid;
  gap: 24px;
  align-items: start;
  grid-template-columns: minmax(0, 1fr) 315px;
}
.main-quiz {
  padding: 32px;
}
.main-quiz b {
  color: var(--blue);
}
.main-quiz progress {
  margin: 19px 0 28px;
  height: 6px;
}
.main-quiz h2 {
  font-size: 21px;
  line-height: 1.7;
  font-weight: 650;
}
.options {
  display: grid;
  gap: 13px;
  margin: 23px 0 29px;
}
.option {
  display: flex;
  align-items: center;
  gap: 15px;
  border: 1px solid #dfe7f3;
  border-radius: 15px;
  text-align: left;
  padding: 14px 18px;
  color: var(--text);
  line-height: 1.65;
  transition: 0.2s;
}
.option span,
.numbers button {
  display: grid;
  place-items: center;
  font-weight: 650;
  background: #f0f4fa;
  color: var(--muted);
  border-radius: 10px;
}
.option span {
  height: 32px;
  width: 32px;
  flex: none;
}
.option svg {
  margin-left: auto;
}
.option[aria-pressed='true'],
.option:hover {
  background: var(--soft);
  border-color: #91b9ff;
  color: var(--blue);
}
.option[aria-pressed='true'] span,
.numbers button[aria-current='true'] {
  color: white;
  background: var(--blue);
}
.numbers {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 9px;
}
.numbers button {
  height: 41px;
}
.numbers .answered {
  background: #e4f8f0;
  color: #086552;
}
.numbers button:hover {
  box-shadow: 0 0 0 2px #8ab7fe;
}
.reward {
  background: linear-gradient(120deg, #fff8ea, #fff0d0);
  padding: 15px;
  margin-top: 23px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  gap: 18px;
  color: #965311;
  font-size: 14px;
}
.reward b {
  font-size: 18px;
}
.summary {
  background: linear-gradient(135deg, #e7f0ff, #fff);
  padding: 30px;
  display: flex;
  align-items: center;
  gap: 22px;
}
.summary h1 {
  margin: 8px 0 15px;
}
.summary .actions {
  gap: 20px;
}
.score {
  margin-left: auto;
  color: var(--blue);
  padding-right: 30px;
}
.score strong {
  font-size: 56px;
  line-height: 1;
}
.correction {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 18px 24px;
  margin-top: 14px;
}
.correction b {
  font-size: 16px;
}
.result-title {
  margin: 32px 0 18px;
}
.tabs {
  min-width: 180px;
}
.detail h3 {
  line-height: 1.75;
  margin: 12px 0 18px;
}
.detail p {
  margin-top: 8px;
}
.detail .note {
  margin-top: 16px;
}
.ok {
  color: var(--good);
}
@media (max-width: 850px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 17px;
  }
  .reward {
    display: none;
  }
  .numbers {
    grid-template-columns: repeat(10, 1fr);
  }
  .main-quiz {
    padding: 24px;
  }
  .score {
    padding-right: 0;
  }
}
@media (max-width: 620px) {
  .main-quiz {
    padding: 18px;
  }
  .main-quiz h2 {
    font-size: 17px;
  }
  .main-quiz progress {
    margin: 14px 0 17px;
  }
  .options {
    gap: 10px;
    margin: 17px 0 20px;
  }
  .option {
    font-size: 14px;
    gap: 9px;
    padding: 11px;
  }
  .option span {
    height: 25px;
    width: 25px;
    border-radius: 8px;
    font-size: 13px;
  }
  .numbers {
    grid-template-columns: repeat(5, 1fr);
  }
  .summary {
    padding: 20px;
    gap: 10px;
    position: relative;
  }
  .summary img {
    display: none;
  }
  .score {
    position: absolute;
    right: 18px;
    top: 34px;
    font-size: 14px;
  }
  .score strong {
    font-size: 35px;
  }
  .summary h1 {
    font-size: 22px;
  }
  .result-title {
    margin-top: 22px;
  }
  .tabs {
    min-width: 145px;
  }
}
</style>
