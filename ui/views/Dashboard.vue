<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight,
  ChartNoAxesColumn,
  ChevronRight,
  Settings2,
  Trophy,
  History,
  GraduationCap,
  MessagesSquare,
  ScanLine,
  LockKeyhole,
} from '@lucide/vue'
import { displayName, progress, dateText, account } from '../lib/store'
import { milestones, activity, recommend } from '../lib/learning'
import { ending, storyFor } from '../lib/lab/calls'
import { courses } from '../lib/courses'
import { isTopic, themes, practiceLink, art, courseLink } from '../lib/topics'
import HistoryList from '../components/HistoryList.vue'
const days = computed(() => activity(progress.value))
const max = computed(() => Math.max(1, ...days.value.map((v) => v.count)))
const total = computed(() => days.value.reduce((n, d) => n + d.count, 0))
const badges = computed(() => milestones(progress.value))
const next = computed(() => recommend(progress.value))
const tab = ref('情景演练')
const stats = computed(() => [
  {
    icon: ScanLine,
    label: '已存报告',
    value: progress.value.reports.length,
    unit: '份',
    to: '/scan',
    color: 'sky',
  },
  {
    icon: MessagesSquare,
    label: '完整演练',
    value: progress.value.practice.length,
    unit: '次',
    to: '/practice',
    color: 'mint',
  },
  {
    icon: GraduationCap,
    label: '完成短课',
    value: progress.value.learning.length,
    unit: '/ ' + courses.length,
    to: '/academy',
    color: 'iris',
  },
  {
    icon: Trophy,
    label: '挑战最高分',
    value: progress.value.challenges.length
      ? Math.max(...progress.value.challenges.map((c) => c.score))
      : '—',
    unit: '分',
    to: '/challenge',
    color: 'honey',
  },
])
const records = computed(() => {
  const p = progress.value
  if (tab.value === '情景演练')
    return p.practice.flatMap((t) =>
      isTopic(t.scenario)
        ? [
            {
              to: practiceLink(t.scenario),
              title: themes[t.scenario].title,
              date: t.date,
              result: '安全分 ' + t.score,
            },
          ]
        : [],
    )
  if (tab.value === '来电剧场')
    return (p.calls || []).map((t) => {
      const story = storyFor(t.story)
      return {
        title: story.name,
        date: t.date,
        result: ending(story, t.contact, t.action).title,
        to: { path: '/lab/call', query: { record: t.id } },
      }
    })
  if (tab.value === '每日挑战')
    return p.challenges.map((t) => ({
      to: { path: '/challenge', query: { record: t.id } },
      title: '每日挑战 · ' + t.level,
      date: t.date,
      result: t.score + ' 分',
    }))
  return p.learning
    .slice()
    .reverse()
    .map((id) => ({
      to: courseLink(id),
      title: courses.find((c) => c.id === id)?.title,
      date: p.learnedAt[id],
      result: '已完成',
    }))
})
</script>
<template>
  <div class="view wrap">
    <div class="page-title">
      <div>
        <h1>成长记录</h1>
        <p class="lead">{{ displayName }}，这里记录了你在本机的练习和学习进度。</p>
      </div>
      <RouterLink to="/profile" class="btn ghost">
        <Settings2 :size="18" />
        安全档案
      </RouterLink>
    </div>
    <div class="stats">
      <RouterLink v-for="item in stats" :key="item.label" :to="item.to" :class="['panel', item.color]">
        <span class="metric"><component :is="item.icon" /></span>
        <div>
          <p class="fine">{{ item.label }}</p>
          <b>{{ item.value }}</b>
          <span class="fine">{{ item.unit }}</span>
        </div>
        <ChevronRight :size="17" />
      </RouterLink>
    </div>
    <div class="split">
      <div class="stack">
        <section class="panel pad">
          <div class="flex-between">
            <h2 class="block-title">
              <ChartNoAxesColumn />
              近 14 天
            </h2>
            <span class="fine mb">共 {{ total }} 次活动</span>
          </div>
          <div v-if="!total" class="first-steps">
            <img src="/art/growth.webp" alt="" width="78" />
            <div>
              <b>从第一次判断开始</b>
              <p>每完成一次检测或学习，这里就会多一条记录。</p>
              <RouterLink to="/challenge" class="link">
                去做一次自测
                <ArrowRight />
              </RouterLink>
            </div>
          </div>
          <div
            v-else
            class="chart"
            role="img"
            :aria-label="days.map((d) => d.label + ' ' + d.count + '次').join('，')"
          >
            <div
              v-for="(d, i) in days"
              :key="i"
              class="column"
              :title="d.label + ' · ' + d.count + ' 次'"
            >
              <b v-if="d.count">{{ d.count }}</b>
              <div
                class="bar"
                :class="{ active: d.count }"
                :style="{ height: d.count ? Math.max(6, (d.count / max) * 112) + 'px' : '4px' }"
              ></div>
              <span>{{ i === 13 ? '今' : d.day }}</span>
            </div>
          </div>
          <p class="fine mt">按保存在本机的报告、完整演练、剧场复盘、挑战和已完成短课统计。</p>
        </section>
        <section class="panel pad">
          <h2 class="block-title">
            <History />
            训练记录
          </h2>
          <div class="tabs">
            <button
              v-for="key in ['情景演练', '每日挑战', '反诈课堂', '来电剧场']"
              :key="key"
              :aria-pressed="tab === key"
              @click="tab = key"
            >
              {{ key }}
            </button>
          </div>
          <div v-if="!records.length" class="empty">
            <p>还没有{{ tab }}记录</p>
            <RouterLink
              class="link"
              :to="
                tab === '情景演练'
                  ? '/practice'
                  : tab === '每日挑战'
                    ? '/challenge'
                    : tab === '来电剧场'
                      ? '/lab/call'
                      : '/academy'
              "
            >
              开始{{ tab }}
              <ArrowRight />
            </RouterLink>
          </div>
          <div v-else class="history">
            <RouterLink v-for="(r, i) in records" :key="i" :to="r.to">
              <div>
                <strong>{{ r.title }}</strong>
                <p class="fine">{{ dateText(r.date) }}</p>
              </div>
              <span class="pill">{{ r.result }}</span>
              <ChevronRight :size="17" />
            </RouterLink>
          </div>
        </section>
        <HistoryList :limit="4" />
      </div>
      <aside class="stack">
        <section class="panel suggest pad">
          <img src="/art/buddy.webp" width="60" alt="" />
          <span class="pill">下一步建议</span>
          <h2>{{ next.title }}</h2>
          <p>{{ next.reason }}</p>
          <RouterLink class="btn sm" :to="next.link">
            {{ next.label }}
            <ArrowRight :size="16" />
          </RouterLink>
        </section>
        <section class="panel pad">
          <div class="flex-between">
            <h2 class="block-title">
              <Trophy />
              我的徽章
            </h2>
            <span class="fine mb">
              {{ badges.filter((b) => b.active).length }} / {{ badges.length }}
            </span>
          </div>
          <div class="awards">
            <div v-for="b in badges" :key="b.label" :class="{ locked: !b.active }">
              <img :src="art(b.icon)" width="60" height="60" alt="" />
              <div>
                <b>{{ b.label }}</b>
                <p class="fine">{{ b.desc }}</p>
              </div>
              <span v-if="!b.active" class="visually-hidden">未解锁</span>
            </div>
          </div>
        </section>
        <p class="fine flex">
          <LockKeyhole :size="14" />
          {{
            account ? '当前身份的记录仅保存在本机。' : '访客记录仅保存在本机，登录后会切换到另一份记录。'
          }}
        </p>
      </aside>
    </div>
  </div>
</template>
<style scoped>
.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 17px;
  margin-bottom: 22px;
}
.stats a,
.history a {
  display: flex;
  align-items: center;
  gap: 15px;
}
.stats a {
  padding: 20px 24px;
}
.metric {
  width: 52px;
  aspect-ratio: 1;
  border-radius: 16px;
  background: var(--tint);
  color: var(--accent);
  display: grid;
  place-items: center;
}
.stats b {
  font-size: 29px;
  line-height: 1.24;
}
.stats a > svg {
  margin-left: auto;
  color: #91a2b7;
}
.stats a:hover,
.history a:hover {
  color: var(--blue);
}
.first-steps {
  background: linear-gradient(125deg, #f2f6ff, #f0fcfa);
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 28px;
  border-radius: 14px;
  margin-bottom: 14px;
}
.first-steps p {
  color: var(--text);
  margin: 5px 0 10px;
  font-size: 14px;
}
@media (max-width: 600px) {
  .first-steps {
    gap: 10px;
    padding: 14px;
  }
  .first-steps img {
    width: 57px;
  }
  .first-steps p {
    font-size: 13px;
  }
}
.chart {
  display: flex;
  justify-content: space-between;
  gap: 5px;
  min-height: 175px;
  background: repeating-linear-gradient(to top, transparent 0 39px, #edf1f7 39px 40px);
  background-position: 0 -34px;
}
.column {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: end;
  gap: 7px;
  flex: 1;
  font-size: 12px;
  color: var(--muted);
}
.column:last-child,
.column b {
  color: var(--blue);
}
.bar {
  background: #e2eaf7;
  width: 58%;
  max-width: 25px;
  border-radius: 6px 6px 2px 2px;
}
.active {
  background: linear-gradient(#59acff, #3562f8);
}
.column:hover .active {
  background: var(--darkblue);
}
.history {
  max-height: 408px;
  overflow: auto;
  margin-top: 12px;
}
.history a {
  font-size: 14px;
  padding: 15px 0;
}
.history a + a {
  border-top: 1px solid var(--line);
}
.history .pill {
  margin-left: auto;
}
.suggest {
  position: relative;
  background: linear-gradient(120deg, #eff7ff, #e4ebff);
}
.suggest img {
  position: absolute;
  right: 21px;
  top: 17px;
  border: 3px solid #fffe;
  border-radius: 50%;
}
.suggest .pill {
  background: #ffffffb8;
}
.suggest h2 {
  margin: 18px 0 9px;
  max-width: calc(100% - 54px);
  font-size: 20px;
}
.suggest p {
  color: var(--text);
  font-size: 14px;
  margin-bottom: 19px;
}
.awards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 9px;
}
.awards > div {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 7px;
  font-size: 14px;
}
.awards .fine {
  font-size: 12px;
}
.locked img {
  filter: grayscale(0.92);
  opacity: 0.44;
}
.locked b {
  color: #617490;
}
.visually-hidden {
  position: absolute;
  clip-path: inset(50%);
  width: 1px;
  height: 1px;
  overflow: hidden;
}
@media (max-width: 1050px) {
  .stats a {
    padding: 16px;
  }
  .metric {
    width: 45px;
  }
}
@media (max-width: 850px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .split > .stack {
    display: contents;
  }
  .suggest {
    order: -1;
  }
  .awards {
    grid-template-columns: repeat(4, 1fr);
  }
}
@media (max-width: 600px) {
  .stats {
    gap: 10px;
    margin-bottom: 16px;
  }
  .stats a {
    padding: 12px;
    gap: 9px;
  }
  .stats a > svg {
    display: none;
  }
  .stats b {
    font-size: 23px;
  }
  .stats .fine {
    font-size: 12px;
  }
  .metric {
    width: 35px;
    border-radius: 11px;
  }
  .metric svg {
    width: 19px;
  }
  .awards {
    grid-template-columns: 1fr 1fr;
  }
  .column {
    font-size: 10px;
  }
  .chart {
    gap: 3px;
  }
  .bar {
    width: 74%;
  }
  .suggest h2 {
    font-size: 18px;
  }
}
@media (max-width: 500px) {
  .tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .history .pill {
    max-width: 46%;
    white-space: normal;
    text-align: center;
  }
}
</style>
