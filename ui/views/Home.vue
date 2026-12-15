<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRight,
  ChevronRight,
  Sparkles,
  Clock3,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  History,
} from '@lucide/vue'
import LabStrip from '../components/lab/LabStrip.vue'
import Detector from '../components/Detector.vue'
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
    <section class="hero">
      <picture>
        <img src="/art/campus.webp" width="2098" height="749" alt="" fetchpriority="high" />
      </picture>
      <div class="wrap stage">
        <div class="hero-copy">
          <div class="tagline">
            <Sparkles :size="18" />
            AI 校园反诈助手
          </div>
          <h1>
            这条消息，
            <span>
              靠谱吗
              <svg viewBox="0 0 154 13" aria-hidden="true">
                <path d="M2 10Q72 -4 152 6Q129 7 121 11Q62 6 2 12Z" fill="currentColor" />
              </svg>
              ？
            </span>
          </h1>
          <p class="intro">AI 拆解可疑话术，标出风险，给你应对建议。</p>
          <Detector compact />
        </div>
      </div>
    </section>
    <div class="wrap home-content">
      <LabStrip />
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
.hero {
  position: relative;
  isolation: isolate;
  background: linear-gradient(120deg, #f6fbff, #dff2ff 50%, #8bcaff);
}
picture,
picture img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
picture img {
  object-fit: cover;
  object-position: 50% 48%;
}
.hero:after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 14%;
  background: linear-gradient(transparent, #ffffffa6 80%, #fff);
  z-index: -1;
}
.stage {
  display: flex;
  align-items: center;
  min-height: clamp(476px, 36vw, 570px);
  padding-block: 46px 52px;
}
.hero-copy {
  width: 50.7%;
  max-width: 630px;
}
.tagline {
  font-size: 15px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #2561df;
  font-weight: 650;
  letter-spacing: 0.04em;
}
.tagline svg {
  fill: #4f91ff;
  stroke: #306cf1;
}
h1 {
  font-size: clamp(39px, 3.8vw, 60px);
  font-weight: 800;
  line-height: 1.25;
  margin: 13px 0 14px;
  letter-spacing: -0.035em;
  color: #102449;
}
h1 span {
  color: var(--blue);
  position: relative;
  white-space: nowrap;
}
h1 span svg {
  width: 77%;
  position: absolute;
  bottom: -0.1em;
  left: -1%;
  color: #77c5ff;
  transform: rotate(-1deg);
}
.intro {
  color: #4e6382;
  font-size: clamp(15px, 1.16vw, 18px);
  margin-bottom: 28px;
  letter-spacing: 0.01em;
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
@media (min-width: 1700px) {
  picture img {
    object-fit: fill;
    width: 1660px;
    left: 50%;
    transform: translateX(-50%);
    mask-image: linear-gradient(90deg, transparent, #000 10% 90%, transparent);
  }
}
@media (max-width: 1170px) {
  .cards {
    gap: 15px;
  }
  .stage {
    min-height: 453px;
    padding-block: 39px 44px;
  }
  .intro {
    font-size: 14px;
  }
  .hero-copy {
    width: 51%;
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
  picture img {
    object-position: 55% center;
  }
  .hero-copy {
    width: 54%;
  }
  .stage {
    min-height: 423px;
  }
  .intro {
    max-width: 25em;
    line-height: 1.75;
    margin-bottom: 21px;
  }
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
  .hero-copy {
    width: 53%;
  }
  picture img {
    object-position: 50% 50%;
    height: 89%;
    mask-image: linear-gradient(#000 84%, transparent);
  }
  .stage {
    padding-block: 32px 40px;
  }
  .daily img {
    top: 7%;
    right: 8%;
    width: 145px;
  }
}
@media (min-width: 761px) and (max-width: 1150px) {
  .hero {
    background: linear-gradient(125deg, #fafcff, #e1f3ff);
  }
  picture img {
    height: min(100%, 40vw);
    object-position: 62% center;
    mask-image: linear-gradient(#000 75%, transparent);
  }
  .hero-copy {
    width: 53%;
  }
  .stage {
    padding-block: 33px 42px;
  }
}
@media (min-width: 601px) and (max-width: 760px) {
  .hero .stage {
    padding-top: 39px;
  }
  .hero .intro {
    margin-bottom: 48px;
  }
  .hero picture {
    height: 252px;
  }
}
@media (max-width: 760px) {
  .stage {
    padding-block: 36px 26px;
    min-height: 0;
  }
  .hero-copy {
    width: 100%;
    max-width: none;
  }
  .hero {
    background: linear-gradient(115deg, #fff, #d8f0ff);
  }
  picture {
    height: 285px;
    overflow: hidden;
    mask-image: linear-gradient(#000 56%, transparent 100%);
  }
  picture img {
    height: 100%;
    width: 100%;
    object-position: 66% center;
    mask-image: none;
  }
  .intro {
    width: 51%;
    font-size: 14px;
    margin-bottom: 26px;
  }
  .tagline {
    font-size: 13px;
  }
  h1 {
    font-size: clamp(27px, 4.7vw, 36px);
    margin: 10px 0 12px;
  }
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
  .intro {
    display: none;
  }
  .stage {
    padding-block: 25px 30px;
  }
  .tagline {
    font-size: 12px;
    gap: 5px;
  }
  .tagline svg {
    width: 15px;
  }
  h1 {
    font-size: clamp(30px, 7.8vw, 37px);
    line-height: 1.28;
    margin: 9px 0 22px;
    font-weight: 800;
  }
  h1 span {
    display: block;
    width: max-content;
  }
  picture {
    height: 199px;
    mask-image: linear-gradient(#000 70%, transparent);
  }
  picture img {
    object-position: 68% center;
  }
  .hero:after {
    height: 30%;
  }
}
@media (max-width: 415px) {
  picture {
    height: 178px;
  }
  picture img {
    object-position: 68% center;
  }
  .stage {
    padding-top: 25px;
  }
}
@media (max-width: 355px) {
  picture {
    height: 158px;
  }
  h1 {
    font-size: 26px;
  }
  .cards {
    gap: 9px;
  }
  .daily img {
    width: 28%;
    top: 35%;
  }
}
</style>
