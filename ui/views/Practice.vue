<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Dices, CheckCircle2, SearchX, Swords, Trophy, ChevronRight } from '@lucide/vue'
import { isTopic, topicIDs, levels, themes, practiceLink, type Topic } from '../lib/topics'
import { progress } from '../lib/store'
import TopicCard from '../components/TopicCard.vue'
import Rehearsal from '../components/Rehearsal.vue'
const route = useRoute()
const topic = computed(() => (isTopic(route.query.scenario) ? route.query.scenario : null))
const filter = ref('全部')
const completed = computed(() => new Set(progress.value.practice.map((p) => p.scenario)))
const items = computed(() =>
  topicIDs.filter(
    (id) =>
      filter.value === '全部' ||
      (filter.value === '未练习' ? !completed.value.has(id) : levels[themes[id].level] === filter.value),
  ),
)
function randomItem(pool: Topic[]) {
  return pool[Math.floor(Math.random() * pool.length)]
}
</script>
<template>
  <div class="wrap view">
    <Rehearsal v-if="topic" :topic="topic" />
    <template v-else>
      <div class="page-title">
        <div>
          <h1>情景演练</h1>
          <p class="lead">试着回复三次，看看对方怎样施压。每一轮都能重来。</p>
        </div>
        <button
          class="btn"
          :disabled="!items.length"
          @click="$router.push(practiceLink(randomItem(items)))"
        >
          <Dices :size="19" />
          随机挑战
        </button>
      </div>
      <RouterLink class="callout panel" to="/lab/call">
        <img src="/art/ring.webp" width="58" alt="" />
        <div>
          <b>试试来电剧场</b>
          <p>接听模拟来电，亲自选择核实渠道。</p>
        </div>
        <ChevronRight :size="18" />
      </RouterLink>
      <div class="choices mb">
        <button
          v-for="k in ['全部', '入门', '进阶', '高阶', '未练习']"
          :key="k"
          class="chip"
          :aria-pressed="filter === k"
          @click="filter = k"
        >
          {{ k }}
        </button>
        <span class="meta total">
          <CheckCircle2 :size="16" />
          已完成 {{ completed.size }} / {{ topicIDs.length }} 个场景
        </span>
      </div>
      <div class="hall">
        <TopicCard v-for="id in items" :key="id" :topic="id" detailed />
      </div>
      <div v-if="!items.length" class="panel empty">
        <SearchX />
        已练完全部场景。
        <button class="link" @click="filter = '全部'">查看全部</button>
      </div>
      <section class="panel activity">
        <div class="flex">
          <Swords />
          演练结束后可以复盘每一次选择，修改回答再试一次。
        </div>
        <RouterLink to="/challenge" class="link">
          <Trophy />
          参加每日挑战
          <ChevronRight />
        </RouterLink>
      </section>
    </template>
  </div>
</template>
<style scoped>
.callout {
  display: flex;
  align-items: center;
  gap: 12px;
  background: linear-gradient(100deg, #f1ebff, #e7f1ff);
  border-color: #e5e2ff;
  margin-bottom: 18px;
  padding: 10px 20px;
}
.callout p {
  font-size: 14px;
  color: var(--text);
}
.callout svg {
  margin-left: auto;
  color: var(--blue);
}
.callout:hover b {
  color: var(--blue);
}
@media (max-width: 520px) {
  .callout {
    padding: 10px 12px;
    gap: 9px;
  }
  .callout img {
    width: 46px;
  }
  .callout p {
    font-size: 12px;
  }
}

.hall {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
}
.total {
  margin-left: auto;
}
.activity {
  padding: 22px 26px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  margin-top: 24px;
  color: var(--text);
  font-size: 14px;
}
.activity svg {
  color: var(--blue);
}
@media (max-width: 960px) {
  .hall {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 700px) {
  .activity {
    align-items: start;
    flex-direction: column;
    padding: 18px;
  }
  .total {
    width: 100%;
    margin-top: 4px;
  }
  .hall {
    gap: 12px;
  }
  .choices {
    gap: 5px;
  }
  .chip {
    padding-inline: 11px;
  }
  .page-title .btn {
    min-height: 39px;
  }
}
@media (max-width: 380px) {
  .chip {
    padding-inline: 8px;
  }
}
</style>
