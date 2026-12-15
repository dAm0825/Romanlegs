<script setup lang="ts">
import { computed, ref, onMounted, onScopeDispose } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  Camera,
  ImagePlus,
  Layers,
  LockKeyhole,
  ScanLine,
  ShieldAlert,
  Eye,
  ShieldCheck,
  TriangleAlert,
  Info,
  Link2,
  LoaderCircle,
  X,
} from '@lucide/vue'
import LabHeading from '../../components/lab/LabHeading.vue'
import CameraReader from '../../components/lab/CameraReader.vue'
import { posters, inspect, reference, type Poster } from '../../lib/lab/address'
import { passFragment } from '../../lib/lab/bridge'
import { readCode } from '../../lib/lab/readCode'
import { art, courseLink } from '../../lib/topics'
import { useTask } from '../../lib/api'
const router = useRouter()
const { run, busy, error, cancel } = useTask()
const file = ref<HTMLInputElement>()
const camera = ref(false)
const source = ref<'示例' | '图片' | '扫码' | '文本'>('示例')
const poster = ref<Poster>(posters[0])
const address = ref('')
const typed = ref('')
const known = ref('campus.example')
const active = ref<'domain' | 'part' | 'scheme'>('domain')
const dragging = ref(false)
const codePath = (p: Poster) => '/qr/' + p.id + '.png'
const result = computed(() => (address.value ? inspect(address.value, known.value) : undefined))
const invalid = computed(() => !!known.value.trim() && !reference(known.value))
const tip = computed(() => {
  const item = result.value
  if (!item || item.kind !== 'web') return ''
  if (active.value === 'part') return '这是子域名前缀。即使写着学校或机构名称，也不能改变右边的主域名。'
  if (active.value === 'scheme')
    return item.scheme === 'HTTPS'
      ? 'HTTPS 表示连接方式。加密传输不能替你判断收款方或网页内容是否可靠。'
      : '地址未标明安全连接，请不要输入任何隐私。'
  return '这是按公开后缀表拆出的域名部分。核对右侧完整后缀和紧邻它的名称，不能只看最前面的几个字。'
})
function reset(next: typeof source.value) {
  cancel()
  if (source.value === '示例' && next !== '示例') known.value = ''
  source.value = next
  active.value = 'domain'
  error.value = ''
  typed.value = ''
  address.value = ''
}
function sample(p: Poster) {
  reset('示例')
  known.value = 'campus.example'
  poster.value = p
  run(
    async (signal) => {
      const image = await fetch(codePath(p), { signal })
      if (!image.ok) throw new Error('未能读取示例，请重新选择。')
      return readCode(await image.blob())
    },
    (s) => (address.value = s),
  )
}
function pick(image?: File) {
  dragging.value = false
  if (file.value) file.value.value = ''
  if (!image) return
  reset('图片')
  run(
    () => readCode(image),
    (s) => (address.value = s),
  )
}
function paste(e: ClipboardEvent) {
  if (camera.value) return
  const item = e.clipboardData?.files?.[0]
  if (item) {
    e.preventDefault()
    pick(item)
  }
}
function fromCamera(value: string) {
  camera.value = false
  reset('扫码')
  address.value = value
}
function split() {
  const value = typed.value.trim()
  if (!value) return
  reset('文本')
  address.value = value
}
function transfer() {
  if (result.value?.kind !== 'web') return
  passFragment('二维码', result.value.brief)
  router.push('/lab')
}
onMounted(() => {
  sample(posters[0])
  window.addEventListener('paste', paste)
})
onScopeDispose(() => {
  window.removeEventListener('paste', paste)
})
</script>
<template>
  <div class="view wrap qr">
    <LabHeading />
    <div class="code-grid">
      <div class="panel pad input">
        <div class="flex-between top">
          <h2 class="block-title">
            <ScanLine />
            读取二维码
          </h2>
          <button
            class="link"
            @click="reset('图片')"
            v-if="source !== '示例' && (address || typed || error || busy)"
          >
            <X />
            清空
          </button>
          <span class="fine" v-else>
            <LockKeyhole :size="14" />
            仅在本机
          </span>
        </div>
        <input
          hidden
          type="file"
          ref="file"
          accept="image/jpeg,image/png,image/webp"
          @change="pick(file?.files?.[0])"
        />
        <div
          class="drop"
          :class="{ dragging }"
          @dragover.prevent="dragging = true"
          @dragleave="dragging = false"
          @drop.prevent="pick($event.dataTransfer?.files[0])"
        >
          <div class="actions">
            <button class="btn" @click="file?.click()">
              <ImagePlus :size="18" />
              上传图片
            </button>
            <button class="btn ghost" @click="camera = true">
              <Camera :size="18" />
              摄像头扫码
            </button>
          </div>
          <p class="fine">可拖入或粘贴包含单个二维码的截图</p>
        </div>
        <form class="typed" @submit.prevent="split">
          <label class="field">
            也可以粘贴网址
            <input
              class="control"
              v-model="typed"
              maxlength="8192"
              placeholder="只做拆解，不访问网址"
              spellcheck="false"
              autocomplete="off"
              autocorrect="off"
            />
          </label>
          <button class="btn soft" :disabled="!typed.trim()">拆解</button>
        </form>
        <div class="posters">
          <h3>试试校园海报</h3>
          <div class="tabs">
            <button
              v-for="s in posters"
              :key="s.id"
              :aria-pressed="source === '示例' && poster.id === s.id"
              @click="sample(s)"
            >
              {{ s.label }}
            </button>
          </div>
          <div v-if="source === '示例'" class="poster" :class="poster.tone">
            <div>
              <span>明辨大学 · 模拟海报</span>
              <strong>{{ poster.heading }}</strong>
              <small>{{ poster.copy }}</small>
            </div>
            <img :src="art(poster.icon)" alt="" class="art" />
            <img
              class="code"
              width="134"
              height="134"
              alt="用于离线识别的示例二维码"
              :src="codePath(poster)"
            />
          </div>
          <p v-if="source === '示例'" class="fine">海报使用虚构学校和保留域名。点选示例即可读取图片。</p>
        </div>
      </div>
      <div class="stack">
        <section v-if="busy" class="panel empty" role="status">
          <LoaderCircle class="spin" />
          <strong>正在本机解码…</strong>
          <button class="link" @click="cancel">取消</button>
        </section>
        <section v-else-if="error" class="panel pad">
          <p class="alert mb" role="alert">{{ error }}</p>
          <button class="link" @click="file?.click()">重新选图</button>
        </section>
        <template v-else-if="result?.kind === 'web'">
          <section class="panel pad results">
            <div class="flex-between">
              <span class="fine flex">
                <Link2 :size="16" />
                {{ source }} · 地址拆解
              </span>
              <span class="pill mint">
                <ShieldCheck :size="14" />
                未访问目标
              </span>
            </div>
            <h2 :class="result.level" aria-live="polite">{{ result.title }}</h2>
            <div class="structure">
              <p>点选下方任意一段，了解它的含义</p>
              <div class="segments" dir="ltr">
                <button class="scheme" :aria-pressed="active === 'scheme'" @click="active = 'scheme'">
                  {{ result.scheme === '未标明' ? '未标明' : result.scheme.toLowerCase() + '://' }}
                </button>
                <button
                  v-if="result.part"
                  class="prefix"
                  :aria-pressed="active === 'part'"
                  @click="active = 'part'"
                >
                  {{ result.part }}
                </button>
                <button class="domain" :aria-pressed="active === 'domain'" @click="active = 'domain'">
                  {{ result.domain }}
                </button>
                <span v-if="result.port">:{{ result.port }}</span>
              </div>
              <div class="map-key">
                <span>协议</span>
                <span v-if="result.part">子域名前缀</span>
                <span>核对重点</span>
              </div>
              <p class="explanation" aria-live="polite">{{ tip }}</p>
            </div>
            <p class="fine privacy">路径、参数值和身份字段已隐藏。若含外站跳转，仅列出该站主机名。</p>
            <label class="field">
              已知的官方域名（选填）
              <input
                v-model="known"
                class="control"
                placeholder="从学校官网等可信渠道单独获取"
                maxlength="300"
                autocomplete="off"
                autocorrect="off"
                spellcheck="false"
              />
            </label>
            <p class="danger-text fine" v-if="invalid" role="alert">
              请输入完整域名，例如 campus.example。请勿填写短码或密码。
            </p>
            <div class="notice" :class="n.tone" v-for="n in result.notes" :key="n.label">
              <component
                :is="n.tone === 'risk' ? ShieldAlert : n.tone === 'attention' ? TriangleAlert : Info"
                :size="19"
              />
              <div>
                <b>{{ n.label }}</b>
                <p>{{ n.tip }}</p>
              </div>
            </div>
            <button class="link carry" @click="transfer">
              <Layers />
              将检查摘要带入线索拼图
              <ArrowRight />
            </button>
          </section>
        </template>
        <section class="panel pad empty" v-else>
          <img src="/art/code.webp" alt="" width="115" />
          <h2>{{ result?.title || '等待二维码或网址' }}</h2>
          <p>{{ result?.copy || '识别后可分段查看主机名，用自己确认过的域名进行比对。' }}</p>
        </section>
        <section class="note reminder">
          <Eye :size="18" />
          <div>
            这里不会打开链接、跟踪跳转或查询网站信誉。遇到登录、付款或授权请求，请从熟悉的官方入口核实。
            <RouterLink class="link" :to="courseLink('verification')">
              学习独立核实
              <ArrowRight />
            </RouterLink>
          </div>
        </section>
      </div>
    </div>
    <CameraReader v-if="camera" @read="fromCamera" @close="camera = false" />
  </div>
</template>
<style scoped>
.code-grid {
  display: grid;
  grid-template-columns: minmax(370px, 1fr) minmax(0, 1.38fr);
  gap: 24px;
  align-items: start;
}
.top {
  margin-bottom: 18px;
}
.top h2 {
  margin: 0;
}
.drop {
  padding: 26px 12px 20px;
  border-radius: 16px;
  background: linear-gradient(118deg, #f2f8ff, #f3f5ff);
  border: 1.5px dashed #b4ccf7;
  text-align: center;
}
.drop.dragging {
  background: #e2eeff;
  border-color: var(--blue);
}
.drop .actions {
  justify-content: center;
  gap: 12px;
}
.drop .btn {
  padding-inline: 15px;
}
.drop .fine {
  margin-top: 12px;
}
.typed {
  display: flex;
  gap: 10px;
  align-items: flex-end;
  margin-top: 20px;
}
.typed label {
  flex: 1;
  min-width: 0;
}
.posters {
  border-top: 1px solid var(--line);
  padding-top: 18px;
  margin-top: 23px;
}
.posters h3 {
  font-size: 16px;
  margin-bottom: 13px;
}
.poster {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: linear-gradient(112deg, var(--tint), var(--wash));
  padding: 22px;
  border-radius: 16px;
  margin: 14px 0 10px;
}
.poster .art {
  position: absolute;
  bottom: -18%;
  right: 24%;
  width: 34%;
  opacity: 0.34;
  transform: rotate(-12deg);
  z-index: -1;
}
.poster strong {
  display: block;
  font-size: clamp(19px, 1.7vw, 26px);
  line-height: 1.35;
  margin: 6px 0 4px;
  letter-spacing: -0.02em;
}
.poster span {
  font-weight: 600;
  color: #42587a;
  font-size: 12px;
}
.poster small {
  font-size: 13px;
  color: #354e71;
}
.poster .code {
  padding: 2px;
  background: white;
  border-radius: 12px;
  width: 32%;
  height: auto;
  aspect-ratio: 1;
}
.results h2 {
  font-size: 25px;
  margin: 14px 0 18px;
}
.risk {
  color: #b33426;
}
.attention {
  color: #99430c;
}
.context {
  color: #244c9f;
}
.structure {
  background: #f5f8fd;
  border: 1px solid #e5ebf6;
  padding: 20px;
  border-radius: 16px;
}
.structure p {
  font-size: 13px;
  color: var(--muted);
}
.segments {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin: 12px 0;
  gap: 4px;
  font:
    600 clamp(15px, 1.3vw, 19px)/1.4 ui-monospace,
    SFMono-Regular,
    Menlo,
    monospace;
}
.segments button {
  display: block;
  text-align: left;
  border-radius: 8px;
  overflow-wrap: anywhere;
  max-width: 100%;
  padding: 7px 8px;
  word-break: break-all;
  border: 1px solid transparent;
}
.scheme {
  background: #e4eaf3;
  color: #4c637c;
}
.prefix {
  background: #ffedd7;
  color: #9c4d09;
}
.domain {
  background: #e0eaff;
  color: #1d56cb;
}
.segments button[aria-pressed='true'] {
  border-color: currentColor;
}
.map-key {
  font-size: 12px;
  color: var(--muted);
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}
.map-key span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.map-key span:before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 3px;
  background: #8295af;
}
.map-key span:nth-child(2):before {
  background: #e9943d;
}
.map-key span:last-child:before {
  background: #326cf0;
}
.structure .explanation {
  font-size: 14px;
  color: var(--text);
  line-height: 1.75;
  margin-top: 13px;
  border-top: 1px solid #dde6f3;
  padding-top: 12px;
}
.privacy {
  margin: 10px 0 18px;
}
.notice {
  margin-top: 18px;
  display: flex;
  align-items: start;
  gap: 9px;
  font-size: 15px;
}
.notice p {
  font-size: 14px;
  line-height: 1.75;
  color: var(--text);
  margin-top: 3px;
}
.notice svg,
.reminder svg {
  margin-top: 3px;
}
.carry {
  margin-top: 20px;
  border-top: 1px solid var(--line);
  padding-top: 17px;
  width: 100%;
}
.reminder {
  display: flex;
  align-items: start;
  gap: 9px;
}
.reminder a {
  margin-top: 6px;
}
@media (max-width: 1090px) {
  .code-grid {
    grid-template-columns: minmax(345px, 1fr) minmax(0, 1.15fr);
    gap: 16px;
  }
  .input,
  .results {
    padding: 20px;
  }
  .drop .btn {
    padding-inline: 11px;
    font-size: 14px;
  }
  .drop .actions {
    gap: 8px;
  }
  .poster {
    padding: 16px;
  }
  .tabs button {
    font-size: 13px;
    padding: 6px;
  }
}
@media (max-width: 835px) {
  .code-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .input {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    column-gap: 18px;
  }
  .top {
    grid-column: 1/-1;
  }
  .posters {
    grid-column: 2;
    grid-row: 2/4;
    margin: 0;
    padding: 0;
    border: none;
  }
  .posters h3 {
    display: none;
  }
  .poster .code {
    max-width: 135px;
  }
  .typed {
    align-self: start;
  }
}
@media (max-width: 700px) {
  .input {
    display: block;
  }
  .posters {
    margin-top: 20px;
    padding-top: 17px;
    border-top: 1px solid var(--line);
  }
  .posters h3 {
    display: block;
  }
  .poster {
    margin-bottom: 9px;
    padding: 17px;
  }
  .poster .code {
    max-width: 118px;
  }
  .drop {
    padding: 18px 6px 12px;
  }
  .drop .btn {
    font-size: 14px;
    padding-inline: 12px;
    gap: 6px;
  }
  .drop .fine {
    margin-top: 9px;
    font-size: 12px;
  }
  .results h2 {
    font-size: 22px;
  }
  .structure {
    padding: 15px;
  }
  .code-grid {
    gap: 16px;
  }
  .typed .btn {
    height: 46px;
  }
  .input,
  .results {
    padding: 17px;
  }
  .segments {
    font-size: 15px;
  }
  .stack {
    gap: 15px;
  }
}
@media (max-width: 385px) {
  .input,
  .results {
    padding: 14px;
  }
  .drop .btn {
    font-size: 13px;
    padding-inline: 9px;
    gap: 5px;
  }
  .drop .btn svg {
    width: 16px;
  }
  .tabs button {
    font-size: 12px;
    padding: 5px 1px;
  }
  .poster {
    padding: 12px;
  }
  .poster strong {
    font-size: 17px;
  }
  .typed .control {
    padding: 8px 10px;
  }
  .typed .btn {
    padding-inline: 13px;
  }
}
</style>
