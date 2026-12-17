<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  Sparkles,
  UserRound,
  ChevronDown,
  ShieldAlert,
  LogOut,
  Settings2,
  Menu,
  X,
  House,
  ScanLine,
  MessagesSquare,
  BookOpen,
  Trophy,
  ChartNoAxesColumn,
  History,
  Phone,
  FlaskConical,
} from '@lucide/vue'
import type { EmergencyMode } from './lib/safety'
import { health } from './lib/api'
import { account, displayName, logout, notification } from './lib/store'
import Emergency from './components/Emergency.vue'
const router = useRouter(),
  route = useRoute()
const menu = ref(false),
  profile = ref(false),
  urgent = ref(false)
const navigation = [
  { path: '/', label: '首页', icon: House },
  { path: '/scan', label: '风险检测', icon: ScanLine },
  { path: '/lab', label: '反诈实验室', icon: FlaskConical },
  { path: '/practice', label: '情景演练', icon: MessagesSquare },
  { path: '/cases', label: '真实案例', icon: History },
  { path: '/academy', label: '反诈课堂', icon: BookOpen },
  { path: '/challenge', label: '每日挑战', icon: Trophy },
  { path: '/dashboard', label: '成长记录', icon: ChartNoAxesColumn },
]
function active(path: string) {
  return (
    path === route.path ||
    (path === '/lab' && route.path.startsWith('/lab/')) ||
    (path === '/scan' && route.path.startsWith('/report/'))
  )
}
function close() {
  menu.value = false
  profile.value = false
}
const initial = ref<EmergencyMode>('money')
function emergency(e: Event) {
  initial.value = e instanceof CustomEvent && e.detail === 'access' ? 'access' : 'money'
  close()
  urgent.value = true
}
function escape(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
}
function toggleProfile() {
  menu.value = false
  if (!account.value) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  profile.value = !profile.value
}
watch(() => route.fullPath, close)
onMounted(() => {
  health()
  document.addEventListener('keydown', escape)
  window.addEventListener('emergency', emergency)
})
onUnmounted(() => {
  document.removeEventListener('keydown', escape)
  window.removeEventListener('emergency', emergency)
})
function signOut() {
  close()
  logout()
  router.push('/')
}
function toggleMenu() {
  menu.value = !menu.value
  profile.value = false
}
</script>
<template>
  <a class="skip" href="#main">跳到主要内容</a>
  <div v-if="profile || menu" class="dismiss" @click="close"></div>
  <header class="top">
    <div class="wrap top-row">
      <RouterLink to="/" class="brand" @click="close" aria-label="明辨首页">
        <img src="/favicon.svg" width="38" height="40" alt="" />
        明辨
      </RouterLink>
      <nav :class="{ opened: menu }" aria-label="主导航" id="nav">
        <RouterLink
          v-for="n in navigation"
          :key="n.path"
          :to="n.path"
          :class="{ active: active(n.path) }"
          @click="close"
        >
          <component :is="n.icon" />
          {{ n.label }}
        </RouterLink>
        <RouterLink to="/profile" class="compact-link" @click="close">
          <Settings2 />
          安全档案
        </RouterLink>
      </nav>
      <div class="top-tools">
        <button class="hotline" aria-label="紧急帮助" @click="emergency">
          <ShieldAlert :size="17" />
          <span>紧急帮助</span>
        </button>
        <RouterLink to="/assistant" class="ask-link" @click="close">
          <Sparkles :size="17" />
          AI 助手
        </RouterLink>
        <div class="profile-anchor">
          <button
            class="account-button"
            :aria-expanded="profile"
            @click="toggleProfile"
            :aria-label="account ? '账户菜单' : '登录'"
          >
            <span class="avatar">
              <UserRound v-if="!account" :size="18" />
              <template v-else>{{ Array.from(displayName)[0] }}</template>
            </span>
            <span class="account-name">{{ account ? displayName : '登录' }}</span>
            <ChevronDown v-if="account" :size="14" />
          </button>
          <div v-if="profile" class="account-menu panel">
            <b>{{ displayName }}</b>
            <p class="fine">{{ account?.guest ? '体验账号' : '本机账号' }}</p>
            <RouterLink to="/profile" @click="close">
              <Settings2 />
              安全档案
            </RouterLink>
            <button @click="signOut">
              <LogOut />
              退出登录
            </button>
          </div>
        </div>
        <button
          class="nav-trigger icon-button"
          aria-label="导航菜单"
          aria-controls="nav"
          :aria-expanded="menu"
          @click="toggleMenu"
        >
          <X v-if="menu" />
          <Menu v-else />
        </button>
      </div>
    </div>
  </header>
  <div id="network-error" class="alert centered" hidden>
    页面资源加载失败，
    <a href="" class="link">请刷新重试</a>
  </div>
  <main tabindex="-1" id="main">
    <RouterView v-slot="{ Component }">
      <component
        :is="Component"
        :key="route.path === '/cases' ? route.path : route.fullPath"
        class="page-in"
      />
    </RouterView>
  </main>
  <footer>
    <div class="wrap footer-line">
      <div class="footer-logo">
        <img src="/favicon.svg" width="24" alt="" />
        明辨
        <span>校园反诈助手</span>
      </div>
      <p>风险提示仅供参考。如已转账，请立即联系银行并拨打 110。</p>
      <button @click="emergency">
        <Phone :size="14" />
        应急指引
      </button>
    </div>
  </footer>
  <Transition name="toast">
    <div v-if="notification" class="toast" role="status">{{ notification }}</div>
  </Transition>
  <Emergency v-if="urgent" :initial="initial" @close="urgent = false" />
</template>
<style scoped>
.top {
  background: rgba(255, 255, 255, 0.96);
  position: sticky;
  top: 0;
  backdrop-filter: blur(18px);
  z-index: 20;
  box-shadow: 0 1px 0 #19356b0b;
}
.top-row,
.brand,
.top-tools,
.account-button,
.hotline,
.ask-link,
nav,
nav a,
.footer-line,
.footer-logo {
  display: flex;
  align-items: center;
}
.top-row {
  height: 76px;
  gap: clamp(24px, 2.75vw, 44px);
}
.brand {
  gap: 9px;
  font-size: 26px;
  letter-spacing: 0.02em;
  font-weight: 850;
  flex: none;
  color: #101f41;
}
nav {
  height: 100%;
  gap: clamp(16px, 1.8vw, 26px);
  white-space: nowrap;
}
nav a {
  color: #43516a;
  position: relative;
  height: 100%;
  font-weight: 550;
  font-size: 15px;
  transition: color 0.2s;
}
nav a:hover,
nav a.active {
  color: var(--blue);
}
nav a.active {
  font-weight: 700;
}
nav a.active:after {
  content: '';
  height: 3px;
  background: var(--blue);
  border-radius: 4px 4px 0 0;
  position: absolute;
  width: 24px;
  left: 50%;
  transform: translateX(-50%);
  bottom: 0;
}
nav a svg,
.compact-link,
.nav-trigger {
  display: none;
}
.top-tools {
  margin-left: auto;
  gap: 22px;
  flex: none;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 550;
}
.hotline,
.ask-link,
.account-button {
  gap: 6px;
  min-height: 40px;
}
.hotline {
  color: #546079;
}
.hotline svg {
  color: #f17553;
}
.hotline:hover {
  color: #d6422b;
}
.ask-link {
  background: linear-gradient(120deg, #e7f3ff, #eeedff);
  color: #244ed3;
  border: 1px solid #dee8ff;
  min-height: 37px;
  padding: 0 15px;
  border-radius: 22px;
  font-weight: 650;
}
.ask-link:hover,
.ask-link.router-link-active {
  background: #e1e8ff;
}
.ask-link svg {
  fill: #416cff1e;
}
.profile-anchor {
  position: relative;
}
.avatar {
  display: grid;
  place-items: center;
  width: 33px;
  height: 33px;
  color: #435676;
  border-radius: 50%;
  background: #eff3f9;
  border: 1px solid #e5ebf4;
  font-weight: 700;
}
.account-button:hover .avatar {
  background: #e2edff;
  color: var(--blue);
}
.account-name {
  max-width: 6em;
  text-overflow: ellipsis;
  overflow: hidden;
}
.account-menu {
  position: absolute;
  top: 52px;
  right: 0;
  width: 200px;
  padding: 18px;
  box-shadow: 0 14px 40px #233c6b21;
}
.account-menu b {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
.account-menu a,
.account-menu button {
  display: flex;
  gap: 9px;
  align-items: center;
  padding-top: 16px;
}
.account-menu svg {
  width: 16px;
}
.account-menu a:hover,
.account-menu button:hover {
  color: var(--blue);
}
.dismiss {
  position: fixed;
  inset: 0;
  z-index: 19;
}
main {
  min-height: calc(100dvh - 175px);
  outline: none;
}
footer {
  border-top: 1px solid var(--line);
  background: white;
}
.footer-line {
  justify-content: space-between;
  gap: 18px;
  min-height: 98px;
  font-size: 13px;
  color: var(--muted);
  padding-block: 22px;
}
.footer-logo {
  gap: 7px;
  font-weight: 750;
  color: #52627d;
  font-size: 16px;
}
.footer-logo span {
  font-weight: 450;
  font-size: 13px;
  margin-left: 5px;
}
.footer-line button {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--blue);
  font-weight: 550;
}
@media (max-width: 1300px) {
  .top-tools {
    gap: 15px;
  }
  .top-row {
    gap: 24px;
  }
  nav {
    gap: clamp(14px, 4vw - 26px, 20px);
  }
  .account-name {
    display: none;
  }
  .brand {
    font-size: 23px;
    gap: 6px;
  }
  .brand img {
    width: 33px;
  }
}
@media (min-width: 1001px) and (max-width: 1100px) {
  .top-row {
    gap: 18px;
  }
  nav a {
    font-size: 14px;
  }
  .top-tools {
    gap: 11px;
  }
}
@media (max-width: 1000px) {
  .top-row {
    height: 65px;
    gap: 0;
  }
  .nav-trigger {
    display: grid;
  }
  nav {
    display: none;
  }
  nav.opened {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    padding: 16px 5vw 22px;
    gap: 8px;
    height: auto;
    background: white;
    box-shadow: 0 20px 30px #142e5f1a;
    border-radius: 0 0 22px 22px;
  }
  nav a,
  .compact-link {
    display: flex;
    gap: 10px;
    padding: 13px 17px;
    border-radius: 12px;
    background: #f7f9fc;
  }
  nav a svg {
    display: block;
    width: 18px;
  }
  nav a.active {
    background: #eaf1ff;
  }
  nav a.active:after {
    display: none;
  }
  .dismiss {
    background: #0c245023;
  }
}
@media (max-width: 750px) {
  .footer-line {
    flex-direction: column;
    text-align: center;
    gap: 10px;
    font-size: 12px;
  }
  .footer-line p {
    max-width: 26em;
  }
  .hotline span {
    display: none;
  }
  .hotline {
    width: 28px;
    justify-content: center;
  }
  .hotline svg {
    width: 21px;
    height: 21px;
  }
  .top-tools {
    gap: 10px;
  }
  .ask-link {
    font-size: 13px;
    min-height: 33px;
    padding: 0 11px;
  }
  .account-button svg:not(.avatar svg) {
    display: none;
  }
  .account-menu {
    right: -40px;
  }
  .top-row {
    height: 60px;
  }
  .brand {
    font-size: 21px;
  }
  .brand img {
    width: 30px;
  }
  .nav-trigger {
    width: 30px;
  }
}
@media (max-width: 365px) {
  .top-tools {
    gap: 6px;
  }
  .ask-link {
    padding: 0 8px;
  }
  .brand {
    gap: 3px;
    font-size: 19px;
  }
}
</style>
