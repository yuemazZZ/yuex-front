<template>
  <AuthShell title="欢迎回来" subtitle="登录 Axdxa 用户端，继续你的工作">
    <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="auth-form" @submit.prevent>
      <el-form-item prop="username">
        <el-input
          v-model="loginForm.username"
          type="text"
          size="large"
          auto-complete="off"
          placeholder="用户名 / 手机号"
          @keyup.enter="handleLogin"
        >
          <template #prefix><el-icon><User /></el-icon></template>
        </el-input>
      </el-form-item>

      <el-form-item prop="password">
        <el-input
          v-model="loginForm.password"
          type="password"
          size="large"
          show-password
          auto-complete="off"
          placeholder="密码"
          @keyup.enter="handleLogin"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </el-form-item>

      <el-form-item v-if="captchaEnabled" prop="code">
        <div class="captcha-row">
          <el-input
            v-model="loginForm.code"
            size="large"
            auto-complete="off"
            placeholder="验证码"
            @keyup.enter="handleLogin"
          >
            <template #prefix><el-icon><Picture /></el-icon></template>
          </el-input>
          <button type="button" class="captcha-box" aria-label="刷新验证码" @click="getCode">
            <img :src="codeUrl" alt="验证码" />
          </button>
        </div>
      </el-form-item>

      <div class="form-meta">
        <el-checkbox v-model="loginForm.rememberMe">记住我</el-checkbox>
        <span class="meta-hint">忘记密码请联系管理员</span>
      </div>

      <el-button class="submit-btn" :loading="loading" size="large" type="primary" @click.prevent="handleLogin">
        {{ loading ? '登录中…' : '登 录' }}
      </el-button>
    </el-form>

    <template #footer>
      <p v-if="registerEnabled === true" class="auth-switch">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </p>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import AuthShell from '@/components/AuthShell.vue';
import {getCodeImg} from '@/api/login';
import {useUserStore} from '@/stores/modules/user';
import {isRegisterEnabled} from '@/utils/register';
import type {LoginData} from '@/api/types';
import {Lock, Picture, User} from '@element-plus/icons-vue';

const userStore = useUserStore();
const router = useRouter();
const route = useRoute();

const loginForm = ref<LoginData>({
  username: '',
  password: '',
  code: '',
  uuid: '',
  clientId: import.meta.env.VITE_APP_CLIENT_ID,
  grantType: 'password'
} as LoginData);

const loginRules = {
  username: [{required: true, trigger: 'blur', message: '请输入用户名'}],
  password: [{required: true, trigger: 'blur', message: '请输入密码'}],
  code: [{required: true, trigger: 'change', message: '请输入验证码'}]
};

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
/** 是否开放注册（系统参数 sys.account.registerUser） */
const registerEnabled = ref<boolean | null>(null);
const loginRef = ref<ElFormInstance>();
const redirect = ref('/');

watch(
  () => route.query,
  (query) => {
    const q = query as Record<string, string>;
    redirect.value = (q.redirect && decodeURIComponent(q.redirect)) || '/';
  },
  {immediate: true}
);

/**
 * 处理登录
 */
const handleLogin = () => {
  loginRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    loading.value = true;
    try {
      await userStore.login(loginForm.value);
      await router.push(redirect.value);
    } catch {
      loading.value = false;
      if (captchaEnabled.value) {
        await getCode();
      }
    }
  });
};

/**
 * 获取图形验证码
 */
const getCode = async () => {
  const res = await getCodeImg();
  const data = res?.data;
  if (!data) return;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    loginForm.value.code = '';
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    loginForm.value.uuid = data.uuid;
  }
};

onMounted(() => {
  getCode();
  // 注册入口跟随系统参数，关闭时隐藏「立即注册」
  isRegisterEnabled().then((enabled) => {
    registerEnabled.value = enabled;
  });
});
</script>

<style lang="scss" scoped>
.auth-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item:last-child) {
    margin-bottom: 0;
  }
}

.captcha-row {
  display: flex;
  gap: 10px;
  width: 100%;

  .el-input {
    flex: 1;
    min-width: 0;
  }
}

.captcha-box {
  flex: none;
  width: 116px;
  height: 44px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface-2);
  cursor: pointer;
  transition: border-color var(--dur) var(--ease);

  &:hover {
    border-color: var(--brand-200);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.form-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 2px 0 22px;

  :deep(.el-checkbox__label) {
    color: var(--text-2);
    font-size: var(--text-sm);
  }
}

.meta-hint {
  color: var(--faint);
  font-size: var(--text-xs);
}

.submit-btn {
  width: 100%;
}

.auth-switch {
  margin-top: 24px;
  color: var(--muted);
  font-size: var(--text-sm);
  text-align: center;

  a {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    color: var(--brand-600);
    font-weight: 600;
    transition: color var(--dur) var(--ease);

    &:hover {
      color: var(--brand-700);
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
}
</style>
