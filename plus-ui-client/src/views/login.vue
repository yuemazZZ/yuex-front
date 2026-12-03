<template>
  <div class="login">
    <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
      <h3 class="title">{{ title }}</h3>
      <el-form-item prop="username">
        <el-input
          v-model="loginForm.username"
          type="text"
          size="large"
          auto-complete="off"
          placeholder="请输入用户名/手机号"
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
          auto-complete="off"
          placeholder="请输入密码"
          @keyup.enter="handleLogin"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </el-form-item>
      <el-form-item v-if="captchaEnabled" prop="code">
        <el-input
          v-model="loginForm.code"
          size="large"
          auto-complete="off"
          placeholder="请输入验证码"
          style="width: 63%"
          @keyup.enter="handleLogin"
        >
          <template #prefix><el-icon><Picture /></el-icon></template>
        </el-input>
        <div class="login-code">
          <img :src="codeUrl" class="login-code-img" @click="getCode" alt="验证码" />
        </div>
      </el-form-item>
      <el-form-item style="width: 100%">
        <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handleLogin">
          <span v-if="!loading">登 录</span>
          <span v-else>登录中...</span>
        </el-button>
        <div style="float: right; margin-top: 12px">
          <router-link class="link-type" to="/register">还没有账号？立即注册</router-link>
        </div>
      </el-form-item>
    </el-form>
    <div class="el-login-footer">
      <span>Copyright © 2024-2026 YueX All Rights Reserved.</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {getCodeImg} from '@/api/login';
import {useUserStore} from '@/stores/modules/user';
import type {LoginData} from '@/api/types';
import {Lock, Picture, User} from '@element-plus/icons-vue';

const title = import.meta.env.VITE_APP_TITLE;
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
  const {data} = res;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    loginForm.value.code = '';
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    loginForm.value.uuid = data.uuid;
  }
};

onMounted(() => {
  getCode();
});
</script>

<style lang="scss" scoped>
.login {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.title {
  margin: 0 auto 30px auto;
  text-align: center;
  color: #333;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.login-form {
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.95);
  width: 420px;
  max-width: 90vw;
  padding: 40px 30px 20px 30px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);

  :deep(.el-input) {
    height: 44px;
    input {
      height: 44px;
    }
  }

  :deep(.el-input__wrapper) {
    background-color: rgba(255, 255, 255, 0.9);
  }
}

.login-code {
  width: calc(37% - 10px);
  height: 44px;
  float: right;
  margin-left: 10px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid var(--el-border-color-light);

  img {
    cursor: pointer;
    display: block;
    width: 100%;
    height: 44px;
    object-fit: cover;
  }
}

.link-type {
  color: var(--el-color-primary);
  font-size: 13px;
  text-decoration: none;
  &:hover {
    text-decoration: underline;
  }
}

.el-login-footer {
  height: 40px;
  line-height: 40px;
  position: fixed;
  bottom: 0;
  width: 100%;
  text-align: center;
  color: rgba(255, 255, 255, 0.75);
  font-family: Arial, serif;
  font-size: 12px;
  letter-spacing: 1px;
}
</style>
