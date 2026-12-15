<script setup lang="ts">
import { ArrowRight, Check } from '@lucide/vue'
import { themes, practiceLink, levels, art, type Topic } from '../lib/topics'
import { computed } from 'vue'
import { progress } from '../lib/store'
const props = defineProps<{ topic: Topic; detailed?: boolean }>()
const item = computed(() => themes[props.topic])
const complete = computed(() => progress.value.practice.some((p) => p.scenario === props.topic))
</script>
<template>
  <RouterLink :to="practiceLink(topic)" class="scenario" :class="[item.tint, { detailed }]">
    <div class="copy">
      <span v-if="detailed" class="level">
        <span class="bars">
          <i v-for="n in 3" :key="n" :style="{ opacity: n <= item.level ? 1 : 0.24 }"></i>
        </span>
        {{ levels[item.level] }}
        <template v-if="complete">
          <Check :size="14" />
          已练
        </template>
      </span>
      <h3>{{ item.title }}</h3>
      <p>{{ item.hint }}</p>
      <span class="start">
        {{ complete ? '再练一次' : '开始演练' }}
        <ArrowRight :size="16" />
      </span>
    </div>
    <img :src="art(item.art)" alt="" width="132" height="132" />
  </RouterLink>
</template>
<style scoped>
.scenario {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 19px;
  min-height: 163px;
  transition:
    box-shadow 0.2s,
    transform 0.2s;
  background: linear-gradient(115deg, var(--tint) 26%, var(--wash));
  display: flex;
  align-items: center;
}
.scenario:after {
  content: '';
  position: absolute;
  right: -35%;
  bottom: -83%;
  width: 100%;
  aspect-ratio: 1;
  border: 1px solid #fff9;
  border-radius: 50%;
  box-shadow: 0 0 0 22px #ffffff26;
  z-index: -2;
}
.copy {
  padding: 24px 0 22px clamp(16px, 1.65vw, 25px);
}
h3 {
  font-size: 21px;
}
p {
  font-size: 14px;
  color: #4c5b76;
  margin: 6px 0 25px;
}
img {
  width: 42%;
  height: auto;
  position: absolute;
  right: 2.2%;
  bottom: 12%;
  filter: drop-shadow(0 11px 8px #1e34611c);
  z-index: -1;
  transition: transform 0.38s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.scenario:hover {
  box-shadow: 0 10px 24px #1c376912;
  transform: translateY(-3px);
}
.scenario:hover img {
  transform: scale(1.06) rotate(4deg) translateY(-3px);
}
.start,
.level {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 650;
  font-size: 14px;
  color: var(--accent);
}
.start svg {
  transition: transform 0.2s;
}
.scenario:hover .start svg {
  transform: translateX(4px);
}
.detailed {
  min-height: 198px;
}
.detailed img {
  width: 39%;
  right: 4%;
  bottom: 14%;
}
.level {
  margin-bottom: 12px;
  font-size: 12px;
}
.bars {
  display: flex;
  align-items: end;
  gap: 2px;
}
.bars i {
  width: 3px;
  height: 6px;
  background: currentColor;
  border-radius: 1px;
}
.bars i:nth-child(2) {
  height: 9px;
}
.bars i:nth-child(3) {
  height: 12px;
}
@media (min-width: 901px) and (max-width: 1199px) {
  .scenario:not(.detailed) img {
    bottom: 8%;
    width: 38%;
  }
  .scenario:not(.detailed) p {
    font-size: 13px;
    max-width: 11em;
  }
  .scenario:not(.detailed) h3 {
    font-size: 19px;
  }
  .scenario:not(.detailed) .start {
    font-size: 13px;
  }
}
@media (max-width: 900px) {
  .scenario {
    min-height: 158px;
  }
  .copy {
    padding-left: 22px;
  }
  .scenario img {
    width: min(40%, 130px);
    bottom: 10%;
    right: 4%;
  }
}
@media (max-width: 620px) {
  .scenario {
    border-radius: 16px;
    align-items: start;
    min-height: 162px;
  }
  .copy {
    padding: 16px 10px 15px 15px;
  }
  h3 {
    font-size: 17px;
  }
  p {
    font-size: 12px;
    margin: 3px 0 0;
  }
  .scenario img {
    width: 49%;
    max-width: 91px;
    bottom: 8%;
    right: 4%;
  }
  .start {
    font-size: 12px;
    gap: 2px;
    position: absolute;
    bottom: 15px;
    left: 15px;
  }
  .start svg {
    width: 13px;
  }
  .detailed {
    min-height: 185px;
  }
  .level {
    margin-bottom: 7px;
  }
}
@media (max-width: 375px) {
  .copy {
    padding: 13px 4px 12px 11px;
  }
  .start {
    left: 11px;
  }
  .scenario img {
    width: 41%;
    bottom: 11%;
    right: 1%;
  }
  h3 {
    font-size: 16px;
  }
  .scenario {
    min-height: 150px;
  }
  .detailed {
    min-height: 172px;
  }
}
</style>
