<template>
  <div class="register">
    <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="register-form">
      <h3 class="title">用户注册</h3>
      <el-form-item prop="phonenumber">
        <el-input
          v-model="registerForm.phonenumber"
          type="text"
          size="large"
          auto-complete="off"
          placeholder="请输入手机号"
          @keyup.enter="handleRegister"
        >
          <template #prefix><el-icon><Iphone /></el-icon></template>
        </el-input>
      </el-form-item>
      <el-form-item prop="password">
        <el-input
          v-model="registerForm.password"
          type="password"
          size="large"
          auto-complete="off"
          placeholder="请输入密码"
          @keyup.enter="handleRegister"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </el-form-item>
      <el-form-item prop="confirmPassword">
        <el-input
          v-model="registerForm.confirmPassword"
          type="password"
          size="large"
          auto-complete="off"
          placeholder="请确认密码"
          @keyup.enter="handleRegister"
        >
          <template #prefix><el-icon><Lock /></el-icon></template>
        </el-input>
      </el-form-item>
      <el-form-item v-if="captchaEnabled" prop="code">
        <el-input
          v-model="registerForm.code"
          size="large"
          auto-complete="off"
          placeholder="请输入验证码"
          style="width: 63%"
          @keyup.enter="handleRegister"
        >
          <template #prefix><el-icon><Picture /></el-icon></template>
        </el-input>
        <div class="register-code">
          <img :src="codeUrl" class="register-code-img" @click="getCode" alt="验证码" />
        </div>
      </el-form-item>
      <el-form-item style="width: 100%">
        <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handleRegister">
          <span v-if="!loading">注 册</span>
          <span v-else>注册中...</span>
        </el-button>
        <div style="float: right; margin-top: 12px">
          <router-link class="link-type" to="/login">已有账号？立即登录</router-link>
        </div>
      </el-form-item>
    </el-form>
    <div class="el-register-footer">
      <span>Copyright © 2024-2026 YueX All Rights Reserved.</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {getCodeImg, register} from '@/api/login';
import type {RegisterForm} from '@/api/types';
import {Iphone, Lock, Picture} from '@element-plus/icons-vue';

const router = useRouter();

const registerForm = ref<RegisterForm>({
  phonenumber: '',
  password: '',
  confirmPassword: '',
  code: '',
  uuid: ''
});

/** 确认密码校验 */
const equalToPassword = (_rule: any, value: string, callback: any) => {
  if (registerForm.value.password !== value) {
    callback(new Error('两次输入的密码不一致'));
  } else {
    callback();
  }
};

const registerRules = {
  phonenumber: [
    {required: true, trigger: 'blur', message: '请输入手机号'},
    {pattern: /^1[3456789][0-9]\d{8}$/, message: '请输入正确的手机号', trigger: 'blur'}
  ],
  password: [
    {required: true, trigger: 'blur', message: '请输入密码'},
    {min: 5, max: 20, message: '密码长度为 5-20 个字符', trigger: 'blur'},
    {pattern: /^[^<>"'|\\]+$/, message: '密码不能包含 < > " \' \\ | 字符', trigger: 'blur'}
  ],
  confirmPassword: [
    {required: true, trigger: 'blur', message: '请确认密码'},
    {required: true, validator: equalToPassword, trigger: 'blur'}
  ],
  code: [{required: true, trigger: 'change', message: '请输入验证码'}]
};

const codeUrl = ref('');
const loading = ref(false);
const captchaEnabled = ref(true);
const registerRef = ref<ElFormInstance>();

/**
 * 处理注册
 */
const handleRegister = () => {
  registerRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    loading.value = true;
    try {
      await register(registerForm.value);
      await ElMessageBox.alert(
        `<span style="color: #67c23a; font-weight: bold;">注册成功！</span> 手机号：<b>${registerForm.value.phonenumber}</b>`,
        '注册成功',
        {dangerouslyUseHTMLString: true, type: 'success', confirmButtonText: '前往登录'}
      );
      await router.push('/login');
    } catch {
      loading.value = false;
      if (captchaEnabled.value) {
        getCode();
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
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    registerForm.value.uuid = data.uuid;
  }
};

onMounted(() => {
  getCode();
});
</script>

<style lang="scss" scoped>
.register {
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
}

.register-form {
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
}

.register-code {
  width: calc(37% - 10px);
  height: 44px;
  float: right;
  margin-left: 10px;
  border-radius: 6px;
  overflow: hidden;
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

.el-register-footer {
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
