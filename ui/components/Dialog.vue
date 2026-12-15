<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { X } from '@lucide/vue'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const box = ref<HTMLDialogElement>()
onMounted(() => {
  box.value?.showModal()
})
onBeforeUnmount(() => box.value?.close())
</script>
<template>
  <Teleport to="body">
    <dialog
      ref="box"
      class="dialog"
      :aria-label="title"
      @cancel.prevent="emit('close')"
      @click.self="emit('close')"
    >
      <div class="dialog-inner">
        <div class="flex-between dialog-head">
          <h2>{{ title }}</h2>
          <button class="icon-button" @click="emit('close')" aria-label="关闭"><X /></button>
        </div>
        <slot />
      </div>
    </dialog>
  </Teleport>
</template>
