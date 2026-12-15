<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  BookOpen,
  Newspaper,
  ChevronDown,
  ArrowUpRight,
  Sparkles,
  LoaderCircle,
  BrainCircuit,
  LockKeyhole,
  Search,
  ArrowRight,
  Info,
} from '@lucide/vue'
import { useLocalSearch } from '../../lib/lab/search'
import { library } from '../../lib/lab/library'
import { caseLink } from '../../lib/topics'
import { configured, request, useTask, isModel } from '../../lib/api'
import { unsafeResponse } from '../../lib/safety'
import type { Advice } from '../../lib/types'
import type { Finding } from '../../lib/lab/chain'
import Dialog from '../Dialog.vue'
const props = defineProps<{ finding: Finding }>()
const query = computed(() => props.finding.list.map((r) => r.text).join('。'))
const { results, loading, error, run, stop, neural } = useLocalSearch(query)
const { busy, error: cloudError, run: call, cancel } = useTask()
const modal = ref(false),
  method = ref(false),
  answer = ref(''),
  used = ref(false)
const chain = computed(() =>
  props.finding.list.map((r) => r.number + '. ' + r.channel + ' · ' + r.label).join(' → '),
)
const prompt = computed(() =>
  [
    '请帮助学生判断在第几步应该暂停，说明依据和下一步如何独立核实。只给出简短建议。不要推断未发生的损失或身份。',
    '本机提取的先后顺序为 ' + chain.value,
    ...results.value
      .slice(0, 2)
      .map(({ item }) => '本机查到的参考材料《' + item.title + '》' + item.text),
  ].join('\n'),
)
function resetAnswer() {
  cancel()
  modal.value = false
  answer.value = ''
  cloudError.value = ''
}
watch([chain, prompt, query], resetAnswer)
function verify() {
  call(
    (signal) => request<Advice>('assistant', { question: prompt.value, history: [] }, signal),
    (result) => {
      used.value =
        isModel(result.provider) && !!result.answer.trim() && !unsafeResponse.test(result.answer)
      answer.value = used.value ? result.answer : props.finding.story
      modal.value = false
    },
  )
}
</script>
<template>
  <section class="panel pad local">
    <div class="flex-between title">
      <h2 class="block-title">
        <BrainCircuit />
        相似资料
      </h2>
      <button class="icon-button" aria-label="查看检索方法" @click="method = true">
        <Info :size="17" />
      </button>
    </div>
    <div class="flex-between caption">
      <span class="fine">
        {{ neural ? '本机语义 + 关键词' : '本机关键词' }} · {{ library.length }} 份资料
      </span>
      <button v-if="neural" class="link" @click="stop">仅用关键词</button>
    </div>
    <div v-if="loading" role="status" class="note flex-between">
      <LoaderCircle class="spin" :size="17" />
      {{ loading }}
      <button class="link" @click="stop">取消</button>
    </div>
    <div v-else-if="!neural" class="enable">
      <button class="btn soft full" @click="run">
        <Search :size="17" />
        {{ error ? '重试语义检索' : '用语义找相似案例' }}
      </button>
      <p class="fine centered">首次加载约 36 MB，线索留在浏览器里。</p>
    </div>
    <p v-if="error" class="alert mt" role="alert">{{ error }}</p>
    <p class="fine mt" v-if="!results.length && !loading">
      未找到足够相关的资料。请补充对方的具体要求，暂缓操作。
    </p>
    <details v-for="r in results" :key="r.item.id + neural" class="source">
      <summary>
        <component :is="r.item.caseId ? Newspaper : BookOpen" :size="18" />
        <span>
          {{ r.item.title }}
          <small>
            {{ r.item.caseId ? '真实案例' : '知识条目' }} ·
            {{ r.terms.length ? '匹配「' + r.terms[0] + '」' : '语义相近' }}
          </small>
        </span>
        <ChevronDown :size="16" />
      </summary>
      <p>{{ r.item.text }}</p>
      <p class="fine">来源 · {{ r.item.source }}</p>
      <RouterLink v-if="r.item.caseId" class="link" :to="caseLink(r.item.caseId)">
        进入案例复盘
        <ArrowUpRight />
      </RouterLink>
    </details>
    <div v-if="results.length && configured && !loading" class="cloud">
      <button v-if="!answer" class="link" @click="modal = true">
        <Sparkles />
        让 AI 复核转折点
        <ArrowRight />
      </button>
      <template v-else>
        <b>{{ used ? 'DeepSeek 复核' : '本机建议 · 模型未返回可用分析' }}</b>
        <p>{{ answer }}</p>
        <button class="link" @click="modal = true">查看提交摘要</button>
      </template>
    </div>
    <Dialog v-if="modal" title="核对 AI 复核摘要" @close="resetAnswer">
      <p class="subtle mb">
        <LockKeyhole :size="15" />
        只提交以下渠道、线索类型和公开资料，不包含消息原文。DeepSeek 的建议仅供参考。
      </p>
      <p class="note body mb">{{ prompt }}</p>
      <p v-if="cloudError" class="alert mb" role="alert">{{ cloudError }}</p>
      <button v-if="!busy" class="btn full" @click="verify">
        <Sparkles :size="17" />
        发送摘要给 AI
      </button>
      <button v-else class="btn soft full" @click="cancel">
        <LoaderCircle class="spin" :size="17" />
        正在复核 · 取消
      </button>
    </Dialog>
    <Dialog v-if="method" title="这些资料是怎么找到的？" @close="method = false">
      <div class="method">
        <p>明辨从 15 条反诈知识和 11 篇公开报道中检索。关键词模式直接比对标签。</p>
        <p>
          开启语义检索后，本机 BGE-small-zh-v1.5
          模型会把长消息分段，逐段比较语义相似度，再结合全文关键词排序。部分条目补充了口语化描述，便于识别相近说法。
        </p>
        <p class="note">
          相似只代表内容相关。上方的转折点由本机规则标出，不能据此认定对方身份或估算诈骗概率。
        </p>
      </div>
    </Dialog>
  </section>
</template>
<style scoped>
.title h2 {
  margin: 0;
}
.title .icon-button {
  width: 30px;
  height: 30px;
}
.caption {
  margin: 7px 0 14px;
  flex-wrap: wrap;
  gap: 6px;
}
.caption .link,
.source .link,
.cloud .link {
  font-size: 13px;
}
.enable {
  margin: 14px 0 10px;
}
.enable p {
  margin-top: 8px;
  font-size: 12px;
}
.note.flex-between {
  gap: 8px;
}
.note .link {
  flex: none;
}
.source {
  border-top: 1px solid var(--line);
  padding: 13px 0;
  font-size: 14px;
}
.source:last-child {
  padding-bottom: 0;
}
.source summary {
  list-style: none;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
  line-height: 1.55;
  font-weight: 600;
}
.source summary::-webkit-details-marker {
  display: none;
}
.source summary svg {
  margin-top: 3px;
  color: var(--blue);
}
.source summary svg:last-child {
  margin-left: auto;
  color: var(--muted);
}
.source[open] summary svg:last-child {
  transform: rotate(180deg);
}
.source small {
  display: block;
  font-weight: 400;
  font-size: 12px;
  color: var(--muted);
  margin-top: 4px;
}
.source p,
.cloud p {
  margin: 10px 0;
  color: var(--text);
  line-height: 1.75;
}
.cloud {
  border-top: 1px solid var(--line);
  padding-top: 16px;
  font-size: 14px;
}
.body,
.cloud p {
  white-space: pre-wrap;
}
.body {
  max-height: 45dvh;
  overflow: auto;
}
.method {
  display: grid;
  gap: 15px;
  color: var(--text);
  line-height: 1.8;
}
</style>
