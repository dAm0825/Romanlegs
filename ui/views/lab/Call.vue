<script setup lang="ts">
import { computed, onScopeDispose, ref, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Phone,
  PhoneOff,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Bookmark,
  Check,
  BatteryFull,
  Signal,
  Wifi,
  ArrowRight,
  RotateCcw,
  ChevronRight,
  Lightbulb,
  BookUser,
  ShieldCheck,
  MessageCircle,
} from '@lucide/vue'
import { stories, storyFor, type Action, type CallRecord } from '../../lib/lab/calls'
import { progress } from '../../lib/store'
import { art } from '../../lib/topics'
import LabHeading from '../../components/lab/LabHeading.vue'
import CallReview from '../../components/lab/CallReview.vue'
const route = useRoute(),
  router = useRouter()
const stored = progress.value.calls?.find((r) => String(r.id) === route.query.record)
const story = storyFor(stored?.story || route.query.story)
const record = ref<CallRecord | undefined>(stored)
const stamp = Date.now()
const steps = ['接听来电', '选择渠道', '做出决定', '对照复盘']
type State = 'ring' | 'talk' | 'verify' | 'act' | 'result'
const phase = ref<State>(stored ? 'result' : 'ring')
const step = computed(() =>
  phase.value === 'result' ? 3 : phase.value === 'act' ? 2 : phase.value === 'verify' ? 1 : 0,
)
const muted = ref(false),
  playing = ref(false),
  noSound = ref(false),
  elapsed = ref(0)
const played = ref(!!stored?.listened)
const audio = ref<HTMLAudioElement>()
const contact = ref(stored?.contact ?? -1)
const marked = ref<number[]>([...(stored?.marked || [])])
const source = computed(() => story.contacts[contact.value])
const screen = ref<HTMLElement>(),
  region = ref<HTMLElement>()
const actions = computed<Action[]>(() =>
  story.id === 'library'
    ? ['official', 'pause', 'continue']
    : story.id === 'school'
      ? ['pause', 'continue', 'official']
      : ['continue', 'official', 'pause'],
)
const activeTitle = computed(
  () =>
    ({
      ring: story.headline,
      talk: '哪一句最值得留意？',
      verify: '这次，你会向谁核实？',
      act: '这条回复能证明什么？',
      result: '对照复盘',
    })[phase.value],
)
const caption = computed(
  () =>
    ({
      ring: story.scene,
      talk: '听一遍来电，点选你想标记的字幕。挂断后，你有机会换一个渠道求证。',
      verify: '看看每个联系方式从哪里来。你可以选择一个联系人或入口进行模拟核实。',
      act: '请结合回复和联系方式的来源，再决定怎么做。本次选择只在剧场中生效。',
      result: '',
    })[phase.value],
)
function change(to: State) {
  phase.value = to
  nextTick(() => {
    const box = to === 'result' ? region.value : screen.value
    if (
      box &&
      (box.getBoundingClientRect().top < 75 ||
        (box.getBoundingClientRect().bottom > innerHeight && innerWidth <= 800))
    )
      box.scrollIntoView({ block: 'start' })
    box?.focus({ preventScroll: true })
  })
}
function stop() {
  if (audio.value) {
    audio.value.pause()
    audio.value.currentTime = 0
  }
  playing.value = false
  elapsed.value = 0
}
onScopeDispose(stop)
async function toggle() {
  const sound = audio.value
  if (!sound) return
  if (!sound.paused) {
    sound.pause()
    return
  }
  noSound.value = false
  try {
    await sound.play()
  } catch {
    if (phase.value === 'talk') noSound.value = true
  }
}
function answer() {
  change('talk')
  played.value = true
  if (!muted.value) void toggle()
}
function pin(i: number) {
  marked.value = marked.value.includes(i) ? marked.value.filter((v) => v !== i) : [...marked.value, i]
}
function verify() {
  stop()
  contact.value = -1
  change('verify')
}
function check(i: number) {
  contact.value = i
  change('act')
}
function complete(action: Action) {
  const data: CallRecord = {
    id: stamp,
    story: story.id,
    date: new Date().toISOString(),
    action,
    contact: contact.value,
    listened: played.value,
    marked: [...marked.value],
  }
  record.value = data
  progress.value.calls = [data, ...(progress.value.calls || []).filter((r) => r.id !== stamp)].slice(
    0,
    40,
  )
  change('result')
}
function open(id: string) {
  router.push({ path: '/lab/call', query: { story: id } })
}
function next() {
  open(stories[(stories.indexOf(story) + 1) % stories.length].id)
}
function reset() {
  stop()
  marked.value = []
  played.value = false
  contact.value = -1
  record.value = undefined
  change('ring')
}
function tick() {
  elapsed.value = Math.floor(audio.value?.currentTime || 0)
}
</script>
<template>
  <div class="wrap view calls">
    <LabHeading />
    <nav aria-label="来电剧本" class="choices picker">
      <button
        class="chip"
        v-for="item in stories"
        :key="item.id"
        :aria-pressed="item.id === story.id"
        @click="item.id === story.id ? reset() : open(item.id)"
      >
        <Check v-if="progress.calls?.some((r) => r.story === item.id)" :size="14" />
        {{ item.name }}
      </button>
      <button v-if="phase !== 'ring'" class="link" @click="reset">
        <RotateCcw />
        重新开始
      </button>
    </nav>
    <audio
      ref="audio"
      :src="'/calls/' + story.id + '.mp3'"
      preload="none"
      @timeupdate="tick"
      @play="playing = true"
      @pause="playing = false"
      @ended="playing = false"
      @error="noSound = true"
    ></audio>
    <div tabindex="-1" ref="region" class="region">
      <CallReview v-if="phase === 'result' && record" :record="record" @retry="verify" @next="next" />
      <div v-else class="stage panel">
        <div class="set">
          <section ref="screen" tabindex="-1" aria-label="模拟手机" class="phone" :class="phase">
            <div class="status">
              <span>{{ story.time }}</span>
              <div></div>
              <Signal :size="14" />
              <Wifi :size="14" />
              <BatteryFull :size="18" />
            </div>
            <div class="face" v-if="phase === 'ring' || phase === 'talk'">
              <span class="mode">
                {{ phase === 'ring' ? '模拟来电' : '模拟通话' }} ·
                {{ phase === 'ring' ? '未知号码' : '合成语音' }}
              </span>
              <div class="persona"><img :src="art(story.avatar)" alt="" width="88" /></div>
              <h2>{{ story.caller }}</h2>
              <template v-if="phase === 'ring'">
                <p>未保存的联系人</p>
                <button class="mute" @click="muted = !muted" :aria-pressed="muted">
                  <VolumeX :size="16" v-if="muted" />
                  <Volume2 v-else :size="16" />
                  {{ muted ? '接听时仅显示字幕' : '接听时播放配音' }}
                </button>
                <div class="dial">
                  <button @click="verify" class="decline">
                    <span><PhoneOff /></span>
                    挂断核实
                  </button>
                  <button @click="answer" class="pick">
                    <span><Phone /></span>
                    接听
                  </button>
                </div>
              </template>
              <template v-else>
                <button class="play" @click="toggle">
                  <Pause v-if="playing" :size="15" />
                  <Play v-else :size="15" />
                  <span class="wave" :class="{ playing }" aria-hidden="true">
                    <i
                      v-for="(v, i) in [7, 14, 9, 18, 6, 13, 19, 9, 15, 6, 12, 18, 11, 16, 6]"
                      :key="i"
                      :style="{ height: v + 'px', animationDelay: -i * 0.11 + 's' }"
                    ></i>
                  </span>
                  {{ playing ? '暂停' : elapsed && !audio?.ended ? '继续' : '播放' }} · 00:{{
                    String(elapsed).padStart(2, '0')
                  }}
                </button>
                <p v-if="noSound">配音暂不可用，请阅读字幕。</p>
                <div class="lines">
                  <button
                    v-for="(line, i) in story.transcript"
                    :key="i"
                    :aria-pressed="marked.includes(i)"
                    @click="pin(i)"
                  >
                    {{ line }}
                    <Bookmark :size="15" />
                  </button>
                </div>
                <button class="hang" @click="verify">
                  <PhoneOff :size="18" />
                  挂断并核实
                </button>
              </template>
            </div>
            <div class="book" v-else-if="phase === 'verify'">
              <img :src="art('contact')" width="80" alt="" />
              <h2>选择核实渠道</h2>
              <p>仅作模拟，不会联系任何人</p>
              <button class="person" v-for="(c, i) in story.contacts" :key="c.name" @click="check(i)">
                <b>{{ c.name.slice(0, 1) }}</b>
                <div>
                  <strong>{{ c.name }}</strong>
                  <small>{{ c.origin }}</small>
                </div>
                <ChevronRight :size="16" />
              </button>
            </div>
            <div class="book" v-else>
              <span class="received">模拟回复</span>
              <h2>{{ source.name }}</h2>
              <p>{{ source.origin }}</p>
              <blockquote>{{ source.response }}</blockquote>
              <strong class="question">下一步你怎么做？</strong>
              <button v-for="key in actions" :key="key" class="decision" @click="complete(key)">
                {{ story.choices[key] }}
                <ArrowRight :size="15" />
              </button>
            </div>
          </section>
        </div>
        <section class="guide">
          <div class="track" aria-label="剧情进度">
            <div
              v-for="(s, i) in steps"
              :key="s"
              :class="{ live: i === step, past: i < step }"
              :aria-current="i === step ? 'step' : undefined"
            >
              <b>
                <Check v-if="i < step" :size="14" />
                <template v-else>{{ i + 1 }}</template>
              </b>
              {{ s }}
            </div>
          </div>
          <div class="story" aria-live="polite">
            <span class="pill iris">剧本 0{{ stories.indexOf(story) + 1 }} · {{ story.name }}</span>
            <h2>{{ activeTitle }}</h2>
            <p>{{ caption }}</p>
          </div>
          <div v-if="phase === 'ring'" class="rules">
            <div>
              <Volume2 />
              <span>
                <b>听来意</b>
                接听后可标记关键台词，也可以直接挂断。
              </span>
            </div>
            <div>
              <BookUser />
              <span>
                <b>换个渠道</b>
                从三个来源中选择一个，试着核实身份。
              </span>
            </div>
            <div>
              <ShieldCheck />
              <span>
                <b>对照结局</b>
                看看改变一个决定，会让事情怎样发展。
              </span>
            </div>
          </div>
          <div v-else class="notes">
            <h3 class="flex">
              <MessageCircle :size="18" />
              通话笔记
              <span v-if="played">{{ marked.length }} 条标记</span>
            </h3>
            <template v-if="played">
              <p v-for="(line, i) in story.transcript" :key="line" :class="{ star: marked.includes(i) }">
                <Bookmark :size="16" />
                {{ line }}
              </p>
            </template>
            <p v-else>来电没有接通。{{ story.scene }}</p>
          </div>
          <div class="safety flex">
            <Lightbulb :size="17" />
            <span>采用合成配音和虚构情节。请勿仅凭音色判断身份。</span>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
<style scoped src="./call.css"></style>
