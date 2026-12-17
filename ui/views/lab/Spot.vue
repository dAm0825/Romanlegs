<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowRight, Check, CircleCheck, Lightbulb, RotateCcw, Search, Trophy, Minus } from '@lucide/vue'
import LabHeading from '../../components/lab/LabHeading.vue'
import LocalSources from '../../components/lab/LocalSources.vue'
import { exercises } from '../../lib/lab/spot'
import { art, themes, practiceLink } from '../../lib/topics'
const scene = useRoute().query.scene
const index = ref(
  Math.max(
    0,
    exercises.findIndex((e) => e.topic === scene || (scene === 'friend' && e.topic === 'voice')),
  ),
)
const exercise = computed(() => exercises[index.value])
const attempts = ref(exercises.map(() => new Set<number>()))
const selected = ref<number>()
const hinted = ref<number>()
const picked = computed(() => attempts.value[index.value])
const risks = computed(() => exercise.value.lines.flatMap((line, i) => (line[2] ? [i] : [])))
const missing = computed(() => risks.value.filter((i) => !picked.value.has(i)))
const finished = computed(() => missing.value.length === 0)
const detail = computed(() =>
  selected.value === undefined ? undefined : exercise.value.lines[selected.value],
)
function complete(i: number) {
  return exercises[i].lines.every((line, n) => !line[2] || attempts.value[i].has(n))
}
function choose(i: number) {
  index.value = i
  selected.value = undefined
  hinted.value = undefined
}
function restart() {
  picked.value.clear()
  choose(index.value)
}
function hint() {
  hinted.value = missing.value[0]
  selected.value = undefined
}
function pick(i: number) {
  picked.value.add(i)
  selected.value = i
  hinted.value = undefined
}
function next() {
  const n = exercises.length
  for (let step = 1; step < n; step++) {
    const i = (index.value + step) % n
    if (!complete(i)) {
      choose(i)
      break
    }
  }
}
</script>
<template>
  <div class="wrap view">
    <LabHeading />
    <div class="choices topics" aria-label="练习场景">
      <button
        v-for="(e, i) in exercises"
        :key="e.topic"
        class="chip"
        :aria-pressed="index === i"
        @click="choose(i)"
      >
        <CircleCheck v-if="complete(i)" :size="16" aria-label="已完成" />
        {{ e.title }}
      </button>
    </div>
    <div class="board">
      <section class="panel exercise">
        <div class="person">
          <img :src="art(themes[exercise.topic].art)" width="56" height="56" alt="" />
          <div>
            <p class="fine">模拟消息</p>
            <h2>{{ exercise.sender }}</h2>
          </div>
          <div class="count" aria-live="polite">
            已找到
            <b>{{ risks.length - missing.length }} / {{ risks.length }}</b>
          </div>
        </div>
        <div class="conversation">
          <button
            v-for="(line, i) in exercise.lines"
            :key="line[0]"
            :class="{
              hit: picked.has(i) && line[2],
              plain: picked.has(i) && !line[2],
              hinted: hinted === i,
            }"
            @click="pick(i)"
          >
            <span>
              <Check v-if="picked.has(i) && line[2]" :size="16" />
              <Minus v-else-if="picked.has(i)" :size="16" />
              <template v-else>{{ i + 1 }}</template>
            </span>
            {{ line[0] }}
          </button>
        </div>
        <div class="controls">
          <button class="link" @click="restart">
            <RotateCcw :size="16" />
            重练本题
          </button>
          <button v-if="!finished" class="btn soft sm" @click="hint">
            <Lightbulb :size="16" />
            给我提示
          </button>
          <button v-else-if="!exercises.every((_, i) => complete(i))" class="btn sm" @click="next">
            下一题
            <ArrowRight :size="16" />
          </button>
          <RouterLink v-else to="/challenge" class="btn sm">
            每日挑战
            <ArrowRight :size="16" />
          </RouterLink>
        </div>
      </section>
      <aside class="stack">
        <section class="panel pad result" aria-live="polite">
          <h2 class="block-title">
            <Trophy v-if="finished" />
            <Search v-else />
            {{
              finished
                ? exercises.every((_, i) => complete(i))
                  ? '六题全部完成'
                  : '三处风险都找到了'
                : '找出三处风险'
            }}
          </h2>
          <template v-if="!finished">
            <div v-if="detail" class="explain">
              <b>{{ detail[2] || '这句话本身不足以判断' }}</b>
              <p>{{ detail[1] }}</p>
            </div>
            <p v-else-if="hinted !== undefined" class="explain">
              留意第 {{ hinted + 1 }} 句，试着找出「{{ exercise.lines[hinted][2] }}」的迹象。
            </p>
            <p v-else class="explain">点击你认为可疑的句子，查看判断依据。选错可以继续找。</p>
          </template>
          <div v-for="(n, k) in risks" :key="n" class="track" :class="{ found: picked.has(n) }">
            <template v-if="picked.has(n)">
              <b>
                <CircleCheck :size="16" />
                第 {{ n + 1 }} 句 · {{ exercise.lines[n][2] }}
              </b>
              <p v-if="finished">{{ exercise.lines[n][1] }}</p>
            </template>
            <template v-else>
              <span class="dot"></span>
              待发现的风险 {{ k + 1 }}
            </template>
          </div>
          <template v-if="finished">
            <p class="note mt">{{ exercise.action }}</p>
            <RouterLink :to="practiceLink(exercise.topic)" class="link mt">
              练习如何回应
              <ArrowRight :size="16" />
            </RouterLink>
          </template>
        </section>
        <LocalSources :exercise="exercise" />
      </aside>
    </div>
  </div>
</template>
<style scoped>
.topics {
  margin-bottom: 20px;
}
.board {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.exercise {
  overflow: hidden;
}
.person,
.controls,
.conversation button,
.track b {
  display: flex;
  align-items: center;
  gap: 12px;
}
.person,
.controls {
  padding: 20px 26px;
}
.person {
  background: linear-gradient(105deg, #ebf4ff, #f1f6ff 60%, #e1ecff);
}
.person h2 {
  font-size: 19px;
}
.count {
  margin-left: auto;
  font-size: 14px;
  color: var(--text);
}
.count b {
  font-size: 18px;
  color: var(--blue);
  margin-left: 4px;
  white-space: nowrap;
}
.conversation {
  display: grid;
  gap: 13px;
  padding: 24px 26px 5px;
}
.conversation button {
  padding: 15px 17px;
  background: #f7faff;
  border: 1px solid #dee8f6;
  border-radius: 5px 16px 16px 16px;
  text-align: left;
  font-size: 16px;
  transition: 0.16s;
}
.conversation button:hover {
  border-color: #84aaff;
  background: #eef5ff;
}
.conversation button span {
  display: grid;
  place-items: center;
  background: #e5efff;
  color: #2559b7;
  width: 27px;
  height: 27px;
  flex: none;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 650;
}
.conversation .hit {
  background: #ebfbf5;
  color: #076553;
  border-color: #96dfcb;
}
.hit span {
  background: #0a866b !important;
  color: white !important;
}
.conversation .plain {
  color: var(--muted);
  background: #f6f7fa;
  border-color: #e4e8ee;
}
.conversation .hinted {
  background: #fff8e9;
  border-color: #edb752;
}
.controls {
  justify-content: space-between;
}
.result h2 {
  margin-bottom: 12px;
}
.explain {
  background: #eff6ff;
  color: #294a7b;
  margin-bottom: 15px;
  border-radius: 13px;
  padding: 14px 16px;
  line-height: 1.7;
}
.track {
  padding: 12px 0;
  color: var(--muted);
  border-bottom: 1px solid var(--line);
  font-size: 14px;
}
.track:last-child {
  border: none;
  padding-bottom: 0;
}
.track b {
  color: var(--good);
  gap: 7px;
}
.track p {
  margin-top: 4px;
  color: var(--text);
}
.dot {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px dashed #94a9c5;
  border-radius: 50%;
  margin-right: 9px;
  vertical-align: -2px;
}
@media (max-width: 860px) {
  .board {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .person,
  .controls {
    padding: 14px 16px;
  }
  .conversation {
    padding: 16px 14px 2px;
    gap: 10px;
  }
  .conversation button {
    padding: 12px;
    gap: 9px;
    font-size: 15px;
  }
  .person img {
    width: 40px;
    height: 40px;
  }
  .person h2 {
    font-size: 16px;
  }
  .count {
    font-size: 12px;
  }
  .count b {
    display: block;
    font-size: 15px;
    text-align: right;
  }
  .topics {
    margin-bottom: 14px;
  }
  .person {
    gap: 8px;
  }
}
</style>
