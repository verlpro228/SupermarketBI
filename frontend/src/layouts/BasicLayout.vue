<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { changeMyPassword } from '@/api/auth'
import { listExpiry } from '@/api/expiry'
import { APP_NAME_SHORT, ROLE_LABEL } from '@/constants'
import { filterMenuGroups } from '@/router/menu'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const collapsed = ref(false)

const menuGroups = computed(() => filterMenuGroups(userStore.user?.role ?? ''))
const activeMenu = computed(() => route.path)
const roleLabel = computed(() => ROLE_LABEL[userStore.user?.role ?? ''] ?? '')

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

/* 待处理临期批次数，显示在右上角铃铛角标上 */
const expiryCount = ref(0)

async function fetchExpiryCount() {
  try {
    const { data } = await listExpiry({ page: 1, page_size: 1 })
    expiryCount.value = data.total
  } catch {
    expiryCount.value = 0
  }
}

watch(() => route.path, fetchExpiryCount)
onMounted(fetchExpiryCount)

const pwdVisible = ref(false)
const pwdLoading = ref(false)
const pwdForm = reactive({ old_password: '', new_password: '', confirm_password: '' })

function openPwdDialog() {
  pwdForm.old_password = ''
  pwdForm.new_password = ''
  pwdForm.confirm_password = ''
  pwdVisible.value = true
}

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
    pwdVisible.value = false
    userStore.logout()
    router.push('/login')
  } finally {
    pwdLoading.value = false
  }
}

async function handleLogout() {
  await ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' })
  userStore.logout()
  ElMessage.success('已退出登录')
  router.push('/login')
}
</script>

<template>
  <div class="layout">
    <!-- 侧边栏 -->
    <aside class="aside" :class="{ 'is-collapsed': collapsed }">
      <div class="brand">
        <span class="brand-badge">
          <el-icon :size="19"><Shop /></el-icon>
        </span>
        <span v-show="!collapsed" class="brand-name">{{ APP_NAME_SHORT }}</span>
      </div>

      <el-scrollbar class="menu-scroll">
        <el-menu
          :default-active="activeMenu"
          :collapse="collapsed"
          :collapse-transition="false"
          router
          class="menu"
        >
          <el-menu-item-group
            v-for="(group, index) in menuGroups"
            :key="index"
            :title="collapsed ? '' : group.title"
          >
            <el-menu-item v-for="item in group.items" :key="item.path" :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.title }}</template>
            </el-menu-item>
          </el-menu-item-group>
        </el-menu>
      </el-scrollbar>

      <div class="aside-foot">
        <el-dropdown trigger="click" placement="top-start">
          <span class="user-entry">
            <el-avatar :size="32" src="/images/avatar.jpg" class="user-avatar" />
            <span v-show="!collapsed" class="user-name">{{ userStore.displayName }}</span>
            <el-icon v-show="!collapsed" class="user-arrow"><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item disabled>{{ roleLabel }}</el-dropdown-item>
              <el-dropdown-item @click="openPwdDialog">修改密码</el-dropdown-item>
              <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </aside>

    <!-- 内容区 -->
    <main class="main">
      <header class="content-head">
        <div class="head-left">
          <span class="collapse-btn" @click="collapsed = !collapsed">
            <el-icon :size="18">
              <Fold v-if="!collapsed" />
              <Expand v-else />
            </el-icon>
          </span>
          <h1 class="greeting">{{ greeting }}，{{ userStore.displayName }}</h1>
        </div>

        <el-tooltip content="临期清单" placement="bottom">
          <button class="icon-btn" type="button" @click="router.push('/expiry')">
            <el-badge :value="expiryCount" :hidden="expiryCount === 0" :max="99">
              <el-icon :size="18"><Bell /></el-icon>
            </el-badge>
          </button>
        </el-tooltip>
      </header>

      <div class="content-body">
        <router-view />
      </div>
    </main>
  </div>

  <el-dialog v-model="pwdVisible" title="修改密码" width="420px">
    <el-form label-width="88px">
      <el-form-item label="原密码">
        <el-input v-model="pwdForm.old_password" type="password" show-password />
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="pwdForm.new_password" type="password" show-password />
      </el-form-item>
      <el-form-item label="确认密码">
        <el-input v-model="pwdForm.confirm_password" type="password" show-password />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="pwdVisible = false">取消</el-button>
      <el-button type="primary" :loading="pwdLoading" @click="submitPwd">确定</el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.layout {
  height: 100%;
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #f2f4f8;
  box-sizing: border-box;
}

/* ---------- 侧边栏 ---------- */
.aside {
  flex: none;
  width: 222px;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
  transition: width 0.2s;

  &.is-collapsed {
    width: 72px;

    .brand {
      padding: 0;
      justify-content: center;
    }

    .user-entry {
      justify-content: center;
      padding: 6px;
    }
  }
}

.brand {
  height: 70px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
}

.brand-badge {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, #3d66e6, #1f3cb3);
  box-shadow: 0 8px 18px rgba(43, 80, 216, 0.28);
}

.brand-name {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #1e3a8a;
  white-space: nowrap;
}

.menu-scroll {
  flex: 1;
  min-height: 0;
}

.menu {
  border-right: none;
  padding-bottom: 8px;

  &:not(.el-menu--collapse) {
    width: 100%;
  }

  :deep(.el-menu-item) {
    height: 44px;
    line-height: 44px;
    margin: 3px 12px;
    border-radius: 11px;
    font-size: 14px;
    color: #4b5563;
  }

  :deep(.el-menu-item:hover) {
    background-color: #f3f5fd;
    color: #1e3a8a;
  }

  :deep(.el-menu-item.is-active) {
    background-color: #e9eefb;
    color: #1e3a8a;
    font-weight: 600;
  }

  :deep(.el-menu-item-group__title) {
    padding: 14px 0 6px 24px;
    font-size: 11.5px;
    letter-spacing: 0.5px;
    color: #a3adbf;
  }
}

.aside-foot {
  flex: none;
  padding: 10px 12px 14px;
  border-top: 1px solid #f0f2f6;
}

.user-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  cursor: pointer;
  outline: none;
  transition: background-color 0.15s;

  &:hover {
    background: #f4f6fa;
  }
}

.user-avatar {
  flex: none;
  border: 2px solid #fff;
  box-shadow: 0 2px 8px rgba(17, 24, 39, 0.16);
}

.user-avatar :deep(img) {
  object-fit: cover;
  object-position: center 45%;
}

.user-name {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-arrow {
  color: #9ca3af;
  font-size: 12px;
}

/* ---------- 内容区 ---------- */
.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 18px;
  overflow: hidden;
}

.content-head {
  height: 76px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
}

.head-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.collapse-btn {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  cursor: pointer;
  transition:
    background-color 0.15s,
    color 0.15s;

  &:hover {
    background: #f3f4f6;
    color: #1f2937;
  }
}

.greeting {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.icon-btn {
  flex: none;
  width: 42px;
  height: 42px;
  border: none;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 4px 14px rgba(17, 24, 39, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #374151;
  cursor: pointer;
  transition:
    box-shadow 0.15s,
    color 0.15s;

  &:hover {
    box-shadow: 0 6px 18px rgba(17, 24, 39, 0.16);
    color: #2b50d8;
  }
}

.content-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 28px 28px;
}
</style>
