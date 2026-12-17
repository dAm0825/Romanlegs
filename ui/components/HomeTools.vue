<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { labs } from '../lib/lab/links'
import { art } from '../lib/topics'
const tools = [{ name: '风险检测', icon: 'shield', to: '/scan', intro: '检查消息与截图' }, ...labs]
</script>
<template>
  <nav aria-label="风险检测与反诈实验室" class="lab-strip">
    <RouterLink v-for="item in tools" :to="item.to" :key="item.to">
      <img :src="art(item.icon)" alt="" width="70" height="70" />
      <span>
        <b>{{ item.name }}</b>
        <small>{{ item.intro }}</small>
      </span>
      <ChevronRight :size="18" />
    </RouterLink>
  </nav>
</template>
<style scoped>
.lab-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: #fff;
  border: 1px solid #dce8fa;
  border-radius: 20px;
  box-shadow: 0 8px 22px #23447509;
  margin-bottom: 32px;
  padding: 16px 0;
}
a {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 0 8%;
  position: relative;
}
a + a:before {
  content: '';
  height: 62%;
  width: 1px;
  position: absolute;
  left: 0;
  background: var(--line);
}
img {
  transition: transform 0.22s ease;
  flex: none;
}
b {
  font-size: 17px;
}
small {
  display: block;
  font-size: 13px;
  color: var(--muted);
  margin-top: 2px;
}
a svg {
  margin-left: auto;
  color: #7793b3;
}
a:hover img {
  transform: translateY(-3px) rotate(-6deg);
}
a:hover b,
a:hover svg {
  color: var(--blue);
}
@media (max-width: 1199px) {
  a {
    padding: 0 6%;
    gap: 9px;
  }
  img {
    width: 57px;
    height: 57px;
  }
  small {
    font-size: 12px;
  }
  a svg {
    display: none;
  }
  b {
    font-size: 16px;
  }
}
@media (max-width: 980px) {
  a {
    gap: 6px;
    padding: 0 4%;
    justify-content: center;
  }
  img {
    width: 50px;
    height: 50px;
  }
  b {
    font-size: 15px;
  }
}
@media (max-width: 799px) {
  .lab-strip {
    margin-bottom: 24px;
    padding: 12px 0;
  }
  a {
    flex-direction: column;
    gap: 3px;
    padding: 0;
  }
  a + a:before {
    top: 19%;
  }
  b {
    font-size: 14px;
  }
  small {
    display: none;
  }
}
@media (max-width: 450px) {
  .lab-strip {
    padding: 9px 0;
    border-radius: 16px;
  }
  b {
    font-size: 13px;
  }
  img {
    width: 43px;
    height: 43px;
  }
}
@media (max-width: 355px) {
  b {
    font-size: 12px;
  }
  img {
    width: 36px;
    height: 36px;
  }
}
</style>
