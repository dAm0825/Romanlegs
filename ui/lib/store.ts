import { computed, ref, watch } from 'vue'
import type { Progress, Account, Report } from './types'

export const notification = ref('')
let timer: ReturnType<typeof setTimeout>
export function notify(text: string) {
  clearTimeout(timer)
  notification.value = text
  timer = setTimeout(() => (notification.value = ''), 3200)
}
function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem('mb2:' + key) ?? 'null') ?? initial
  } catch {
    return initial
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem('mb2:' + key, JSON.stringify(value))
    return true
  } catch {
    notify('本机存储不可用或已满，部分内容只在本次访问中有效。')
    return false
  }
}
interface Member extends Account {
  salt: string
  verifier: string
}
const empty = (): Progress => ({
  profile: { nickname: '', role: '本科生', interests: [], save: true },
  practice: [],
  reports: [],
  learning: [],
  learnedAt: {},
  challenges: [],
  favorites: [],
})
export const account = ref<Account | null>(read('account', null))
const scope = () => 'data:' + (account.value?.id || 'visitor')
export const progress = ref<Progress>(read(scope(), empty()))
export const displayName = computed(
  () => progress.value.profile.nickname || account.value?.nickname || '同学',
)
export const temporary = ref<Report>()
export const draft = ref('')
export const imageDraft = ref(false)
export const getReport = (id: string) =>
  temporary.value?.id === id ? temporary.value : progress.value.reports.find((item) => item.id === id)
export function saveReport(entry: Report) {
  temporary.value = undefined
  if (entry.private) temporary.value = entry
  else progress.value.reports = [entry, ...progress.value.reports].slice(0, 25)
}
export function clearProgress() {
  const profile = progress.value.profile
  progress.value = { ...empty(), profile }
  temporary.value = undefined
  notify('已清除当前身份的地图进度、检测、学习、收藏、剧场和演练记录。')
}
export function toggleFavorite(id: string) {
  const list = progress.value.favorites
  const index = list.indexOf(id)
  if (index < 0) list.push(id)
  else list.splice(index, 1)
  notify(index < 0 ? '已收藏到案例库' : '已取消收藏')
}
watch(progress, (value) => write(scope(), value), { deep: true, flush: 'sync' })
function switchUser(next: Account | null) {
  const nextData = read<Progress>('data:' + (next?.id || 'visitor'), empty())
  account.value = next
  progress.value = nextData
  temporary.value = undefined
  draft.value = ''
  imageDraft.value = false
  write('account', next)
}
export function logout() {
  switchUser(null)
  notify('已退出当前账户')
}
export function guest() {
  switchUser({ id: 'demo', name: '体验账号', nickname: '体验同学', guest: true })
  notify('已进入体验账户')
}
async function derive(password: string, salt: string) {
  const encoder = new TextEncoder()
  const secret = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: encoder.encode(salt) },
    secret,
    256,
  )
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
export async function authenticate(
  input: { name: string; nickname: string; password: string },
  register: boolean,
) {
  const name = input.name.trim().toLowerCase(),
    nickname = input.nickname.trim(),
    password = input.password
  if (name.length < 2 || password.length < 8) throw new Error('账号至少 2 个字符，密码至少 8 个字符。')
  if (!window.crypto?.subtle) throw new Error('请在 HTTPS 或本机环境使用账号功能。')
  const members = read<Member[]>('members', [])
  let member = members.find((m) => m.name === name)
  if (register) {
    if (member) throw new Error('这个账号已在本机注册。')
    if (nickname.length < 2) throw new Error('昵称至少需要 2 个字符。')
    const salt = crypto.randomUUID()
    member = { name, nickname, id: crypto.randomUUID(), salt, verifier: await derive(password, salt) }
    if (!write('members', [...members, member])) throw new Error('本机存储不可用，无法创建账号。')
  } else if (!member || (await derive(password, member.salt)) !== member.verifier) {
    throw new Error('本机账号或密码有误，请重试。')
  }
  switchUser({ id: member.id, name: member.name, nickname: member.nickname })
  notify(register ? '本机账户已创建' : '欢迎回来，' + member.nickname)
}
export function dateText(date: string, withTime = true) {
  return new Date(date).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  })
}
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify('已复制到剪贴板')
  } catch {
    notify('浏览器未允许复制，请手动选择文字。')
  }
}
export function download(name: string, text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1500)
}
