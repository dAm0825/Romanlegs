<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  History,
} from '@lucide/vue'
import HomeTools from '../components/HomeTools.vue'
import CampusMap from '../components/CampusMap.vue'
import TopicCard from '../components/TopicCard.vue'
import { useNews } from '../lib/api'
import { progress } from '../lib/store'
import { art, caseLink, isTopic, topicIDs, scenarioFor, themes } from '../lib/topics'
const { data: news, error, load } = useNews()
const topics = computed(() =>
  [...new Set([...progress.value.profile.interests.filter(isTopic), ...topicIDs])].slice(0, 4),
)
const recent = computed(() =>
  [...news.value].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 3),
)
const today = computed(() =>
  progress.value.challenges.find((r) => new Date(r.date).toDateString() === new Date().toDateString()),
)
</script>
<template>
  <div class="home">
    <CampusMap />
    <div class="wrap home-content">
      <HomeTools />
      <section>
        <div class="section-head">
          <h2>
            情景演练
            <span class="training-note">和 AI 过招，练习如何拒绝</span>
          </h2>
          <RouterLink to="/practice" class="link">
            全部场景
            <ChevronRight />
          </RouterLink>
        </div>
        <div class="cards"><TopicCard v-for="id in topics" :key="id" :topic="id" /></div>
      </section>
      <div class="feed">
        <section class="panel pad">
          <div class="section-head">
            <h2>真实案例</h2>
            <RouterLink to="/cases" class="link">
              案例库
              <ChevronRight />
            </RouterLink>
          </div>
          <div v-if="error" class="alert">
            {{ error }}
            <button class="link" @click="load">重试</button>
          </div>
          <RouterLink v-for="n in recent" :key="n.id" :to="caseLink(n.id)" class="article">
            <div class="case-icon" :class="themes[scenarioFor(n.category, n.title) || 'customer'].tint">
              <img
                :src="art(themes[scenarioFor(n.category, n.title) || 'customer'].art)"
                alt=""
                width="50"
                loading="lazy"
              />
            </div>
            <div>
              <h3>{{ n.title }}</h3>
              <p class="meta">
                {{ n.source }}
                <span>·</span>
                {{ n.published }}
              </p>
            </div>
            <ChevronRight :size="18" />
          </RouterLink>
        </section>
        <aside>
          <section class="daily">
            <img src="/art/trophy.webp" width="158" loading="lazy" alt="" />
            <h2>每日挑战</h2>
            <p v-if="today">
              <CheckCircle2 :size="16" />
              今日已完成 · 答对 {{ today.correct }} / {{ today.total }} 题
            </p>
            <p v-else>
              <Clock3 :size="16" />
              10 道选择题 · 约 3 分钟
            </p>
            <RouterLink to="/challenge" class="btn sm">
              {{ today ? '再次挑战' : '开始挑战' }}
              <ArrowRight :size="16" />
            </RouterLink>
          </section>
          <section class="panel shortcuts">
            <RouterLink to="/academy">
              <BookOpen />
              反诈课堂
              <ChevronRight />
            </RouterLink>
            <RouterLink to="/dashboard">
              <History />
              成长记录
              <ChevronRight />
            </RouterLink>
          </section>
          <button class="privacy" @click="$router.push('/profile')">
            <ShieldCheck :size="18" />
            管理本机隐私与记录
            <ChevronRight :size="15" />
          </button>
        </aside>
      </div>
    </div>
  </div>
</template>
<style scoped>
.home {
  background: linear-gradient(white 48%, #f6f9ff);
}
.home-content {
  padding-top: 32px;
  padding-bottom: 68px;
}
.section-head h2 {
  font-size: 25px;
  gap: 16px;
}
.training-note {
  font-size: 14px;
  letter-spacing: 0;
  color: var(--muted);
  font-weight: 400;
  align-self: end;
  padding-bottom: 2px;
}
.cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}
.feed {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(360px, 1fr);
  gap: 24px;
  margin-top: 34px;
}
.feed .section-head {
  margin-bottom: 4px;
}
.feed h2 {
  font-size: 22px;
}
.article {
  display: flex;
  align-items: center;
  gap: 17px;
  padding: 17px 0;
}
.article:not(:last-child) {
  border-bottom: 1px solid var(--line);
}
.article:last-child {
  padding-bottom: 0;
}
.article:hover h3,
.shortcuts a:hover {
  color: var(--blue);
}
.article h3 {
  font-size: 16px;
  line-height: 1.6;
  margin-bottom: 6px;
}
.article > svg {
  margin-left: auto;
  color: #8496b2;
}
.case-icon {
  width: 60px;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 15px;
  background: var(--tint);
  flex: none;
}
aside {
  display: grid;
  grid-template-rows: auto auto 1fr;
  gap: 18px;
}
.daily {
  background: linear-gradient(112deg, #eef3ff, #dceaff);
  border-radius: 20px;
  padding: 25px;
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.daily:before {
  content: '';
  position: absolute;
  inset: -60% -35% -50% 49%;
  border: 1px solid #fffd;
  border-radius: 50%;
  box-shadow:
    0 0 0 17px #fff3,
    0 0 0 32px #fff2;
  z-index: -1;
}
.daily img {
  position: absolute;
  right: 3%;
  top: 10%;
  width: 35%;
  max-width: 150px;
  z-index: -1;
  transform: rotate(10deg);
  filter: drop-shadow(0 10px 10px #6081af1f);
}
.daily p {
  font-size: 14px;
  margin: 9px 0 21px;
  color: var(--text);
  display: flex;
  gap: 5px;
  align-items: center;
}
.shortcuts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 24px 0;
}
.shortcuts a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-weight: 600;
  font-size: 15px;
}
.shortcuts a + a {
  border-left: 1px solid var(--line);
}
.shortcuts svg {
  color: var(--blue);
  width: 20px;
}
.shortcuts svg:last-child {
  width: 15px;
  color: #8797ab;
}
.privacy {
  display: flex;
  align-items: center;
  gap: 7px;
  justify-content: center;
  font-size: 13px;
  color: var(--muted);
}
.privacy:hover {
  color: var(--blue);
}

@media (max-width: 1170px) {
  .cards {
    gap: 15px;
  }
  .feed {
    gap: 18px;
  }
  .article {
    gap: 12px;
  }
  .daily {
    padding: 23px;
  }
}
@media (max-width: 1000px) {
  .article h3 {
    font-size: 15px;
  }
  .feed {
    grid-template-columns: 1fr 320px;
  }
  .daily img {
    width: 32%;
    right: 2%;
    top: 27%;
  }
  .daily p {
    font-size: 13px;
  }
}
@media (max-width: 900px) {
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .feed {
    grid-template-columns: 1fr;
  }
  .home-content {
    padding-top: 25px;
  }
  .daily img {
    top: 7%;
    right: 8%;
    width: 145px;
  }
}
@media (max-width: 760px) {
  .training-note {
    display: none;
  }
  .section-head h2,
  .feed h2 {
    font-size: 21px;
  }
}
@media (max-width: 600px) {
  .home-content {
    padding-top: 20px;
    padding-bottom: 35px;
  }
  .cards {
    gap: 12px;
  }
  .feed {
    margin-top: 22px;
  }
  .article {
    gap: 11px;
    padding: 14px 0;
  }
  .article .meta {
    font-size: 11px;
    gap: 3px;
  }
  .case-icon {
    width: 43px;
    border-radius: 12px;
  }
  .case-icon img {
    width: 37px;
  }
  .article h3 {
    font-size: 14px;
    margin-bottom: 5px;
  }
  .daily {
    padding: 20px;
  }
  .daily img {
    width: 32%;
    right: 4%;
    top: 15%;
  }
  .shortcuts a {
    font-size: 14px;
    gap: 6px;
  }
  .shortcuts {
    padding: 19px 0;
  }
}
@media (max-width: 355px) {
  .cards {
    gap: 9px;
  }
  .daily img {
    width: 28%;
    top: 35%;
  }
}
</style>
