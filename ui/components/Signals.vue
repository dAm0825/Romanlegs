<script setup lang="ts">
import { computed, ref, defineAsyncComponent } from 'vue'
import { TextSearch, Lightbulb, MessagesSquare } from '@lucide/vue'
import { clues } from '../lib/safety'
import type { Report } from '../lib/types'
import { excerptAt } from '../lib/replay'
import { scenarioFor } from '../lib/topics'
const ReplayPrompt = defineAsyncComponent(() => import('./ReplayPrompt.vue'))
const replay = ref(false)
const props = defineProps<{ report: Report }>()
const marks = computed(() => {
  const text = props.report.source_message
  const list = clues(text)
  if (props.report.qualifier === 'notice') {
    for (const m of list) {
      m.label = '提醒语境'
      m.tip = '这句话在提醒你避免相关操作。重点看对方是否又要求你打开链接、转账或授权。'
    }
  }
  for (const { keyword } of props.report.signals) {
    const index = text.indexOf(keyword)
    if (
      index < 0 ||
      list.some((m) => index < m.start + m.word.length && index + keyword.length > m.start)
    )
      continue
    const doc = props.report.evidence.find((item) => item.keywords.includes(keyword))
    list.push({
      start: index,
      word: keyword,
      label: '场景线索',
      tip: doc?.text || '这个词与已有案例的场景相似，需要结合对方的具体要求核验。',
    })
  }
  return list.sort((a, b) => a.start - b.start).slice(0, 60)
})
const picked = ref(0)
const choice = computed(() => marks.value[picked.value])
const pieces = computed(() => {
  const list: { word: string; index?: number }[] = []
  let cursor = 0
  marks.value.forEach((m, index) => {
    list.push({ word: props.report.source_message.slice(cursor, m.start) }, { word: m.word, index })
    cursor = m.start + m.word.length
  })
  list.push({ word: props.report.source_message.slice(cursor) })
  return list
})
const counts = computed(() => [...new Set(marks.value.map((m) => m.label))])
</script>
<template>
  <section class="panel pad">
    <div class="flex-between">
      <h2 class="block-title">
        <TextSearch />
        原句拆解
      </h2>
      <span class="fine mb">
        {{ report.input === 'image' ? '截图识别' : '文本检测' }} · {{ counts.length }} 类线索
      </span>
    </div>
    <p v-if="marks.length" class="fine">点选高亮词，查看它在对话里可能起到的作用。</p>
    <blockquote class="message">
      <template v-for="(piece, i) in pieces" :key="i">
        <span v-if="piece.index === undefined">{{ piece.word }}</span>
        <button v-else :aria-pressed="picked === piece.index" @click="picked = piece.index">
          {{ piece.word }}
        </button>
      </template>
    </blockquote>
    <div v-if="choice" class="detail" aria-live="polite">
      <strong class="flex">
        <Lightbulb :size="17" />
        {{ choice.label }} · {{ choice.word }}
      </strong>
      <p>{{ choice.tip }}</p>
      <button
        v-if="!['money', 'access', 'notice', 'context'].includes(report.qualifier || '')"
        class="link mt"
        @click="replay = true"
      >
        <MessagesSquare />
        拿这句话练习回应
      </button>
      <ReplayPrompt
        v-if="replay"
        :topic="scenarioFor(report.raw?.category || report.category, report.source_message)"
        :initial="excerptAt(report.source_message, choice.start)"
        @close="replay = false"
      />
    </div>
    <p v-else class="fine">未匹配到典型话术。身份、付款渠道和对方的要求仍需独立核实。</p>
  </section>
</template>
<style scoped>
.message {
  padding: 18px 21px;
  background: #f6f8fc;
  border-radius: 14px;
  font-size: 16px;
  color: #324464;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 280px;
  overflow: auto;
  line-height: 2.12;
  margin: 14px 0 17px;
}
.message button {
  line-height: 1.6;
  background: #ffe9cf;
  border-radius: 4px;
  color: #994300;
  padding: 0 2px;
  border-bottom: 1px dashed #de853d;
}
.message button:hover,
.message button[aria-pressed='true'] {
  background: #bc4311;
  color: white;
}
.detail {
  background: #f0f6ff;
  color: #30528c;
  border-radius: 14px;
  padding: 16px 19px;
  line-height: 1.8;
  font-size: 14px;
}
.detail strong {
  color: #215ad2;
  margin-bottom: 4px;
  gap: 6px;
  font-size: 15px;
}
@media (max-width: 600px) {
  .message {
    padding: 13px;
    font-size: 15px;
  }
  .detail {
    padding: 14px;
  }
}
</style>
