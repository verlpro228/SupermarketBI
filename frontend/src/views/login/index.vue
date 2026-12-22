<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BrandLogo from '@/components/common/BrandLogo.vue'
import { APP_NAME_SHORT, APP_SUBTITLE } from '@/constants'
import { useUserStore } from '@/stores/user'

import { useLoginMotion } from './useLoginMotion'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const pageRef = ref<HTMLElement>()
const { shake, leave } = useLoginMotion(pageRef)

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

const features = [
  { icon: 'Box', title: '批次追溯', desc: '先进先出，变动可查' },
  { icon: 'AlarmClock', title: '临期预警', desc: '三档提醒，处理留痕' },
  { icon: 'TrendCharts', title: '数据可视', desc: '看板与趋势分析' },
]

async function handleLogin() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    try {
      await userStore.login(form.username, form.password)
    } catch {
      // 错误提示由请求层统一弹出，这里只补动效反馈
      shake()
      return
    }

    await leave()
    ElMessage.success('登录成功')

    const redirect = route.query.redirect as string | undefined
    if (redirect) {
      router.replace(redirect)
    } else {
      router.replace(userStore.isAdmin ? '/dashboard' : '/stock')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div ref="pageRef" class="login-page">
    <!-- 背景光斑 -->
    <div class="bg-decor" aria-hidden="true">
      <span class="blob blob-a"></span>
      <span class="blob blob-b"></span>
      <span class="blob blob-c"></span>
    </div>

    <div class="login-shell">
      <!-- 左侧图片区 -->
      <section class="visual-panel">
        <div class="visual-bg"></div>

        <div class="visual-content">
          <span class="brand-badge">
            <BrandLogo :size="30" />
          </span>

          <h1>{{ APP_NAME_SHORT }}</h1>
          <p class="visual-sub">{{ APP_SUBTITLE }}</p>

          <ul class="visual-list">
            <li v-for="item in features" :key="item.title">
              <span class="item-icon">
                <el-icon :size="15"><component :is="item.icon" /></el-icon>
              </span>
              <span class="item-text">
                <strong>{{ item.title }}</strong>
                <em>{{ item.desc }}</em>
              </span>
            </li>
          </ul>
        </div>

        <div class="visual-foot">库存、临期、出入库一体化管理</div>
      </section>

      <!-- 右侧表单区 -->
      <section class="form-panel">
        <div class="form-inner">
          <header class="form-head">
            <h2>账号登录</h2>
            <p>请使用系统分配的账号登录</p>
          </header>

          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            class="login-form"
            @keyup.enter="handleLogin"
          >
            <div class="field">
              <label class="field-label">账号</label>
              <el-form-item prop="username">
                <el-input
                  v-model="form.username"
                  placeholder="请输入账号"
                  :prefix-icon="'User'"
                  clearable
                />
              </el-form-item>
            </div>

            <div class="field">
              <label class="field-label">密码</label>
              <el-form-item prop="password">
                <el-input
                  v-model="form.password"
                  type="password"
                  placeholder="请输入密码"
                  :prefix-icon="'Lock'"
                  show-password
                />
              </el-form-item>
            </div>

            <el-button type="primary" class="submit-btn" :loading="loading" @click="handleLogin">
              登 录
            </el-button>
          </el-form>

          <footer class="form-foot">
            <span>登录即表示您已阅读并同意系统使用规范与数据安全要求</span>
          </footer>
        </div>
      </section>

      <!-- 入场后扫过卡片表面的高光 -->
      <span class="shell-shine" aria-hidden="true"></span>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* ---------- 页面与背景 ---------- */
.login-page {
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  overflow: hidden;
  background: #edf1fa;
}

.bg-decor {
  position: absolute;
  inset: -48px;
  pointer-events: none;
}

/* 动态波浪渐变：宽扁的蓝色色带从右上角向右下角层层起伏流动 */
.bg-decor::before,
.bg-decor::after {
  content: '';
  position: absolute;
  inset: -20%;
  will-change: transform;
}

.bg-decor::before {
  background:
    radial-gradient(ellipse 76% 28% at 84% 4%, rgba(94, 134, 246, 0) 36%, rgba(94, 134, 246, 0.34) 56%, rgba(94, 134, 246, 0) 76%),
    radial-gradient(ellipse 82% 30% at 64% 44%, rgba(126, 164, 250, 0) 36%, rgba(126, 164, 250, 0.3) 56%, rgba(126, 164, 250, 0) 76%),
    radial-gradient(ellipse 84% 32% at 88% 82%, rgba(150, 190, 255, 0) 34%, rgba(150, 190, 255, 0.36) 55%, rgba(150, 190, 255, 0) 76%),
    radial-gradient(ellipse 62% 24% at 38% 98%, rgba(255, 214, 166, 0) 36%, rgba(255, 214, 166, 0.3) 56%, rgba(255, 214, 166, 0) 76%);
  animation: bg-wave-primary 14s ease-in-out infinite;
}

.bg-decor::after {
  background:
    radial-gradient(ellipse 66% 24% at 96% 26%, rgba(84, 124, 240, 0) 36%, rgba(84, 124, 240, 0.24) 56%, rgba(84, 124, 240, 0) 76%),
    radial-gradient(ellipse 72% 28% at 72% 62%, rgba(166, 192, 255, 0) 36%, rgba(166, 192, 255, 0.3) 56%, rgba(166, 192, 255, 0) 76%),
    radial-gradient(ellipse 50% 20% at 58% 92%, rgba(255, 226, 188, 0) 36%, rgba(255, 226, 188, 0.22) 56%, rgba(255, 226, 188, 0) 76%);
  animation: bg-wave-secondary 19s ease-in-out infinite;
}

@keyframes bg-wave-primary {
  0%,
  100% {
    transform: translate3d(0, -11%, 0) rotate(-2deg) scale(1.04);
  }
  33% {
    transform: translate3d(-4%, 3%, 0) rotate(3deg) scale(1.08);
  }
  66% {
    transform: translate3d(3%, 12%, 0) rotate(-3deg) scale(1.02);
  }
}

@keyframes bg-wave-secondary {
  0%,
  100% {
    transform: translate3d(3%, -12%, 0) rotate(3deg) scale(1.06);
  }
  50% {
    transform: translate3d(-4%, 11%, 0) rotate(-3deg) scale(1);
  }
}

/* 系统开启「减少动态效果」时停止波浪动画 */
@media (prefers-reduced-motion: reduce) {
  .bg-decor::before,
  .bg-decor::after {
    animation: none;
  }
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(72px);
  opacity: 0.35;
}

.blob-a {
  width: 540px;
  height: 540px;
  left: -140px;
  top: -160px;
  background: #9db4f5;
}

.blob-b {
  width: 480px;
  height: 480px;
  right: -120px;
  bottom: -180px;
  background: #b7d8ff;
}

.blob-c {
  width: 320px;
  height: 320px;
  left: 48%;
  bottom: -140px;
  background: #ffe0b8;
  opacity: 0.25;
}

/* ---------- 整体卡片（毛玻璃） ---------- */
.login-shell {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 42% 58%;
  width: min(940px, 100%);
  height: min(600px, 92vh);
  border-radius: 28px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.82);

  /* 玻璃高光描边 + 越往外越柔和的多层弥散阴影，与背景自然过渡 */
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 1px 0 0 rgba(255, 255, 255, 0.5),
    0 4px 18px rgba(29, 41, 88, 0.05),
    0 24px 56px -14px rgba(43, 80, 216, 0.16),
    0 52px 104px -28px rgba(29, 41, 88, 0.22);
  transition: box-shadow 0.25s ease;

  /* 登录失败时的红色描边 */
  &.is-error {
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.95),
      0 0 0 4px rgba(239, 83, 80, 0.22),
      0 24px 56px -14px rgba(43, 80, 216, 0.16);
  }
}

.shell-shine {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 3;
  width: 34%;
  opacity: 0;
  pointer-events: none;
  background: linear-gradient(100deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%);
  transform: skewX(-18deg);
}

/* ---------- 左侧图片区 ---------- */
.visual-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 42px 38px 34px;
  overflow: hidden;
  color: #fff;
}

.visual-bg {
  position: absolute;
  inset: 0;
  background: url('/images/login-bg.jpg') center / cover no-repeat;
  filter: brightness(0.88) saturate(0.96);
}

.visual-bg::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    165deg,
    rgba(8, 18, 34, 0.36) 0%,
    rgba(8, 18, 34, 0.34) 42%,
    rgba(8, 18, 34, 0.3) 62%,
    rgba(8, 18, 34, 0.46) 100%
  );
}

.visual-content {
  position: relative;
  z-index: 1;
}

.brand-badge {
  width: 44px;
  height: 44px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #2b50d8;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 8px 20px rgba(8, 18, 34, 0.24);
  margin-bottom: 22px;
}

.visual-content h1 {
  margin: 0 0 8px;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #fff;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.6);
}

.visual-sub {
  margin: 0 0 26px;
  font-size: 13.5px;
  color: rgba(255, 255, 255, 0.96);
  letter-spacing: 0.5px;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.65);
}

.visual-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;

  li {
    display: flex;
    align-items: center;
    gap: 11px;
  }
}

.item-icon {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #2b50d8;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 4px 12px rgba(8, 18, 34, 0.2);
}

.item-text {
  display: flex;
  align-items: baseline;
  gap: 8px;

  strong {
    font-size: 13.5px;
    font-weight: 600;
    color: #fff;
    text-shadow: 0 1px 5px rgba(0, 0, 0, 0.65);
  }

  em {
    font-style: normal;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.92);
    text-shadow: 0 1px 5px rgba(0, 0, 0, 0.65);
  }
}

.visual-foot {
  position: relative;
  z-index: 1;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.82);
  letter-spacing: 0.5px;
  text-shadow: 0 1px 5px rgba(0, 0, 0, 0.65);
}

/* ---------- 右侧表单区 ---------- */
.form-panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 48px 60px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.12) 100%);

  /* 右上角装饰环 */
  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
  }

  &::before {
    width: 220px;
    height: 220px;
    top: -84px;
    right: -70px;
    border: 1px solid #e9eefb;
  }

  &::after {
    width: 132px;
    height: 132px;
    top: -40px;
    right: -26px;
    border: 1px solid #eef2fd;
  }
}

.form-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 340px;
}

.form-head {
  margin-bottom: 30px;

  h2 {
    margin: 0 0 8px;
    font-size: 26px;
    font-weight: 700;
    color: #16233a;
    letter-spacing: 0.5px;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: #8b98ac;
  }
}

.field {
  margin-bottom: 18px;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  color: #57667e;
  font-weight: 500;
  transition: color 0.2s ease;
}

/* 输入框获得焦点时，上方标签同步变为主题色 */
.field:focus-within .field-label {
  color: #2b50d8;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.login-form :deep(.el-input__wrapper) {
  height: 48px;
  border-radius: 36px;
  background: #fff;
  box-shadow: 0 0 0 1px #dfe6f0 inset;
  padding: 0 16px;
  transition: box-shadow 0.2s ease;
}

.login-form :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #c7d4e6 inset;
}

.login-form :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  box-shadow:
    0 0 0 1.5px #2b50d8 inset,
    0 6px 16px rgba(43, 80, 216, 0.12);
}

.login-form :deep(.el-input__inner::placeholder) {
  color: #aab5c7;
}

.submit-btn {
  width: 100%;
  height: 48px;
  margin-top: 12px;
  font-size: 15px;
  letter-spacing: 4px;
  border-radius: 36px;
  background: linear-gradient(135deg, #3d66e6, #2240ad);
  border: none;
  box-shadow: 0 10px 24px rgba(43, 80, 216, 0.3);
  transition:
    background 0.2s ease,
    transform 0.12s ease,
    box-shadow 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, #4a72ea, #2a4cc4);
    box-shadow: 0 12px 28px rgba(43, 80, 216, 0.36);
  }

  &:active {
    transform: scale(0.985);
  }
}

.form-foot {
  margin-top: 30px;
  text-align: center;

  span {
    font-size: 12px;
    color: #a3aebe;
  }
}

/* ---------- 响应式 ---------- */
@media (max-width: 860px) {
  .login-shell {
    grid-template-columns: 1fr;
    height: auto;
    max-height: 96vh;
  }

  .visual-panel {
    display: none;
  }

  .form-panel {
    padding: 40px 32px;
  }
}
</style>
