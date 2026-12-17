<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  CircleCheck,
  Flag,
  MapPin,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from '@lucide/vue'
import { campus } from '../lib/campus'
import { account, progress } from '../lib/store'
import { courseLink, practiceLink, themes } from '../lib/topics'

const lit = computed(
  () => new Set(campus.filter((s) => progress.value.campus?.includes(s.topic)).map((s) => s.topic)),
)
function initialStop() {
  return campus.find((s) => !lit.value.has(s.topic)) || campus[0]
}
const active = ref(initialStop())
const retry = ref(false)
const miss = ref<number>()
const feedback = ref<HTMLElement>()
const question = ref<HTMLElement>()
const solved = computed(() => lit.value.has(active.value.topic) && !retry.value)
const upcoming = computed(() => {
  const offset = campus.findIndex((s) => s.topic === active.value.topic) + 1
  return [...campus.slice(offset), ...campus.slice(0, offset)].find((s) => !lit.value.has(s.topic))
})
const theme = computed(() => themes[active.value.topic])
function selectStop(stop: (typeof campus)[number]) {
  active.value = stop
  miss.value = undefined
  retry.value = false
}
watch(account, () => selectStop(initialStop()))

async function answer(index: number) {
  if (index !== active.value.correct) {
    miss.value = index
    return
  }
  if (!lit.value.has(active.value.topic)) {
    progress.value.campus = [...(progress.value.campus || []), active.value.topic]
  }
  retry.value = false
  miss.value = undefined
  await nextTick()
  feedback.value?.focus({ preventScroll: true })
}
async function continueTour(repeat: boolean) {
  if (repeat) retry.value = true
  else if (upcoming.value) selectStop(upcoming.value)
  await nextTick()
  question.value?.focus({ preventScroll: true })
}
</script>

<template>
  <section class="campus" aria-labelledby="map-title">
    <div class="wrap tour">
      <div class="intro">
        <div class="kicker">
          <Sparkles :size="17" />
          AI 校园反诈助手
        </div>
        <h1 id="map-title" aria-label="校园反诈地图">
          校园
          <span>反诈地图</span>
          <svg viewBox="0 0 112 58" aria-hidden="true" class="plane">
            <path
              d="M2 49C22 40 27 57 40 46C54 34 40 25 34 34C25 48 52 57 75 25"
              stroke="#659eef"
              stroke-width="2"
              stroke-dasharray="4 5"
              fill="none"
              stroke-linecap="round"
            />
            <path d="M54 16 109 2 83 41 76 24Z" fill="#589bff" />
            <path d="M76 24 109 2 85 29Z" fill="#2868e7" />
            <path d="M76 24 77 37 84 30 109 2Z" fill="#2d6eea" />
            <path d="M77 37 83 27 109 2 85 31Z" fill="#1754d5" />
            <path d="M82 27 109 2 96 40Z" fill="#6db3ff" />
          </svg>
        </h1>
        <p>点选校园地点，答对一题，点亮一站。</p>
      </div>

      <div class="scene" role="group" aria-label="选择校园地点">
        <img src="/art/campus-map.webp" alt="" width="1536" height="1024" fetchpriority="high" />
        <button
          v-for="stop in campus"
          :key="stop.topic"
          type="button"
          class="pin"
          :class="{ lit: lit.has(stop.topic) }"
          :aria-pressed="active.topic === stop.topic"
          :aria-label="stop.place + (lit.has(stop.topic) ? '，已点亮' : '')"
          :style="{ left: stop.x + '%', top: stop.y + '%' }"
          aria-controls="stop-task"
          @click="selectStop(stop)"
        >
          <span>
            <Check v-if="lit.has(stop.topic)" :size="16" :stroke-width="3.5" />
            <MapPin v-else :size="16" />
            {{ stop.place }}
          </span>
        </button>
      </div>

      <div class="task" id="stop-task" aria-live="polite" aria-atomic="true">
        <div class="task-head">
          <h2>
            <MapPin :size="18" />
            {{ active.place }}
            <span>{{ theme.title }}</span>
          </h2>
          <div class="count" :class="{ complete: !upcoming }">
            <Flag v-if="upcoming" :size="15" />
            <Trophy v-else :size="16" />
            已点亮
            <b>{{ lit.size }} / {{ campus.length }}</b>
          </div>
        </div>
        <div :key="active.topic" class="question-wrap">
          <template v-if="!solved">
            <h3 tabindex="-1" ref="question">{{ active.question }}</h3>
            <div class="answers">
              <button
                v-for="(choice, i) in active.choices"
                :key="choice"
                :class="{ miss: miss === i }"
                @click="answer(i)"
              >
                <b>
                  <X v-if="miss === i" :size="15" />
                  <template v-else>{{ i === 0 ? 'A' : 'B' }}</template>
                </b>
                {{ choice }}
                <ChevronRight :size="16" />
              </button>
            </div>
            <p role="status" v-if="miss !== undefined" class="hint">{{ active.hint }}</p>
          </template>
          <template v-else>
            <h3 class="verdict" ref="feedback" tabindex="-1">
              <CircleCheck :size="20" />
              {{ upcoming ? active.place + '已点亮' : '五站全部点亮' }}
              <button class="again" @click="continueTour(true)">
                <RotateCcw :size="14" />
                重答
              </button>
            </h3>
            <p class="reason">{{ active.reason }}</p>
            <div class="further">
              <RouterLink :to="courseLink(theme.course)" class="link">
                <BookOpen :size="16" />
                看短课
              </RouterLink>
              <RouterLink :to="practiceLink(active.topic)" class="link">去演练</RouterLink>
              <button v-if="upcoming" class="btn sm" @click="continueTour(false)">
                下一站
                <ArrowRight :size="15" />
              </button>
              <RouterLink v-else to="/challenge" class="btn sm">
                每日挑战
                <ArrowRight :size="15" />
              </RouterLink>
            </div>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.campus {
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(ellipse at 88% 25%, #d4eeff 0%, transparent 56%),
    linear-gradient(115deg, #f4faff, #e0f2ff 58%, #def2ff);
}
.campus::before,
.campus::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
}
.campus::before {
  background-image:
    linear-gradient(#7abbff1f 1px, transparent 1px),
    linear-gradient(90deg, #7abbff1f 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: linear-gradient(110deg, #0004, transparent 43%, #000b);
}
.campus::after {
  background: linear-gradient(transparent 75%, #fff);
}
.tour {
  display: grid;
  grid-template-columns: 38.5% 59%;
  grid-template-rows: auto auto;
  grid-template-areas: 'intro scene' 'task scene';
  align-items: center;
  justify-content: space-between;
  padding-block: 32px 21px;
}
.intro {
  grid-area: intro;
  align-self: end;
  margin-bottom: 22px;
}
.kicker {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 650;
  color: #205bd9;
  letter-spacing: 0.04em;
}
.kicker svg {
  fill: #5393fa;
  stroke: #316cf0;
}
h1 {
  display: flex;
  align-items: center;
  font-size: clamp(38px, 3.9vw, 56px);
  letter-spacing: -0.035em;
  font-weight: 800;
  line-height: 1.3;
  margin: 9px 0 10px;
  color: #102449;
}
h1 span {
  color: var(--blue);
}
.plane {
  width: 1.85em;
  margin-left: 0.15em;
  transform: translateY(-7%);
}
.intro p {
  font-size: clamp(15px, 1.2vw, 17px);
  color: #425d80;
  letter-spacing: 0.025em;
}
.scene {
  grid-area: scene;
  position: relative;
  isolation: isolate;
}
.scene img {
  width: 100%;
  height: auto;
  mask-image:
    radial-gradient(ellipse 50.5% 31.65% at 50% 67.3%, #000 96%, transparent 100%),
    radial-gradient(ellipse 52% 40% at 50% 43%, #000 93%, transparent 100%),
    radial-gradient(ellipse 37% 45% at 50% 44%, #000 94%, transparent 100%);
}
.pin {
  --bubble: #fff;
  --accent: #2566e9;
  color: #173663;
  position: absolute;
  transform: translate(-50%, -100%);
  height: 54px;
  display: flex;
  padding: 3px 0 14px;
  white-space: nowrap;
  z-index: 1;
}
.pin span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 96px;
  padding: 0 14px;
  border: 1.5px solid #ffffffcc;
  font-size: 15px;
  font-weight: 650;
  border-radius: 13px;
  background: var(--bubble);
  filter: drop-shadow(0 4px 6px #203d7836);
  position: relative;
  transition: transform 0.18s ease;
}
.pin span:after {
  content: '';
  width: 11px;
  height: 11px;
  border-radius: 0 0 2px;
  transform: translateX(-50%) rotate(45deg);
  position: absolute;
  bottom: -6px;
  left: 50%;
  background: var(--bubble);
}
.pin svg {
  color: var(--accent);
  stroke-width: 2.5;
}
.pin:after,
.pin:before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -3px;
  transform: translateX(-50%);
  width: 8px;
  height: 8px;
  border: 2px solid white;
  background: var(--accent);
  border-radius: 50%;
  box-shadow: 0 2px 4px #10345842;
}
.pin:before {
  display: none;
}
.pin.lit {
  --accent: #078366;
  --bubble: #eafff7;
  color: #026950;
}
.pin.lit svg {
  stroke-width: 3;
}
.pin[aria-pressed='true'] {
  --bubble: var(--accent);
  color: #fff;
  z-index: 2;
}
.pin[aria-pressed='true'] span {
  transform: translateY(-5px) scale(1.07);
}
.pin[aria-pressed='true'] svg {
  color: #fff;
}
.pin[aria-pressed='true']:before {
  display: block;
  animation: pulse 2.4s ease-out infinite;
}
@keyframes pulse {
  from {
    opacity: 0.9;
    transform: translateX(-50%) scale(0.7);
  }
  78%,
  to {
    opacity: 0;
    transform: translateX(-50%) scale(2.8);
  }
}
@media (hover: hover) {
  .pin:hover {
    --bubble: var(--accent);
    color: white;
  }
  .pin:hover svg {
    color: white;
  }
  .pin:hover span {
    transform: translateY(-5px);
  }
}
.task {
  grid-area: task;
  align-self: start;
  background: #ffffffed;
  border: 1px solid #fff;
  border-radius: 21px;
  padding: 21px 24px 23px;
  box-shadow:
    0 14px 34px #264e8610,
    0 2px 6px #3d73d008,
    0 0 0 4px #ffffff5c;
}
.task-head,
.task-head h2,
.count,
.answers button,
.verdict,
.again,
.further {
  display: flex;
  align-items: center;
}
.task-head {
  justify-content: space-between;
  gap: 5px;
  flex-wrap: wrap;
}
.task-head h2 {
  color: #1e5bd5;
  font-size: 16px;
  gap: 5px;
}
.task-head h2 span {
  color: #566c89;
  font-size: 14px;
  font-weight: 500;
  border-left: 1px solid #d1deed;
  padding-left: 11px;
  margin-left: 6px;
}
.count {
  gap: 5px;
  color: #576c89;
  font-size: 13px;
}
.count svg {
  color: #3575ec;
}
.count b {
  color: #28539e;
  font-variant-numeric: tabular-nums;
}
.count.complete,
.count.complete b,
.count.complete svg {
  color: var(--good);
}
.question-wrap {
  margin-top: 13px;
  animation: appear 0.23s ease;
}
@keyframes appear {
  from {
    opacity: 0.35;
    transform: translateY(3px);
  }
}
h3 {
  white-space: pre-line;
  font-size: clamp(17px, 1.35vw, 20px);
  line-height: 1.52;
  letter-spacing: 0.005em;
  font-weight: 650;
}
.answers {
  display: grid;
  gap: 9px;
  margin-top: 16px;
}
.answers button {
  text-align: left;
  gap: 12px;
  border-radius: 12px;
  border: 1px solid #dce8f9;
  background: #f6faff;
  transition:
    background 0.18s,
    border-color 0.18s;
  min-height: 45px;
  padding: 8px 13px;
  font-weight: 500;
  color: #2d4566;
}
.answers button b {
  font-size: 13px;
  color: var(--blue);
  background: #e1edff;
  border-radius: 7px;
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  flex: none;
}
.answers button > svg {
  margin-left: auto;
  color: #637fa3;
}
.answers button:hover,
.answers button:focus-visible {
  background: #e9f3ff;
  border-color: #81b2f4;
  color: #1855cb;
}
.answers button:hover b,
.answers button:focus-visible b {
  background: var(--blue);
  color: white;
}
.answers button.miss {
  background: #fff6f0;
  color: #983c14;
  border-color: #f8b88d;
}
.answers button.miss b {
  background: #ffe6d4;
  color: inherit;
}
.hint {
  color: #a44116;
  font-size: 14px;
  margin-top: 11px;
}
.verdict {
  gap: 7px;
  color: var(--good);
}
.again {
  gap: 5px;
  font-size: 13px;
  font-weight: 500;
  color: #516382;
  margin-left: auto;
  min-height: 30px;
}
.again:hover {
  color: var(--blue);
}
.reason {
  font-size: 15px;
  color: #334e70;
  margin: 9px 0 14px;
  line-height: 1.7;
  min-height: 76px;
}
.further {
  gap: 20px;
}
.further .link {
  font-weight: 600;
  gap: 6px;
  font-size: 14px;
  min-height: 38px;
}
.further .btn {
  margin-left: auto;
}
@media (max-width: 1160px) {
  .tour {
    grid-template-columns: 40% 58%;
    padding-block: 29px 26px;
  }
  .task {
    padding: 18px;
  }
  .intro {
    margin-bottom: 17px;
  }
  .kicker {
    font-size: 14px;
  }
  .pin {
    height: 50px;
  }
  .pin span {
    font-size: 14px;
    min-width: 86px;
    padding: 0 11px;
  }
  .answers button {
    font-size: 14px;
    gap: 9px;
  }
}
@media (max-width: 960px) {
  .tour {
    grid-template-columns: 42% 56%;
  }
  .task {
    padding: 16px;
  }
  .task-head h2 {
    font-size: 14px;
  }
  .task-head h2 span {
    font-size: 13px;
    margin-left: 3px;
    padding-left: 8px;
  }
  .count {
    font-size: 12px;
    gap: 4px;
  }
  .count svg {
    display: none;
  }
  .intro p {
    font-size: 14px;
  }
  .answers button {
    padding: 8px;
    line-height: 1.45;
  }
  .pin {
    height: 47px;
  }
  .pin span {
    font-size: 13px;
    min-width: 78px;
    padding: 0 9px;
    gap: 3px;
  }
  .pin svg {
    width: 14px;
  }
  .further {
    gap: 12px;
  }
  .further .btn {
    padding-inline: 11px;
  }
}
@media (max-width: 799px) {
  .tour {
    grid-template-columns: 1fr;
    grid-template-areas: 'intro' 'scene' 'task';
    justify-items: center;
    padding-block: 23px 6px;
  }
  .intro {
    display: grid;
    justify-items: center;
    margin-bottom: 8px;
  }
  .kicker {
    font-size: 13px;
  }
  .kicker svg {
    width: 15px;
  }
  h1 {
    font-size: clamp(31px, 7.8vw, 40px);
    margin: 5px 0;
  }
  .plane {
    position: absolute;
    left: calc(50% + 2.95em);
    width: 1.39em;
  }
  .scene {
    width: min(100%, 510px);
  }
  .task {
    width: min(100%, 510px);
    margin-top: 8px;
    padding: 18px;
    box-shadow: 0 8px 22px #264e8612;
    border-color: #dfebfc;
  }
  .answers button {
    padding: 9px 11px;
  }
  .count svg {
    display: block;
  }
  .reason {
    min-height: 0;
  }
  .further {
    gap: 18px;
  }
  .campus::after {
    background: linear-gradient(transparent 52%, #fff);
  }
}
@media (max-width: 480px) {
  .intro {
    margin-bottom: 11px;
  }
  .intro p {
    font-size: 13px;
  }
  .task {
    padding: 16px;
    border-radius: 17px;
    margin-top: 9px;
  }
  .question-wrap {
    margin-top: 9px;
  }
  .answers {
    margin-top: 12px;
    gap: 8px;
  }
  .pin {
    height: 44px;
    padding: 0 0 15px;
  }
  .pin span {
    border-radius: 10px;
    font-size: 12px;
    min-width: 68px;
    padding: 0 7px;
  }
  .pin svg {
    width: 13px;
  }
  .pin[aria-pressed='true'] span {
    transform: translateY(-2px) scale(1.05);
  }
  .pin:before,
  .pin:after {
    width: 6px;
    height: 6px;
    bottom: 0;
  }
  .further {
    gap: 14px;
  }
}
@media (max-width: 370px) {
  .tour {
    padding-top: 17px;
  }
  .count svg {
    display: none;
  }
  .task {
    padding: 13px;
  }
  .task-head h2 span {
    font-size: 12px;
  }
  h3 {
    font-size: 16px;
  }
  .further {
    gap: 10px;
  }
  .answers button {
    padding: 7px 9px;
    gap: 7px;
    font-size: 13px;
  }
  .further .link,
  .further .btn {
    font-size: 13px;
  }
  .further .btn {
    padding-inline: 8px;
  }
  .pin span {
    min-width: 61px;
    padding: 0 5px;
  }
}
</style>
