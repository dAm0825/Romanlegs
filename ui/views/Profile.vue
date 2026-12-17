<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ArrowLeft, Check, LockKeyhole, UserRound, Trash2, Heart } from '@lucide/vue'
import { account, progress, clearProgress, notify } from '../lib/store'
import { topicIDs, themes } from '../lib/topics'
import Dialog from '../components/Dialog.vue'
const form = reactive({ ...progress.value.profile, interests: [...progress.value.profile.interests] })
const confirm = ref(false)
function save() {
  progress.value.profile = { ...form, nickname: form.nickname.trim(), interests: [...form.interests] }
  notify('已更新安全档案。')
}
function toggle(id: string) {
  if (form.interests.includes(id)) form.interests = form.interests.filter((t) => t !== id)
  else if (form.interests.length < 4) form.interests.push(id)
  else notify('最多可选 4 个关注场景。')
}
function confirmClear() {
  clearProgress()
  confirm.value = false
}
</script>
<template>
  <div class="view wrap narrow">
    <RouterLink to="/dashboard" class="back">
      <ArrowLeft />
      成长记录
    </RouterLink>
    <div class="page-title">
      <div>
        <h1>安全档案</h1>
        <p class="lead">选择你关心的场景，首页和练习建议会优先展示它们。</p>
      </div>
      <RouterLink v-if="!account" to="/login?redirect=/profile" class="btn ghost">
        <UserRound :size="17" />
        登录本机账号
      </RouterLink>
    </div>
    <form class="panel pad stack" @submit.prevent="save">
      <div class="pair">
        <label class="field">
          昵称
          <input
            class="control"
            maxlength="16"
            v-model="form.nickname"
            :placeholder="account?.nickname || '同学'"
          />
        </label>
        <label class="field">
          当前身份
          <select class="control" v-model="form.role">
            <option
              v-for="item in ['本科生', '研究生', '高职高专学生', '应届毕业生', '教师或辅导员', '其他']"
              :key="item"
            >
              {{ item }}
            </option>
          </select>
        </label>
      </div>
      <div>
        <h2 class="block-title">
          <Heart />
          关注场景
          <span class="fine">{{ form.interests.length }} / 4</span>
        </h2>
        <div class="choices">
          <button
            v-for="id in topicIDs"
            :key="id"
            type="button"
            class="chip"
            :aria-pressed="form.interests.includes(id)"
            @click="toggle(id)"
          >
            <Check v-if="form.interests.includes(id)" />
            {{ themes[id].title }}
          </button>
        </div>
      </div>
      <div>
        <h2 class="block-title">
          <LockKeyhole />
          本机隐私
        </h2>
        <label class="checkbox">
          <input type="checkbox" v-model="form.save" />
          默认保存处理后的检测报告
        </label>
        <p class="fine mt">
          关闭后，新报告离开页面即失效，已保存的报告不受影响。截图仅在本机识别，报告会包含处理后的消息文字。请勿输入真实密码、验证码和个人身份信息。
        </p>
      </div>
      <div class="flex-between">
        <p class="fine">{{ account?.name || '当前为访客身份' }}</p>
        <button class="btn" type="submit">
          <Check :size="17" />
          保存设置
        </button>
      </div>
    </form>
    <div class="panel pad mt clean flex-between">
      <div>
        <h2>清空我的记录</h2>
        <p class="fine">仅清除当前身份保存在此浏览器的数据，保留账号和安全档案。</p>
      </div>
      <button class="link danger-text" @click="confirm = true">
        <Trash2 />
        清空记录
      </button>
    </div>
    <Dialog v-if="confirm" title="确认清空本机记录？" @close="confirm = false">
      <p class="subtle mb">
        当前身份的地图进度、检测报告、挑战、演练、来电复盘、短课进度和收藏将全部删除，无法恢复。
      </p>
      <div class="actions">
        <button class="btn warn" @click="confirmClear">确认清空</button>
        <button class="btn ghost" @click="confirm = false">取消</button>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}
.stack {
  gap: 32px;
}
.block-title .fine {
  font-weight: 450;
}
.clean h2 {
  font-size: 17px;
  margin-bottom: 5px;
}
.clean button {
  flex: none;
}
.clean {
  gap: 20px;
}
.choices {
  gap: 12px;
}
.flex-between .fine {
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .pair {
    grid-template-columns: 1fr;
  }
  .stack {
    gap: 24px;
  }
  .choices {
    gap: 8px;
  }
  .clean {
    align-items: start;
    flex-direction: column;
  }
}
</style>
