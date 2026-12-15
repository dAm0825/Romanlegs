<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Search,
  Bookmark,
  ChevronRight,
  ArrowUpRight,
  BookOpen,
  Lightbulb,
  ArrowRight,
  SearchX,
  LoaderCircle,
  CheckCircle2,
  TriangleAlert,
} from '@lucide/vue'
import { useNews } from '../lib/api'
import { progress, toggleFavorite } from '../lib/store'
import { courseLink, courseFor, art, practiceLink, scenarioFor, caseLink } from '../lib/topics'
import { caseTheme, pauses } from '../lib/cases'
import Dialog from '../components/Dialog.vue'
const route = useRoute(),
  router = useRouter()
const { data: news, busy, error, load } = useNews()
const term = ref(''),
  category = ref('全部'),
  saved = ref(false)
const options = computed(() => ['全部', ...new Set(news.value.map((n) => n.category))])
const chosen = computed(() => news.value.find((n) => n.id === route.query.id))
const nextTopic = computed(() => chosen.value && scenarioFor(chosen.value.category, chosen.value.title))
const choice = ref<number | null>(null)
const quiz = computed(() => (chosen.value ? pauses[chosen.value.id] : null))
watch(chosen, () => (choice.value = null))
const favorite = (id: string) => progress.value.favorites.includes(id)
const entries = computed(() =>
  news.value
    .filter(
      (n) =>
        (!saved.value || favorite(n.id)) &&
        (category.value === '全部' || n.category === category.value) &&
        [n.title, n.source, n.summary, n.category, ...n.tags].join('').includes(term.value.trim()),
    )
    .sort((a, b) => b.published.localeCompare(a.published)),
)
function close() {
  router.replace('/cases')
}
function reset() {
  category.value = '全部'
  saved.value = false
  term.value = ''
}
</script>
<template>
  <div class="wrap view">
    <div class="page-title">
      <div>
        <h1>真实案例</h1>
        <p class="lead">从公开报道还原风险转折点。读到那一步，你会怎么选？</p>
      </div>
      <label class="search">
        <Search :size="19" />
        <input
          type="search"
          class="control"
          v-model="term"
          aria-label="搜索案例"
          placeholder="搜索话术、来源或关键词"
        />
      </label>
    </div>
    <div class="choices filters">
      <button
        v-for="v in options"
        :key="v"
        class="chip"
        :aria-pressed="category === v"
        @click="category = v"
      >
        {{ v }}
      </button>
    </div>
    <div class="flex-between count">
      <span class="fine">共 {{ entries.length }} 篇 · 按发布时间排序</span>
      <button class="link" :aria-pressed="saved" @click="saved = !saved">
        <Bookmark :fill="saved ? 'currentColor' : 'none'" />
        {{ saved ? '显示全部' : '我的收藏 (' + progress.favorites.length + ')' }}
      </button>
    </div>
    <div v-if="busy" class="empty">
      <LoaderCircle class="spin" />
      正在加载案例
    </div>
    <div v-else-if="error" class="panel empty">
      {{ error }}
      <button class="btn" @click="load">重试</button>
    </div>
    <div v-else-if="!entries.length" class="panel empty">
      <SearchX />
      <strong>{{ saved ? '这里还没有符合条件的收藏' : '没找到符合条件的案例' }}</strong>
      <button class="link" @click="reset">查看全部</button>
    </div>
    <div class="catalog">
      <article v-for="n in entries" :key="n.id" class="panel file" :class="caseTheme(n).tint">
        <div class="file-top flex-between">
          <div class="flex">
            <img :src="art(caseTheme(n).art)" alt="" width="55" />
            <span class="pill">{{ n.category }}</span>
          </div>
          <button
            class="icon-button"
            :aria-label="(favorite(n.id) ? '取消收藏' : '收藏') + n.title"
            :aria-pressed="favorite(n.id)"
            @click="toggleFavorite(n.id)"
          >
            <Bookmark :fill="favorite(n.id) ? 'currentColor' : 'none'" />
          </button>
        </div>
        <h2>
          <RouterLink :to="caseLink(n.id)" replace>{{ n.title }}</RouterLink>
        </h2>
        <p class="meta">{{ n.source }} · {{ n.published }}</p>
        <p class="pivot">{{ pauses[n.id]?.pivot || n.tags.join(' · ') }}</p>
        <div class="flex-between bottom">
          <span>
            损失
            <b>{{ n.loss.replace('实际损失', '') }}</b>
          </span>
          <span class="link">
            案例推演
            <ChevronRight />
          </span>
        </div>
      </article>
    </div>
    <Dialog v-if="chosen" :title="chosen.category + ' · 案例推演'" @close="close">
      <h3>{{ chosen.title }}</h3>
      <p class="meta mt">
        {{ chosen.source }} · {{ chosen.published }}
        <a class="link" :href="chosen.url" target="_blank" rel="noopener noreferrer">
          查看原文
          <ArrowUpRight />
        </a>
      </p>
      <p class="summary">{{ chosen.summary }}</p>
      <div class="prompt" v-if="quiz">
        <span class="flex fine">
          <Lightbulb :size="16" />
          根据案例改编的练习
        </span>
        <strong>{{ quiz.question }}</strong>
        <button
          v-for="(answer, i) in quiz.options"
          :key="i"
          :class="{
            right: choice !== null && i === quiz.correct,
            wrong: choice === i && i !== quiz.correct,
          }"
          @click="choice = i"
        >
          <CheckCircle2 v-if="choice !== null && i === quiz.correct" :size="18" />
          <TriangleAlert v-else-if="choice === i" :size="18" />
          <b v-else>{{ i ? 'B' : 'A' }}</b>
          {{ answer }}
        </button>
        <div v-if="choice !== null" class="insight" aria-live="polite">
          <b>{{ choice === quiz.correct ? '判断正确。' : '这样仍有风险。' }}</b>
          {{ chosen.lesson }}
        </div>
      </div>
      <div class="actions mt">
        <RouterLink v-if="nextTopic" class="btn sm" :to="practiceLink(nextTopic)">
          去演练
          <ArrowRight :size="16" />
        </RouterLink>
        <RouterLink class="btn soft sm" :to="courseLink(courseFor(chosen.category, chosen.title))">
          <BookOpen :size="16" />
          相关短课
        </RouterLink>
        <button
          class="icon-button"
          :aria-pressed="favorite(chosen.id)"
          @click="toggleFavorite(chosen.id)"
          aria-label="收藏此案例"
        >
          <Bookmark :fill="favorite(chosen.id) ? 'currentColor' : 'none'" />
        </button>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.search {
  position: relative;
  width: min(100%, 330px);
}
.search .control {
  padding-left: 43px;
}
.search svg {
  position: absolute;
  left: 15px;
  top: 14px;
  color: var(--muted);
}
.filters {
  margin-top: 10px;
}
.count {
  margin: 24px 0 16px;
}
.catalog {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.file {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 22px 25px 19px;
  transition:
    box-shadow 0.24s,
    transform 0.24s;
  background: linear-gradient(153deg, color-mix(in srgb, var(--tint) 62%, white), white 45%);
}
.file:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 25px #14306510;
}
.file-top {
  margin-bottom: 13px;
}
.file-top .icon-button {
  position: relative;
  z-index: 1;
}
.file h2 {
  font-size: 19px;
  line-height: 1.55;
  margin-bottom: 10px;
}
.file h2 a:after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 20px;
}
.file:hover h2 a {
  color: var(--blue);
}
.file .meta {
  font-size: 12px;
  margin-bottom: 15px;
}
.pivot {
  font-size: 14px;
  color: var(--text);
  margin-top: auto;
  padding-bottom: 18px;
}
.bottom {
  border-top: 1px solid var(--line);
  padding-top: 15px;
  font-size: 13px;
  color: var(--muted);
}
.bottom b {
  font-size: 15px;
  color: var(--ink);
  margin-left: 5px;
}
.summary {
  line-height: 1.9;
  margin: 18px 0;
  color: var(--text);
}
.prompt {
  display: grid;
  gap: 12px;
  background: #f4f8ff;
  padding: 18px;
  border-radius: 16px;
}
.prompt .fine {
  color: var(--blue);
  gap: 4px;
}
.prompt button {
  background: white;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  text-align: left;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--line);
  font-size: 14px;
}
.prompt button b {
  width: 18px;
  text-align: center;
  color: var(--blue);
}
.prompt button:hover {
  border-color: #a2c2ff;
}
.prompt button.right {
  color: #06745e;
  border-color: #6ed5be;
  background: #ebfaf6;
}
.prompt button.wrong {
  color: #b4352b;
  border-color: #ffbfb6;
  background: #fff4f0;
}
.insight {
  font-size: 14px;
  line-height: 1.8;
  color: var(--text);
}
@media (max-width: 1000px) {
  .catalog {
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .search {
    width: 100%;
  }
  .file {
    padding: 20px;
  }
}
@media (max-width: 650px) {
  .catalog {
    grid-template-columns: 1fr;
  }
  .file h2 {
    font-size: 17px;
  }
  .file-top {
    margin-bottom: 6px;
  }
  .count {
    margin: 18px 0 13px;
  }
  .filters {
    gap: 7px;
  }
  .filters .chip {
    font-size: 12px;
    padding-inline: 11px;
  }
  .prompt {
    padding: 12px;
  }
  .file-top img {
    width: 45px;
  }
}
</style>
