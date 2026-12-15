<script setup lang="ts">
import { ref } from 'vue'
import { PhoneCall, ChevronRight } from '@lucide/vue'
import { emergencySteps, emergencyLabels, modes, crisisHint, type EmergencyMode } from '../lib/safety'
import Dialog from './Dialog.vue'
defineEmits<{ close: [] }>()
const props = defineProps<{ initial: EmergencyMode }>()
const mode = ref<EmergencyMode>(props.initial)
</script>
<template>
  <Dialog title="紧急帮助" @close="$emit('close')">
    <div class="alert urgent-card">
      <img src="/art/alarm.webp" alt="" width="66" />
      <div>
        <strong>{{ mode === 'verify' ? '暂停操作，先核实对方身份' : crisisHint[mode] }}</strong>
        <p>如有资金损失或正受到威胁，请拨打 110。</p>
      </div>
    </div>
    <div class="tabs">
      <button v-for="m in modes" :key="m" :aria-pressed="mode === m" @click="mode = m">
        {{ emergencyLabels[m] }}
      </button>
    </div>
    <ol class="steps">
      <li v-for="s in emergencySteps[mode]" :key="s">{{ s }}</li>
    </ol>
    <a href="tel:110" class="btn warn full">
      <PhoneCall :size="18" />
      拨打 110 报警
      <ChevronRight :size="16" />
    </a>
    <p class="fine centered mt">点击将打开系统拨号功能。明辨不会代你报警或处理资金。</p>
  </Dialog>
</template>
