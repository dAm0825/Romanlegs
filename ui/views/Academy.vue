<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Lightbulb,
  ShieldCheck,
  Check,
  CircleCheck,
  ChevronRight,
  RotateCcw,
  Trophy,
} from '@lucide/vue'
import { courses } from '../lib/courses'
import { checks, groups } from '../lib/checkpoints'
import { topicIDs, themes, practiceLink, courseLink, art } from '../lib/topics'
import { progress, notify } from '../lib/store'
const route = useRoute()
const selected = computed(() => courses.find((c) => c.id === route.query.lesson))
const active = ref('全部'),
  picked = ref<boolean>()
const learned = (id: string) => progress.value.learning.includes(id)
const items = computed(() =>
  courses.filter(
    (c) =>
      active.value === '全部' ||
      (active.value === '未完成'
        ? !learned(c.id)
        : groups.find((g) => g.name === active.value)?.ids.includes(c.id)),
  ),
)
const next = computed(() => courses.find((c) => c.id !== selected.value?.id && !learned(c.id)))
const themeFor = (id: string) => topicIDs.find((t) => themes[t].course === id)
const topic = computed(() => selected.value && themeFor(selected.value.id))
const completed = computed(() => progress.value.learning.length)
const mastered = computed(() => selected.value && checks[selected.value.id][1] === picked.value)
function answer(value: boolean) {
  const id = selected.value?.id
  if (!id) return
  picked.value = value
  if (mastered.value && !learned(id)) {
    progress.value.learning.push(id)
    progress.value.learnedAt[id] = new Date().toISOString()
    notify('本节已完成，学习进度已更新。')
  }
}
function cover(id: string) {
  const topic = themeFor(id)
  if (topic) return themes[topic]
  return {
    tint: id === 'emergency' ? 'rose' : 'sky',
    art:
      (
        { emergency: 'alarm', recruitment: 'job', 'training-refund': 'wallet' } as Record<string, string>
      )[id] || 'shield',
  }
}
</script>
<template>
  <div class="wrap view">
    <template v-if="!selected">
      <div class="page-title">
        <div>
          <h1>反诈课堂</h1>
          <p class="lead">每节课记住一个关键判断，再用一道题试试自己。</p>
        </div>
        <RouterLink to="/challenge" class="btn">
          <Trophy :size="19" />
          每日挑战
          <ArrowRight :size="17" />
        </RouterLink>
      </div>
      <div class="banner">
        <img src="/art/school.webp" width="136" alt="" />
        <div>
          <span class="fine">短课学习进度</span>
          <h2>
            {{ completed }}
            <small>/ {{ courses.length }} 节</small>
          </h2>
          <progress :max="courses.length" :value="completed" aria-label="短课进度" />
        </div>
        <div class="continue">
          <p>{{ next ? (completed ? '下一节推荐' : '从这节开始') : '短课已全部完成' }}</p>
          <RouterLink v-if="next" :to="courseLink(next.id)">
            {{ next.title }}
            <ChevronRight :size="18" />
          </RouterLink>
          <RouterLink v-else to="/dashboard">
            看看我的成长
            <ChevronRight :size="18" />
          </RouterLink>
        </div>
      </div>
      <div class="choices mb">
        <button
          v-for="g in ['全部', ...groups.map((g) => g.name), '未完成']"
          :key="g"
          class="chip"
          :aria-pressed="active === g"
          @click="active = g"
        >
          {{ g }}
        </button>
      </div>
      <div class="lesson-grid">
        <RouterLink v-for="c in items" :key="c.id" class="panel lesson" :to="courseLink(c.id)">
          <div class="cover" :class="cover(c.id).tint">
            <img :src="art(cover(c.id).art)" alt="" width="56" />
          </div>
          <div class="lesson-copy">
            <span class="meta">
              第 {{ c.code }} 节
              <b v-if="learned(c.id)" class="flex">
                <Check :size="13" />
                已完成
              </b>
            </span>
            <h3>{{ c.title }}</h3>
            <p>{{ c.summary }}</p>
          </div>
          <ChevronRight :size="18" />
        </RouterLink>
      </div>
      <div v-if="!items.length" class="panel empty">
        <CircleCheck />
        短课已全部完成！
        <RouterLink class="link" to="/challenge">试试每日挑战</RouterLink>
      </div>
    </template>
    <template v-else>
      <RouterLink to="/academy" class="back">
        <ArrowLeft />
        所有短课
      </RouterLink>
      <div class="split">
        <section class="panel content">
          <div class="title" :class="cover(selected.id).tint">
            <div>
              <p class="flex">
                <BookOpen :size="17" />
                第 {{ selected.code }} 节
              </p>
              <h1>{{ selected.title }}</h1>
              <p>{{ selected.summary }}</p>
            </div>
            <img :src="art(cover(selected.id).art)" alt="" width="148" />
          </div>
          <div class="pad">
            <h2 class="block-title">
              <ShieldCheck />
              记住这三点
            </h2>
            <ol class="steps">
              <li v-for="s in selected.principles" :key="s">{{ s }}</li>
            </ol>
            <p class="note flex">
              <Lightbulb :size="19" />
              {{ selected.warning }}
            </p>
          </div>
        </section>
        <aside class="stack">
          <section class="panel pad">
            <h2 class="block-title">
              <CircleCheck />
              随堂判断
            </h2>
            <p class="question">{{ checks[selected.id][0] }}</p>
            <div class="choices">
              <button
                v-for="v in [true, false]"
                :key="String(v)"
                class="btn"
                :class="picked === v ? '' : 'ghost'"
                @click="answer(v)"
                :disabled="!!mastered"
              >
                {{ v ? '正确' : '错误' }}
              </button>
            </div>
            <div v-if="picked !== undefined" aria-live="polite">
              <template v-if="mastered">
                <p class="correct mt flex">
                  <Check :size="18" />
                  判断正确，本节已完成。
                </p>
                <RouterLink v-if="next" :to="courseLink(next.id)" class="btn full mt">
                  下一节 · {{ next.title }}
                  <ArrowRight :size="16" />
                </RouterLink>
                <RouterLink v-else to="/challenge" class="btn full mt">参加每日挑战</RouterLink>
              </template>
              <div v-else class="alert mt">
                再想一想。{{ selected.warning }}
                <button class="link" @click="picked = undefined">
                  <RotateCcw />
                  重新判断
                </button>
              </div>
            </div>
          </section>
          <RouterLink v-if="topic" :to="practiceLink(topic)" class="panel pad flex-between">
            <b>相关演练 · {{ themes[topic].title }}</b>
            <ArrowRight :size="18" />
          </RouterLink>
        </aside>
      </div>
    </template>
  </div>
</template>
<style scoped>
.banner {
  display: flex;
  align-items: center;
  gap: 30px;
  padding: 19px 42px;
  margin-bottom: 26px;
  border-radius: 22px;
  background: linear-gradient(120deg, #e2f1ff, #e0e9ff 54%, #eceaff);
  overflow: hidden;
}
.banner img {
  transform: rotate(-9deg);
  width: 119px;
}
.banner > div:first-of-type {
  flex: 1;
  max-width: 475px;
}
.banner h2 {
  font-size: 30px;
  color: var(--blue);
  margin: 2px 0 12px;
}
.banner small {
  color: #526884;
  font-size: 15px;
  font-weight: 500;
}
.banner progress {
  background: #ffffffc4;
}
.banner progress::-webkit-progress-bar {
  background: #ffffffc4;
}
.continue {
  margin-left: auto;
  padding: 20px 32px;
  border-left: 1px solid #c8d5f4;
  min-width: 32%;
  color: #526281;
  font-size: 14px;
}
.continue a {
  font-size: 20px;
  font-weight: 650;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
  margin-top: 5px;
}
.continue a:hover {
  color: var(--blue);
}
.lesson-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.lesson {
  display: flex;
  align-items: center;
  gap: 17px;
  padding: 24px 20px;
  transition:
    box-shadow 0.2s,
    border-color 0.2s,
    transform 0.2s;
}
.lesson:hover {
  transform: translateY(-2px);
  border-color: #b8d4ff;
  box-shadow: 0 7px 24px #3064cd0b;
}
.cover {
  display: grid;
  place-items: center;
  border-radius: 18px;
  width: 68px;
  aspect-ratio: 1;
  flex: none;
  background: var(--tint);
}
.lesson-copy b,
.correct {
  color: var(--good);
  font-weight: 550;
  gap: 4px;
}
.lesson-copy h3 {
  margin: 5px 0;
}
.lesson-copy p {
  font-size: 14px;
  color: var(--muted);
  line-height: 1.65;
}
.lesson > svg {
  margin-left: auto;
  color: #97a8c1;
}
.content {
  overflow: hidden;
}
.title {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
  padding: 32px;
  background: linear-gradient(125deg, var(--tint), var(--wash));
}
.title h1 {
  margin: 12px 0;
  font-size: 32px;
}
.title .flex {
  font-size: 14px;
  font-weight: 600;
  color: var(--accent);
}
.question {
  line-height: 1.9;
  font-size: 17px;
  margin-bottom: 20px;
}
.choices .btn {
  flex: 1;
}
.alert button {
  display: flex;
  margin-top: 10px;
}
@media (max-width: 1150px) {
  .lesson-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .banner {
    padding: 20px;
  }
  .continue {
    padding: 18px;
  }
  .title img {
    width: 95px;
  }
}
@media (max-width: 760px) {
  .lesson-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .lesson {
    padding: 17px;
    gap: 15px;
  }
  .cover {
    width: 54px;
  }
  .cover img {
    width: 46px;
  }
  .banner {
    display: grid;
    grid-template-columns: 65px 1fr;
    gap: 12px 18px;
    padding: 18px;
  }
  .continue {
    grid-column: 1/-1;
    border-left: 0;
    border-top: 1px solid #c7d8ef;
    margin: 0;
    padding: 12px 0 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .continue a {
    font-size: 15px;
    gap: 2px;
    margin: 0;
  }
  .banner h2 {
    font-size: 23px;
  }
  .title {
    padding: 20px;
    gap: 12px;
  }
  .title h1 {
    font-size: 22px;
  }
  .title img {
    width: 75px;
  }
  .title p {
    font-size: 14px;
  }
  .lesson-copy p {
    font-size: 13px;
  }
  .full {
    white-space: normal;
  }
}
</style>
