<script setup lang="ts">
import { computed } from 'vue'
import { ScanLine, ShieldCheck, FileSearch, ArrowRight, MessagesSquare } from '@lucide/vue'
import Detector from '../components/Detector.vue'
import HistoryList from '../components/HistoryList.vue'
import { draft } from '../lib/store'
import { clues } from '../lib/safety'
const flags = computed(() => [...new Set(clues(draft.value).map((c) => c.label))])
const tips = [
  ['对方自称谁？', '例如老师、室友、平台客服。'],
  ['要求你做什么？', '保留付款、验证、下载软件等原话。'],
  ['有没有时间限制？', '写下催促、威胁或要求保密的内容。'],
]
</script>
<template>
  <div class="wrap view">
    <div class="page-title">
      <div>
        <h1>风险检测</h1>
        <p class="lead">把对方的原话发来，先找出最值得警惕的那一句。</p>
      </div>
      <RouterLink to="/assistant" class="btn ghost">
        <MessagesSquare :size="18" />
        咨询 AI 助手
      </RouterLink>
    </div>
    <div class="split">
      <section class="panel pad">
        <h2 class="block-title">
          <ScanLine />
          检测可疑消息
        </h2>
        <Detector />
        <div v-if="draft.trim()" class="live">
          <h3 class="flex">
            <FileSearch :size="18" />
            输入预检
            <span class="fine">仅在本机匹配关键词</span>
          </h3>
          <div v-if="flags.length" class="choices mt">
            <span v-for="f in flags" :key="f" class="pill orange">{{ f }}</span>
          </div>
          <p v-else class="fine mt">暂未发现常见关键词，仍需结合上下文判断。</p>
        </div>
      </section>
      <aside class="stack">
        <div class="panel pad guide">
          <img src="/art/shield.webp" width="98" alt="" />
          <h2 class="block-title">
            <ShieldCheck />
            怎样描述更准确？
          </h2>
          <div v-for="(tip, i) in tips" :key="tip[0]" class="hint">
            <b>{{ i + 1 }}</b>
            <div>
              <strong>{{ tip[0] }}</strong>
              <p class="fine">{{ tip[1] }}</p>
            </div>
          </div>
        </div>
        <div class="panel pad link-list">
          <RouterLink class="link" to="/lab">
            <img src="/art/chat.webp" width="36" alt="" />
            练习识别骗局，试试话术找茬
            <ArrowRight />
          </RouterLink>
          <RouterLink class="link" to="/lab/qr">
            <img src="/art/code.webp" width="36" alt="" />
            想先看看二维码的去向？
            <ArrowRight />
          </RouterLink>
        </div>
        <HistoryList :limit="4" />
        <RouterLink class="link" to="/profile">
          隐私与记录设置
          <ArrowRight />
        </RouterLink>
      </aside>
    </div>
  </div>
</template>
<style scoped>
.link-list {
  display: grid;
  gap: 12px;
  padding: 18px;
}
.link-list a {
  font-size: 14px;
  max-width: 100%;
}
.link-list svg {
  margin-left: auto;
}

.guide {
  position: relative;
  background: linear-gradient(140deg, #fff, #eaf4ff);
  overflow: hidden;
}
.guide img {
  position: absolute;
  right: 5px;
  top: 2px;
  width: min(22%, 92px);
  transform: rotate(10deg);
}
.hint {
  display: flex;
  gap: 13px;
  align-items: start;
  margin: 17px 0 0;
  font-size: 15px;
}
.hint b {
  color: var(--blue);
  background: #e2eeff;
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  font-size: 12px;
  border-radius: 50%;
  flex: none;
}
.fine {
  margin-top: 3px;
  font-weight: 400;
}
.live {
  margin-top: 22px;
  border-top: 1px solid var(--line);
  padding-top: 20px;
}
.live h3 {
  font-size: 15px;
}
.live h3 .fine {
  margin-left: auto;
}
.live h3 svg {
  color: var(--blue);
}
@media (max-width: 400px) {
  .live h3 {
    flex-wrap: wrap;
  }
  .live h3 .fine {
    width: 100%;
    margin: 0;
  }
}
</style>
