<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  FileLock2,
  History,
  LockKeyhole,
  MessagesSquare,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Undo2,
  ArrowUp,
} from '@lucide/vue'
import LabHeading from '../../components/lab/LabHeading.vue'
import FragmentEditor from '../../components/lab/FragmentEditor.vue'
import LocalSources from '../../components/lab/LocalSources.vue'
import Dialog from '../../components/Dialog.vue'
import { art, practiceLink, scenarioFor } from '../../lib/topics'
import { copyText } from '../../lib/store'
import { anonymousBrief, assess, examples } from '../../lib/lab/chain'
import { receiveFragment, type Fragment } from '../../lib/lab/bridge'

const incoming = receiveFragment()
const selected = ref(incoming.length ? -1 : 0)
const rows = ref<Fragment[]>(incoming.length ? incoming : [...examples[0].rows])
const limit = ref(rows.value.length)
const editing = ref<number>()
const brief = ref(false)
const replace = ref<number>()
const backup = ref<Fragment[]>()
const all = computed(() => assess(rows.value))
const finding = computed(() => assess(rows.value.slice(0, limit.value)))
const topic = computed(
  () =>
    examples[selected.value]?.topic || scenarioFor('', finding.value.list.map((r) => r.text).join(' ')),
)
const before = computed(() => !!finding.value.pivot && finding.value.pivot.number > 1)
function choose(i: number) {
  if (i === selected.value && i >= 0) {
    limit.value = rows.value.length
    return
  }
  if (selected.value === -1 && rows.value.length) {
    replace.value = i
    return
  }
  reset(i)
}
function reset(i: number) {
  selected.value = i
  rows.value = i < 0 ? [] : [...examples[i].rows]
  limit.value = rows.value.length
  replace.value = undefined
  backup.value = undefined
}
function update(data: Fragment[]) {
  selected.value = -1
  rows.value = data
  limit.value = data.length
}
function save(part: Fragment) {
  const list = [...rows.value]
  list[editing.value ?? list.length] = part
  backup.value = undefined
  editing.value = undefined
  update(list)
}
function remove(i: number) {
  backup.value = rows.value
  update(rows.value.filter((_, j) => i !== j))
}
function undo() {
  if (backup.value) update(backup.value)
  backup.value = undefined
}
function moveUp(i: number) {
  const list = [...rows.value]
  list.splice(i - 1, 0, ...list.splice(i, 1))
  backup.value = undefined
  update(list)
}
function share() {
  void copyText(anonymousBrief(finding.value))
  brief.value = false
}
function help() {
  window.dispatchEvent(new CustomEvent('emergency', { detail: finding.value.mode }))
}
function rewind() {
  limit.value = (finding.value.pivot?.number || 2) - 1
}
</script>
<template>
  <div class="view wrap lab">
    <LabHeading />
    <div class="choices demos">
      <b>体验示例</b>
      <button
        v-for="(item, i) in examples"
        :key="item.name"
        class="chip"
        :aria-pressed="selected === i"
        @click="choose(i)"
      >
        {{ item.name }}
      </button>
      <button class="link fresh" @click="choose(-1)">
        <Plus />
        新建拼图
      </button>
    </div>
    <div class="board">
      <div class="stack">
        <section class="panel diary">
          <div class="flex-between diary-head">
            <h2 class="block-title">
              <MessagesSquare />
              消息时间线
              <span class="pill">{{ rows.length }} / 8</span>
            </h2>
            <button v-if="backup" class="link" @click="undo">
              <Undo2 />
              撤销删除
            </button>
            <span v-else class="fine flex">
              <LockKeyhole :size="13" />
              离开即清空
            </span>
          </div>
          <div v-if="rows.length" class="scrub">
            <div class="flex-between">
              <b>看到第 {{ limit }} 条时</b>
              <div class="actions">
                <button v-if="limit < rows.length" class="link" @click="limit = rows.length">
                  看全程
                </button>
                <button class="icon-button" aria-label="上一条" :disabled="limit <= 1" @click="limit--">
                  <ChevronLeft />
                </button>
                <button
                  class="icon-button"
                  aria-label="下一条"
                  :disabled="limit >= rows.length"
                  @click="limit++"
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <input
              v-if="rows.length > 1"
              aria-label="回放至第几条消息"
              type="range"
              min="1"
              :max="rows.length"
              v-model.number="limit"
            />
          </div>
          <ol v-if="rows.length" class="timeline">
            <li
              v-for="(row, i) in all.list"
              :key="i"
              :class="[
                { later: i >= limit, point: row.number === finding.target?.number },
                i >= limit ? 'sky' : row.tint,
              ]"
            >
              <button
                class="dot"
                :aria-label="'回放到第 ' + (i + 1) + ' 条'"
                :aria-current="row.number === limit ? 'step' : undefined"
                @click="limit = row.number"
              >
                {{ row.number }}
              </button>
              <div class="fragment">
                <div class="flex-between">
                  <div class="flex">
                    <b>{{ row.channel }}</b>
                    <span class="pill" v-if="row.number <= limit">{{ row.label }}</span>
                    <span v-else class="fine">暂未纳入</span>
                  </div>
                  <div class="tools">
                    <button
                      v-if="i"
                      class="icon-button"
                      title="上移"
                      :aria-label="'上移第 ' + row.number + ' 条'"
                      @click="moveUp(i)"
                    >
                      <ArrowUp />
                    </button>
                    <button
                      class="icon-button"
                      title="编辑"
                      :aria-label="'编辑第 ' + row.number + ' 条'"
                      @click="editing = i"
                    >
                      <Pencil />
                    </button>
                    <button
                      class="icon-button"
                      title="删除"
                      :aria-label="'删除第 ' + row.number + ' 条'"
                      @click="remove(i)"
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
                <p v-if="row.word && row.number <= limit">
                  {{ row.text.slice(0, row.text.indexOf(row.word)) }}
                  <mark>{{ row.word }}</mark>
                  {{ row.text.slice(row.text.indexOf(row.word) + row.word.length) }}
                </p>
                <p v-else>{{ row.text }}</p>
              </div>
            </li>
          </ol>
          <div v-else class="empty">
            <img src="/art/puzzle.webp" alt="" width="102" />
            <strong>从第一条消息开始</strong>
            <p>聊天、来电、短信和截图都可以。按收到的顺序加入。</p>
          </div>
          <button class="add" v-if="rows.length < 8" @click="editing = rows.length">
            <Plus :size="17" />
            添加线索或截图
          </button>
          <p v-else class="fine centered">已放入 8 条线索。删除一条后可以继续添加。</p>
        </section>
      </div>
      <aside v-if="rows.length" class="stack">
        <section class="panel pad verdict-box" aria-live="polite">
          <div class="flex kicker">
            <img :src="art('puzzle')" alt="" width="38" />
            转折点分析
            <small>本机规则</small>
          </div>
          <h2>{{ finding.title }}</h2>
          <p>{{ finding.story }}</p>
          <div class="path">
            <template v-for="(r, i) in finding.list" :key="i">
              <ArrowRight v-if="i" :size="13" />
              <button
                :class="['pill', r.tint]"
                :aria-label="'定位第 ' + r.number + ' 条 ' + r.label"
                @click="limit = r.number"
              >
                {{ r.label }}
              </button>
            </template>
          </div>
          <div class="actions">
            <button v-if="finding.urgent" class="btn warn sm" @click="help">
              <ShieldAlert :size="16" />
              紧急帮助
            </button>
            <button v-else-if="before" class="btn sm" @click="rewind">
              <History :size="16" />
              回到转折前
            </button>
            <button v-else-if="limit < rows.length" class="btn sm" @click="limit++">
              再看下一条
              <ArrowRight :size="16" />
            </button>
            <button class="link" @click="brief = true">
              <FileLock2 />
              匿名求助摘要
            </button>
          </div>
        </section>
        <LocalSources :finding="finding" />
        <RouterLink v-if="topic" class="link transfer" :to="practiceLink(topic)">
          去练习如何拒绝
          <ArrowRight />
        </RouterLink>
      </aside>
      <div v-else class="panel pad instructions">
        <img src="/art/folder.webp" alt="" width="84" />
        <h2>哪些消息值得放在一起？</h2>
        <p>最初的承诺，例如“只做一单就能拿钱”。</p>
        <p>改变条件的要求，例如让你先付款或打开屏幕共享。</p>
        <p>阻止你核实的说法，例如要求保密或不让你挂断。</p>
        <button class="link mt" @click="reset(0)">
          <RotateCcw />
          载入兼职示例
        </button>
      </div>
    </div>
    <FragmentEditor
      v-if="editing !== undefined"
      :initial="rows[editing]"
      @save="save"
      @close="editing = undefined"
    />
    <Dialog v-if="brief" title="匿名求助摘要" @close="brief = false">
      <p class="fine mb">只包含当前回放范围的渠道和风险标签。请另行保存原始记录，向警方提供原件。</p>
      <p class="note brief">{{ anonymousBrief(finding) }}</p>
      <button class="btn full mt" @click="share">
        <Clipboard :size="17" />
        复制摘要
      </button>
    </Dialog>
    <Dialog v-if="replace !== undefined" title="清空当前线索？" @close="replace = undefined">
      <p class="subtle mb">你的改动只在本页保留。继续将清空当前拼图，无法恢复。</p>
      <div class="actions">
        <button class="btn warn" @click="reset(replace)">确定清空</button>
        <button class="btn soft" @click="replace = undefined">保留线索</button>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.demos {
  gap: 10px;
  margin-bottom: 20px;
}
.demos b {
  font-size: 14px;
  color: var(--text);
  margin-right: 5px;
}
.fresh {
  margin-left: auto;
}
.board {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(350px, 1fr);
  gap: 24px;
  align-items: start;
}
.diary {
  padding: 24px 28px 26px;
}
.diary-head h2 {
  margin: 0;
}
.diary-head .fine {
  gap: 5px;
}
.scrub {
  padding: 11px 16px 15px;
  background: #f3f7ff;
  border-radius: 15px;
  margin: 18px 0 20px;
  color: #2654b7;
  font-size: 14px;
}
.scrub .actions {
  gap: 6px;
}
.scrub .icon-button {
  border: 1px solid #e0e9fa;
  border-radius: 10px;
  background: white;
}
.icon-button {
  width: 30px;
  height: 30px;
}
.icon-button svg {
  width: 16px;
  height: 16px;
}
input[type='range'] {
  width: 100%;
  accent-color: var(--blue);
  display: block;
  margin: 8px 0 0;
  cursor: pointer;
}
.timeline {
  list-style: none;
  padding: 0;
}
li {
  position: relative;
  display: flex;
  gap: 16px;
  padding-bottom: 12px;
}
li:before {
  position: absolute;
  content: '';
  left: 16px;
  top: 25px;
  bottom: -25px;
  border-left: 2px solid #e1eaf8;
}
li:last-child:before {
  display: none;
}
.dot {
  width: 34px;
  height: 34px;
  flex: none;
  position: relative;
  margin-top: 12px;
  background: var(--tint);
  color: var(--accent);
  border-radius: 50%;
  font-weight: 700;
  box-shadow: 0 0 0 5px white;
}
.dot[aria-current],
.dot:hover {
  background: var(--blue);
  color: #fff;
}
.fragment {
  border: 1px solid #e5ebf6;
  border-radius: 15px;
  padding: 11px 15px 14px;
  flex: 1;
  min-width: 0;
  background: white;
}
.point .fragment {
  background: linear-gradient(105deg, color-mix(in srgb, var(--tint) 68%, white), white);
  border-color: color-mix(in srgb, var(--accent) 30%, white);
}
.fragment .flex-between {
  flex-wrap: wrap;
  gap: 4px;
}
.fragment b {
  font-size: 14px;
}
.fragment p {
  margin-top: 4px;
  line-height: 1.8;
  color: #304465;
  white-space: pre-wrap;
  max-height: 142px;
  overflow: auto;
}
mark {
  background: var(--tint);
  color: var(--accent);
  border-radius: 4px;
  padding: 1px 2px;
  font-weight: 600;
}
.tools {
  display: flex;

  color: #637795;
}
.tools svg {
  width: 15px;
}
.later .fragment,
.later .dot {
  background: #f7f9fc;
  color: var(--muted);
  border-style: dashed;
}
.later .dot {
  border: 1px dashed #b9c9e4;
}
.later p {
  color: var(--muted);
}
.add {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--blue);
  font-size: 14px;
  font-weight: 600;
  width: 100%;
  padding: 12px;
  border: 1px dashed #bdd3f7;
  background: #f8fbff;
  border-radius: 13px;
}
.add:hover {
  background: var(--soft);
}
.verdict-box {
  background: linear-gradient(135deg, #eaf2ff, #f2f5ff 75%, #f6f2ff);
  border-color: #d9e7ff;
}
.kicker {
  color: #2354c9;
  font-weight: 700;
  font-size: 15px;
  gap: 9px;
  margin: -7px 0 13px -4px;
}
.kicker small {
  font-weight: 500;
  margin-left: auto;
  color: #4b658c;
}
.verdict-box p,
.instructions p {
  margin-top: 10px;
  color: var(--text);
  line-height: 1.8;
}
.path {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  color: #7187a9;
  margin: 16px 0 23px;
}
.path button {
  border: 1px solid color-mix(in srgb, var(--accent) 13%, white);
}
.verdict-box .actions {
  gap: 18px;
}
.transfer {
  justify-self: center;
}
.brief {
  white-space: pre-line;
}
.instructions img {
  margin-bottom: 11px;
}
@media (max-width: 1050px) {
  .board {
    gap: 16px;
    grid-template-columns: minmax(0, 1.3fr) minmax(320px, 1fr);
  }
  .diary,
  .verdict-box {
    padding: 20px;
  }
  .verdict-box .actions {
    gap: 11px;
  }
  .fragment {
    padding: 9px 12px 12px;
  }
  li {
    gap: 11px;
  }
  .verdict-box h2 {
    font-size: 21px;
  }
}
@media (max-width: 860px) {
  .board {
    grid-template-columns: minmax(0, 1fr);
  }
  .diary {
    padding: 18px;
  }
  .demos {
    gap: 7px;
  }
  .demos b {
    display: none;
  }
  .fresh {
    margin-left: 0;
  }
}
@media (max-width: 600px) {
  .demos {
    margin-bottom: 14px;
  }
  .demos .chip {
    font-size: 12px;
    padding: 5px 10px;
  }
  .demos .link {
    font-size: 13px;
  }
  .diary {
    padding: 15px;
  }
  .diary-head h2 {
    font-size: 16px;
    gap: 6px;
  }
  .diary-head .fine {
    font-size: 11px;
  }
  .scrub {
    margin: 12px 0 14px;
    padding: 9px 12px 13px;
  }
  .dot {
    width: 25px;
    height: 25px;
    font-size: 12px;
  }
  .timeline li:before {
    left: 12px;
  }
  .fragment p {
    font-size: 14px;
  }
  .tools .icon-button {
    width: 26px;
    height: 27px;
  }
  .tools svg {
    width: 14px;
  }
  .fragment .flex {
    gap: 6px;
  }
  .fragment .pill {
    padding: 3px 6px;
    font-size: 11px;
  }
  .verdict-box .actions {
    gap: 15px;
  }
  .fragment {
    padding-inline: 10px;
  }
  .stack {
    gap: 16px;
  }
}
@media (max-width: 385px) {
  .diary-head .fine,
  .diary-head .pill {
    display: none;
  }
  .tools .icon-button {
    width: 24px;
  }
  .fragment .flex {
    font-size: 12px;
  }
  .fragment b {
    font-size: 12px;
  }
  .diary {
    padding: 12px;
  }
}
</style>
