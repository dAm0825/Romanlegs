<script setup lang="ts">
import { ChevronRight, FlaskConical } from '@lucide/vue'
import { labs } from '../../lib/lab/links'
import { art } from '../../lib/topics'
</script>
<template>
  <section aria-label="反诈实验室" class="lab-strip">
    <h2>
      <FlaskConical :size="19" />
      反诈实验室
    </h2>
    <div>
      <RouterLink v-for="item in labs" :to="item.to" :key="item.to">
        <img :src="art(item.icon)" alt="" width="70" height="70" />
        <span>
          <b>{{ item.name }}</b>
          <small>{{ item.intro }}</small>
        </span>
        <ChevronRight :size="18" />
      </RouterLink>
    </div>
  </section>
</template>
<style scoped>
.lab-strip {
  border: 1px solid #dce8fa;
  border-radius: 20px;
  padding: 14px 12px 14px 26px;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 34px;
  background: linear-gradient(105deg, #eff6ff, white 42%, #fbfdff);
  box-shadow: 0 8px 22px #23447508;
}
.lab-strip h2 {
  font-size: 18px;
  letter-spacing: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #2056c9;
  white-space: nowrap;
}
.lab-strip > div {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
a {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 0 7%;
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
@media (max-width: 1150px) {
  .lab-strip {
    padding: 14px 12px 14px 20px;
    gap: 6px;
  }
  a {
    padding: 0 6%;
    gap: 9px;
  }
  a img {
    width: 58px;
    height: 58px;
  }
  a svg {
    display: none;
  }
  small {
    font-size: 12px;
  }
}
@media (max-width: 960px) {
  .lab-strip {
    display: block;
    background: linear-gradient(112deg, #f2f7ff, #fcfeff);
    padding: 14px;
  }
  .lab-strip h2 {
    display: none;
  }
  a {
    justify-content: center;
    padding: 0 5px;
  }
  a img {
    width: 55px;
    height: 55px;
  }
  b {
    font-size: 15px;
  }
}
@media (max-width: 745px) {
  .lab-strip {
    margin-bottom: 26px;
    padding: 12px 3px;
  }
  a {
    flex-direction: column;
    gap: 2px;
    text-align: center;
  }
  a + a:before {
    top: 19%;
  }
  a img {
    width: 52px;
    height: 52px;
  }
  b {
    font-size: 14px;
  }
  small {
    display: none;
  }
}
@media (max-width: 380px) {
  .lab-strip {
    padding: 10px 0;
  }
  a {
    padding: 0;
  }
  a img {
    width: 46px;
    height: 46px;
  }
  b {
    font-size: 13px;
  }
}
</style>
