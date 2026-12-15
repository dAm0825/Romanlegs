import { createApp, nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Home from './views/Home.vue'
import { temporary } from './lib/store'
import './styles/base.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: '首页', component: Home },
    { path: '/lab', name: '线索拼图', component: () => import('./views/lab/Puzzle.vue') },
    { path: '/lab/qr', name: '二维码透视', component: () => import('./views/lab/Code.vue') },
    { path: '/lab/call', name: '来电剧场', component: () => import('./views/lab/Call.vue') },
    { path: '/scan', name: '风险检测', component: () => import('./views/Scan.vue') },
    { path: '/report/:id', name: '检测报告', component: () => import('./views/Report.vue') },
    { path: '/practice', name: '情景演练', component: () => import('./views/Practice.vue') },
    { path: '/cases', name: '真实案例', component: () => import('./views/Cases.vue') },
    { path: '/academy', name: '反诈课堂', component: () => import('./views/Academy.vue') },
    { path: '/challenge', name: '每日挑战', component: () => import('./views/Challenge.vue') },
    { path: '/dashboard', name: '成长记录', component: () => import('./views/Dashboard.vue') },
    { path: '/assistant', name: 'AI 助手', component: () => import('./views/Assistant.vue') },
    { path: '/login', name: '本机账户', component: () => import('./views/Login.vue') },
    { path: '/profile', name: '安全档案', component: () => import('./views/Profile.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, top: 100 }
    if (to.path === from.path && to.path === '/cases') return false
    return { top: 0 }
  },
})
router.afterEach((to, from, failure) => {
  if (failure) return
  document.title = String(to.name) + ' · 明辨校园反诈'
  if (from.name === '检测报告' && to.params.id !== temporary.value?.id) temporary.value = undefined
  if (to.path !== from.path)
    nextTick(() => document.getElementById('main')?.focus({ preventScroll: true }))
})
router.onError(() => {
  document.getElementById('network-error')?.removeAttribute('hidden')
})
createApp(App).use(router).mount('#app')
