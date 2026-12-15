<script setup lang="ts">
import { Eye, EyeOff, ArrowRight, UserRound, LockKeyhole } from '@lucide/vue'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { guest, authenticate } from '../lib/store'
import { errorText } from '../lib/api'
const route = useRoute(),
  router = useRouter()
const register = ref(false),
  visible = ref(false),
  pending = ref(false),
  error = ref('')
const form = reactive({ name: '', nickname: '', password: '' })
function redirect() {
  const path = String(route.query.redirect || '')
  router.replace(
    /^\/(?:$|practice|academy|cases|assistant|dashboard|challenge|profile|scan)(?:[?#]|$)/.test(path)
      ? path
      : '/dashboard',
  )
}
async function submit() {
  if (pending.value) return
  error.value = ''
  pending.value = true
  try {
    await authenticate(form, register.value)
    redirect()
  } catch (e) {
    error.value = errorText(e)
  } finally {
    pending.value = false
  }
}
function method(b: boolean) {
  register.value = b
  form.password = ''
  visible.value = false
  error.value = ''
}
function tryDemo() {
  guest()
  redirect()
}
</script>
<template>
  <div class="view wrap account">
    <div class="panel access">
      <div class="art">
        <img src="/art/guardian.webp" width="600" alt="" />
        <div>
          <h2>多一次核实，少一份风险。</h2>
          <p>在明辨，和小辨一起练习守住自己的钱和信息。</p>
        </div>
      </div>
      <div class="right">
        <h1>{{ register ? '创建本机账号' : '欢迎来到明辨' }}</h1>
        <p class="fine mt">本机账户用于区分学习记录，不会跨设备同步。</p>
        <div class="tabs">
          <button :disabled="pending" :aria-pressed="!register" @click="method(false)">登录</button>
          <button :disabled="pending" :aria-pressed="register" @click="method(true)">注册</button>
        </div>
        <form @submit.prevent="submit">
          <label v-if="register" class="field">
            昵称
            <input
              class="control"
              v-model="form.nickname"
              placeholder="2 至 16 个字符"
              minlength="2"
              maxlength="16"
              required
              autocomplete="nickname"
            />
          </label>
          <label class="field">
            账号
            <input
              class="control"
              v-model="form.name"
              placeholder="输入本机账号，无需手机号"
              autocomplete="username"
              required
              minlength="2"
              maxlength="36"
            />
          </label>
          <div class="field">
            <label for="pass">密码</label>
            <div class="input">
              <input
                id="pass"
                class="control"
                v-model="form.password"
                :type="visible ? 'text' : 'password'"
                placeholder="至少 8 个字符"
                required
                :autocomplete="register ? 'new-password' : 'current-password'"
                minlength="8"
                maxlength="128"
              />
              <button
                class="icon-button"
                type="button"
                :aria-label="visible ? '隐藏密码' : '显示密码'"
                @click="visible = !visible"
              >
                <EyeOff v-if="visible" />
                <Eye v-else />
              </button>
            </div>
          </div>
          <p v-if="error" class="alert" role="alert">{{ error }}</p>
          <button class="btn full" :disabled="pending">
            {{ pending ? '请稍候…' : register ? '创建账号' : '登录' }}
            <ArrowRight :size="18" />
          </button>
        </form>
        <button class="btn soft full mt" :disabled="pending" @click="tryDemo">
          <UserRound :size="18" />
          使用体验账户
        </button>
        <p class="fine flex mt">
          <LockKeyhole :size="15" />
          密码仅在本机校验。请使用独立的练习密码，公共设备上无需登录也可使用。
        </p>
      </div>
    </div>
  </div>
</template>
<style scoped>
.account {
  max-width: 1050px;
}
.access {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  overflow: hidden;
  box-shadow: 0 15px 40px #2646980a;
  min-height: 610px;
}
.art {
  display: flex;
  justify-content: center;
  flex-direction: column;
  background: linear-gradient(#82c3ff, #ecf6ff 74%, #f7fbff);
  padding-bottom: 40px;
  text-align: center;
}
.art img {
  width: 100%;
  mask-image: linear-gradient(transparent, #000 5% 80%, transparent);
}
.art h2 {
  font-size: 26px;
  margin-top: 24px;
}
.art p {
  padding: 12px 26px;
  color: var(--muted);
  font-size: 14px;
}
.right {
  padding: 48px 54px;
}
.right h1 {
  font-size: 29px;
}
.tabs {
  margin: 24px 0;
}
form {
  display: grid;
  gap: 18px;
}
.input {
  position: relative;
}
.input input {
  padding-right: 50px;
}
.input button {
  position: absolute;
  right: 8px;
  top: 5px;
}
.fine.flex {
  align-items: start;
}
.fine.flex svg {
  margin-top: 4px;
}
@media (max-width: 910px) {
  .right {
    padding: 32px;
  }
  .access {
    grid-template-columns: 0.9fr 1fr;
  }
}
@media (max-width: 720px) {
  .art {
    display: none;
  }
  .access {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }
  .right {
    padding: 25px;
  }
  .right h1 {
    font-size: 24px;
  }
  .account {
    max-width: 470px;
  }
}
</style>
