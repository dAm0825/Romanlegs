<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, ShieldCheck } from '@lucide/vue'
import Dialog from './Dialog.vue'
import { themes, topicIDs, type Topic } from '../lib/topics'
import { handOff } from '../lib/replay'
import { redact } from '../lib/safety'
import { localScenes } from '../lib/training'
const props = defineProps<{ initial: string; topic?: Topic }>()
const emit = defineEmits<{ close: [] }>()
const field = ref(props.initial)
const topic = ref<Topic>(props.topic || 'part-time')
const clean = computed(() => redact(field.value))
const router = useRouter()
function start() {
  if (clean.value.text.length < 2) return
  handOff(topic.value, clean.value.text)
  router.push({ path: '/practice', query: { scenario: topic.value, from: 'excerpt' } })
}
</script>
<template>
  <Dialog title="从这句消息开始演练" @close="emit('close')">
    <p class="subtle mb">第一轮用你选中的原句，后续由模拟角色回应。你可以先删掉姓名、地址等细节。</p>
    <label class="field mb">
      对方的开场白
      <textarea class="control" v-model="field" maxlength="400" rows="4"></textarea>
    </label>
    <label class="field mb">
      匹配情景
      <select class="control" v-model="topic">
        <option v-for="id in topicIDs" :value="id" :key="id">
          {{ themes[id].title }} · {{ themes[id].tag }}
        </option>
      </select>
    </label>
    <div class="note mb">
      <ShieldCheck :size="16" />
      {{
        localScenes[topic]
          ? '本次使用本地情景脚本。'
          : '发送第一条回复后，处理过的开场白会随对话提交给演练服务。'
      }}练习记录只保留场景、时间和得分情况。
    </div>
    <button class="btn full" :disabled="clean.text.length < 2" @click="start">
      进入演练
      <ArrowRight :size="17" />
    </button>
  </Dialog>
</template>
