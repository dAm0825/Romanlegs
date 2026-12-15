<script setup lang="ts">
import { useRoute } from 'vue-router'
import { labs } from '../../lib/lab/links'
import { art } from '../../lib/topics'
const path = useRoute().path
const current = labs.find((l) => l.to === path) || labs[0]
</script>
<template>
  <header class="lab-title">
    <div class="lab-copy">
      <h1>{{ current.name }}</h1>
      <p class="lead">{{ current.hint }}</p>
    </div>
    <nav aria-label="实验室模块">
      <RouterLink
        v-for="item in labs"
        :key="item.to"
        :to="item.to"
        :aria-current="path === item.to ? 'page' : undefined"
      >
        <img :src="art(item.icon)" width="30" height="30" alt="" />
        {{ item.name }}
      </RouterLink>
    </nav>
  </header>
</template>
<style scoped>
.lab-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 26px;
}
.lab-copy {
  flex: 1;
}
.lead {
  font-size: 15px;
  line-height: 1.6;
}
nav {
  display: flex;
  border-radius: 16px;
  gap: 3px;
  align-items: center;
  background: #eaf0fa;
  padding: 5px;
  flex: none;
}
nav a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 12px;
  color: #425a7c;
  font-weight: 600;
  font-size: 14px;
  white-space: nowrap;
  transition: background 0.2s;
}
nav a[aria-current],
nav a:hover {
  background: white;
  color: var(--blue);
  box-shadow: 0 2px 8px #0b2f6a10;
}
@media (max-width: 960px) {
  .lab-title {
    flex-direction: column-reverse;
    align-items: start;
    gap: 20px;
  }
  .lead {
    margin-top: 4px;
  }
  nav {
    align-self: stretch;
  }
  nav a {
    flex: 1;
  }
}
@media (max-width: 640px) {
  .lab-title {
    margin-bottom: 18px;
    gap: 16px;
  }
  nav a {
    padding: 6px 2px;
    font-size: 13px;
    gap: 3px;
  }
  nav {
    padding: 4px;
    border-radius: 13px;
  }
  nav img {
    width: 24px;
    height: 24px;
  }
  .lead {
    font-size: 14px;
  }
}
@media (max-width: 365px) {
  nav a {
    font-size: 12px;
  }
  nav img {
    width: 18px;
    height: 18px;
  }
}
</style>
