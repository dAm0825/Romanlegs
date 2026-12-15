<script setup lang="ts">
import { Trash2, ChevronRight, ScanLine, Clock3 } from '@lucide/vue'
import { computed, ref } from 'vue'
import { progress, dateText, notify } from '../lib/store'
import { reportTone } from '../lib/triage'
import Dialog from './Dialog.vue'
import type { Report } from '../lib/types'
const props = defineProps<{ limit?: number }>()
const confirm = ref<Report>()
const more = ref(false)
const list = computed(() => progress.value.reports.slice(0, more.value ? undefined : props.limit))
function remove() {
  progress.value.reports = progress.value.reports.filter((item) => item.id !== confirm.value?.id)
  confirm.value = undefined
  notify('报告已从本机移除。')
}
</script>
<template>
  <section class="panel pad">
    <div class="flex-between">
      <h2 class="block-title">
        <Clock3 />
        检测记录
      </h2>
      <span class="fine mb">本机 {{ progress.reports.length }} 条</span>
    </div>
    <div v-if="!list.length" class="no-history">
      <ScanLine />
      <h3>还没有检测记录</h3>
      <p>保存的报告会出现在这里，最多保留最近 25 条。</p>
    </div>
    <div v-for="r in list" :key="r.id" class="record">
      <RouterLink :to="'/report/' + r.id" :class="reportTone(r)">
        <span class="pill">{{ r.level }}</span>
        <div>
          <strong>{{ r.category }}</strong>
          <p class="fine">{{ dateText(r.created_at) }}</p>
        </div>
        <ChevronRight :size="17" />
      </RouterLink>
      <button class="icon-button" :aria-label="'删除' + r.category + '报告'" @click="confirm = r">
        <Trash2 />
      </button>
    </div>
    <button v-if="limit && progress.reports.length > limit" class="link mt" @click="more = !more">
      {{ more ? '收起' : '展开全部记录' }}
    </button>
    <Dialog v-if="confirm" title="删除报告？" @close="confirm = undefined">
      <p class="subtle mb">删除后，这份「{{ confirm.category }}」报告和勾选进度将无法恢复。</p>
      <div class="actions">
        <button class="btn warn" @click="remove">确认删除</button>
        <button class="btn ghost" @click="confirm = undefined">取消</button>
      </div>
    </Dialog>
  </section>
</template>
<style scoped>
.no-history {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 26px 8px;
  gap: 10px;
  text-align: center;
  font-size: 14px;
  color: var(--muted);
}
.no-history > svg {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  padding: 13px;
  color: #6185d9;
  background: var(--soft);
}
.no-history h3 {
  font-size: 16px;
  color: var(--text);
}
.no-history p {
  max-width: 18em;
}
.record,
.record a {
  display: flex;
  align-items: center;
}
.record + .record {
  border-top: 1px solid var(--line);
}
.record a {
  gap: 12px;
  flex: 1;
  min-width: 0;
  padding: 14px 0;
  font-size: 14px;
}
.record a > svg {
  margin-left: auto;
  color: #8697b0;
}
.record a:hover strong {
  color: var(--blue);
}
.record .icon-button {
  margin-left: 6px;
  width: 32px;
}
.record .icon-button:hover {
  background: #fff2ed;
  color: #d24d3a;
}
.record .icon-button svg {
  width: 16px;
}
</style>
