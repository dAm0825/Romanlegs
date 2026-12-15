<script setup lang="ts">
import { BookOpen, ArrowUpRight, Newspaper, ChevronDown } from '@lucide/vue'
import type { Knowledge, News } from '../lib/types'
defineProps<{ docs: Knowledge[]; articles: News[] }>()
</script>
<template>
  <div class="sources">
    <details v-for="doc in docs" :key="doc.id">
      <summary>
        <BookOpen :size="16" />
        {{ doc.title }}
        <ChevronDown :size="15" />
      </summary>
      <p>{{ doc.text }}</p>
      <div class="meta">
        <span>知识库</span>
        <span v-for="word in doc.keywords.slice(0, 4)" :key="word" class="pill">{{ word }}</span>
      </div>
    </details>
    <a
      v-for="item in articles"
      :key="item.id"
      :href="item.url"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Newspaper :size="16" />
      <span>
        {{ item.title }}
        <small>{{ item.source }} · {{ item.published }}</small>
      </span>
      <ArrowUpRight :size="17" />
    </a>
    <p v-if="!docs.length && !articles.length" class="fine">
      暂无直接匹配的资料，建议通过独立的官方渠道核实。
    </p>
  </div>
</template>
<style scoped>
summary,
.sources > a {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--text);
  font-weight: 550;
  padding-block: 14px;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
summary svg:first-child,
.sources > a svg:first-child {
  color: var(--blue);
}
summary svg:last-child,
.sources > a svg:last-child {
  margin-left: auto;
  color: var(--muted);
}
details[open] summary svg:last-child {
  transform: rotate(180deg);
}
details,
.sources > a {
  border-top: 1px solid var(--line);
}
details[open] {
  padding-bottom: 15px;
}
details p {
  margin-bottom: 12px;
  color: var(--text);
  line-height: 1.9;
  font-size: 14px;
}
summary:hover,
.sources a:hover {
  color: var(--blue);
}
small {
  display: block;
  color: var(--muted);
  font-weight: 400;
  margin-top: 4px;
}
</style>
