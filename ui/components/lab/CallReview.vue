<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  History,
  ArrowRight,
  Check,
  MessagesSquare,
  Layers,
  Route,
  BookOpen,
  PhoneCall,
} from '@lucide/vue'
import { ending, contrasting, storyFor, type CallRecord } from '../../lib/lab/calls'
import { art, courseLink, practiceLink } from '../../lib/topics'
import { passCall } from '../../lib/lab/bridge'
const props = defineProps<{ record: CallRecord }>()
defineEmits<{ retry: []; next: [] }>()
const router = useRouter()
const story = computed(() => storyFor(props.record.story))
const branches = computed(() => {
  const s = story.value
  const { contact, action } = props.record
  return [{ contact, action, outcome: ending(s, contact, action) }, contrasting(s, contact, action)].map(
    (r) => ({ ...r, source: s.contacts[r.contact] }),
  )
})
function look() {
  passCall(story.value.transcript)
  router.push('/lab')
}
</script>
<template>
  <section class="review">
    <div class="panel review-head">
      <img :src="art(story.avatar)" alt="" width="80" />
      <div>
        <span class="fine">模拟复盘 · {{ story.name }}</span>
        <h2>{{ branches[0].outcome.title }}</h2>
        <p>{{ story.safer }}</p>
      </div>
      <div class="actions">
        <button class="btn sm soft" @click="$emit('retry')">
          <History :size="16" />
          从核实重来
        </button>
        <button class="btn sm" @click="$emit('next')">
          下一通来电
          <ArrowRight :size="16" />
        </button>
      </div>
    </div>
    <div class="routes">
      <section class="panel pad" v-for="(path, i) in branches" :key="i">
        <h3 class="block-title">
          <Route v-if="i" />
          <PhoneCall v-else />
          {{ i ? '另一种结局' : '你的选择' }}
        </h3>
        <ol>
          <li>
            <small>核实渠道</small>
            <b>{{ path.source.name }}</b>
            <span :class="['pill', path.source.independent ? 'mint' : 'orange']">
              {{ path.source.independent ? '独立来源' : '来源有限' }}
            </span>
            <p>{{ path.source.origin }} · {{ path.source.response }}</p>
          </li>
          <li>
            <small>采取行动</small>
            <b>{{ story.choices[path.action] }}</b>
          </li>
          <li :class="path.outcome.status">
            <small>模拟结果</small>
            <b>{{ path.outcome.title }}</b>
            <p>{{ path.outcome.message }}</p>
          </li>
        </ol>
      </section>
    </div>
    <section class="panel pad detail">
      <h3 class="block-title">
        <MessagesSquare />
        值得留意的那句话
      </h3>
      <blockquote>
        “{{ story.transcript[story.clue] }}”
        <span class="pill mint" v-if="record.marked.includes(story.clue)">
          <Check :size="13" />
          你已标记
        </span>
      </blockquote>
      <p>{{ story.note }}</p>
      <div class="actions">
        <button class="link" @click="look">
          <Layers />
          用线索拼图拆解台词
        </button>
        <RouterLink v-if="story.topic" class="link" :to="practiceLink(story.topic)">
          <MessagesSquare />
          练习如何拒绝
        </RouterLink>
        <RouterLink class="link" :to="courseLink(story.course)">
          <BookOpen />
          相关短课
        </RouterLink>
      </div>
    </section>
  </section>
</template>
<style scoped>
.review-head,
.routes {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-bottom: 22px;
}
.review-head {
  background: linear-gradient(110deg, #e5f2ff, #eff3ff 70%, white);
  padding: 22px 30px;
}
.review-head h2 {
  font-size: 25px;
  margin: 4px 0 7px;
}
.review-head .actions {
  margin-left: auto;
}
.review p {
  color: var(--text);
  font-size: 15px;
  line-height: 1.75;
}
.routes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
}
.routes > section + section {
  background: linear-gradient(130deg, #fff, #f8f9ff);
}
.routes h3 {
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}
ol {
  padding-left: 8px;
  list-style: none;
}
li {
  position: relative;
  display: block;
  padding-left: 25px;
}
li + li {
  margin-top: 20px;
}
li:before {
  content: '';
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #467cf0;
  position: absolute;
  left: -5px;
  top: 6px;
}
li:not(:last-child):after {
  content: '';
  position: absolute;
  border-left: 1px dashed #b7cbee;
  left: 0;
  top: 17px;
  bottom: -23px;
}
li small {
  display: block;
  color: var(--muted);
  margin-bottom: 4px;
}
li b {
  font-size: 16px;
}
li p {
  margin-top: 4px;
}
.pill {
  margin-left: 10px;
  vertical-align: middle;
}
li.safe b {
  color: var(--good);
}
li.safe:before {
  background: var(--good);
}
li.risk b {
  color: var(--bad);
}
li.risk:before {
  background: var(--bad);
}
li.wait b {
  color: #9d4c00;
}
li.wait:before {
  background: #d7822e;
}
blockquote {
  font-size: 17px;
  font-weight: 650;
  margin-bottom: 8px;
}
.detail .actions {
  gap: 12px 26px;
  margin-top: 20px;
}
@media (max-width: 950px) {
  .review-head {
    flex-wrap: wrap;
  }
  .review-head .actions {
    margin-left: 0;
  }
  .routes,
  .review-head {
    gap: 16px;
  }
  .review-head {
    padding: 21px;
  }
}
@media (max-width: 740px) {
  .routes {
    grid-template-columns: minmax(0, 1fr);
  }
  .review-head,
  .routes {
    margin-bottom: 16px;
  }
  .review-head {
    padding: 18px;
  }
  .review-head img {
    width: 50px;
  }
  .review-head h2 {
    font-size: 21px;
  }
  .review-head .actions {
    gap: 8px;
  }
  .review-head .btn {
    padding-inline: 12px;
  }
  .review p {
    font-size: 14px;
  }
  .pill {
    margin-left: 4px;
  }
  blockquote {
    font-size: 15px;
  }
}
</style>
