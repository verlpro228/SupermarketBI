<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { changeMyPassword, updateMyProfile } from '@/api/auth'
import { ROLE_LABEL } from '@/constants'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const roleLabel = computed(() => ROLE_LABEL[userStore.user?.role ?? ''] ?? '')

/* ---------- 个人资料 ---------- */
const profileForm = reactive({
  real_name: userStore.user?.real_name || '',
  signature: userStore.user?.signature || '',
})
const saving = ref(false)

async function saveProfile() {
  const realName = profileForm.real_name.trim()
  if (!realName) {
    ElMessage.warning('姓名不能为空')
    return
  }

  saving.value = true
  try {
    await updateMyProfile({ real_name: realName, signature: profileForm.signature.trim() })
    await userStore.loadProfile()
    ElMessage.success('资料已保存')
  } finally {
    saving.value = false
  }
}

/* ---------- 修改密码 ---------- */
const pwdForm = reactive({ old_password: '', new_password: '', confirm_password: '' })
const pwdLoading = ref(false)

async function submitPwd() {
  if (!pwdForm.old_password || !pwdForm.new_password) {
    ElMessage.warning('请填写完整')
    return
  }
  if (pwdForm.new_password.length < 6) {
    ElMessage.warning('新密码至少 6 位')
    return
  }
  if (pwdForm.new_password !== pwdForm.confirm_password) {
    ElMessage.warning('两次输入的新密码不一致')
    return
  }

  pwdLoading.value = true
  try {
    await changeMyPassword({
      old_password: pwdForm.old_password,
      new_password: pwdForm.new_password,
    })
    ElMessage.success('密码修改成功，请重新登录')
    userStore.logout()
    router.push('/login')
  } finally {
    pwdLoading.value = false
  }
}
</script>

<template>
  <div class="account-page">
    <el-row :gutter="16">
      <el-col :xs="24" :md="15">
        <div class="page-card">
          <div class="card-head">
            <div class="card-title">个人资料</div>
            <div class="card-desc">修改姓名和个性签名，保存后显示在系统顶部</div>
          </div>

          <el-form label-width="88px" class="account-form" @submit.prevent>
            <el-form-item label="登录账号">
              <el-input :model-value="userStore.user?.username" disabled />
            </el-form-item>
            <el-form-item label="角色">
              <el-input :model-value="roleLabel" disabled />
            </el-form-item>
            <el-form-item label="姓名">
              <el-input
                v-model="profileForm.real_name"
                maxlength="50"
                show-word-limit
                placeholder="请输入姓名"
              />
            </el-form-item>
            <el-form-item label="个性签名">
              <el-input
                v-model="profileForm.signature"
                maxlength="50"
                show-word-limit
                placeholder="一句话介绍自己，显示在问候语下方"
              />
            </el-form-item>
          </el-form>

          <div class="card-actions">
            <el-button type="primary" :loading="saving" @click="saveProfile">保存资料</el-button>
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :md="9">
        <div class="page-card">
          <div class="card-head">
            <div class="card-title">修改密码</div>
            <div class="card-desc">修改成功后需要使用新密码重新登录</div>
          </div>

          <el-form label-width="88px" class="account-form" @submit.prevent>
            <el-form-item label="原密码">
              <el-input
                v-model="pwdForm.old_password"
                type="password"
                show-password
                autocomplete="current-password"
              />
            </el-form-item>
            <el-form-item label="新密码">
              <el-input
                v-model="pwdForm.new_password"
                type="password"
                show-password
                autocomplete="new-password"
                placeholder="至少 6 位"
              />
            </el-form-item>
            <el-form-item label="确认密码">
              <el-input
                v-model="pwdForm.confirm_password"
                type="password"
                show-password
                autocomplete="new-password"
                @keyup.enter="submitPwd"
              />
            </el-form-item>
          </el-form>

          <div class="card-actions">
            <el-button type="primary" :loading="pwdLoading" @click="submitPwd">
              确认修改
            </el-button>
          </div>
        </div>
      </el-col>
    </el-row>

    <p class="page-note">
      <template v-if="userStore.isAdmin">
        账号管理只涉及你自己的登录信息。新增系统账号、分配角色权限请前往
        <router-link to="/users">用户管理</router-link>。
      </template>
      <template v-else> 账号管理只涉及你自己的登录信息，系统账号与权限由管理员分配。 </template>
    </p>
  </div>
</template>

<style scoped lang="scss">
.page-card {
  height: 100%;
  padding: 22px 24px;
}

.card-head {
  margin-bottom: 20px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #111827;
}

.card-desc {
  margin-top: 6px;
  font-size: 13px;
  color: #8a94a6;
}

.account-form {
  max-width: 420px;

  :deep(.el-form-item) {
    margin-bottom: 18px;
  }
}

.card-actions {
  max-width: 420px;
  padding-top: 4px;

  .el-button {
    min-width: 112px;
  }
}

.page-note {
  margin: 16px 2px 0;
  font-size: 13px;
  color: #8a94a6;

  a {
    color: #2b50d8;
    font-weight: 500;

    &:hover {
      text-decoration: underline;
    }
  }
}

@media (max-width: 991px) {
  .page-card {
    height: auto;
    margin-bottom: 16px;
  }
}
</style>
