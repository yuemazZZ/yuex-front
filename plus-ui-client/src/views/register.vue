<template>
  <AuthShell :title="pageTitle" :subtitle="pageSubtitle">
    <el-skeleton v-if="registerEnabled === null" class="register-skeleton" :rows="4" animated />

    <template v-else-if="registerEnabled">
      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" class="auth-form" @submit.prevent>
        <el-form-item prop="phonenumber">
          <el-input
            v-model="registerForm.phonenumber"
            type="text"
            size="large"
            auto-complete="off"
            placeholder="手机号"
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
            show-password
            auto-complete="off"
            placeholder="密码（5-20 位）"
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
            show-password
            auto-complete="off"
            placeholder="确认密码"
            @keyup.enter="handleRegister"
          >
            <template #prefix><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>

        <el-form-item v-if="captchaEnabled" prop="code">
          <div class="captcha-row">
            <el-input
              v-model="registerForm.code"
              size="large"
              auto-complete="off"
              placeholder="验证码"
              @keyup.enter="handleRegister"
            >
              <template #prefix><el-icon><Picture /></el-icon></template>
            </el-input>
            <button type="button" class="captcha-box" aria-label="刷新验证码" @click="getCode">
              <img :src="codeUrl" alt="验证码" />
            </button>
          </div>
        </el-form-item>

        <el-button class="submit-btn" :loading="loading" size="large" type="primary" @click.prevent="handleRegister">
          {{ loading ? '注册中…' : '注 册' }}
        </el-button>
      </el-form>
    </template>

    <!-- 系统参数 sys.account.registerUser = false：注册入口关闭 -->
    <div v-else class="register-closed">
      <span class="closed-icon"><el-icon :size="22"><Lock /></el-icon></span>
      <h3>需要开通账号？</h3>
      <p>请联系系统管理员开通账号，或使用已有账号登录后访问。</p>
      <el-button type="primary" size="large" class="closed-btn" @click="router.push('/login')">返回登录</el-button>
    </div>

    <template #footer>
      <p class="auth-switch">已有账号？<router-link to="/login">立即登录</router-link></p>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import AuthShell from '@/components/AuthShell.vue';
import {getCodeImg, register} from '@/api/login';
import {isRegisterEnabled} from '@/utils/register';
import type {RegisterForm} from '@/api/types';
import {Iphone, Lock, Picture} from '@element-plus/icons-vue';

const router = useRouter();

/** 注册开关：null 查询中，false 关闭，true 开放 */
const registerEnabled = ref<boolean | null>(null);

/** 卡片标题 / 说明随注册开关变化 */
const pageTitle = computed(() => (registerEnabled.value === false ? '暂未开放注册' : '创建账号'));
const pageSubtitle = computed(() =>
  registerEnabled.value === false ? '管理员尚未开启账号注册功能' : '注册 Axdxa 用户端，开启你的服务'
);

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
        `<span style="color: var(--brand-600); font-weight: 600;">注册成功！</span> 手机号：<b>${registerForm.value.phonenumber}</b>`,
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
  const data = res?.data;
  if (!data) return;
  captchaEnabled.value = data.captchaEnabled === undefined ? true : data.captchaEnabled;
  if (captchaEnabled.value) {
    codeUrl.value = 'data:image/gif;base64,' + data.img;
    registerForm.value.uuid = data.uuid;
  }
};

onMounted(async () => {
  // 每次进入注册页都重新查询，避免管理员中途开启/关闭后状态不同步
  const enabled = await isRegisterEnabled(true);
  registerEnabled.value = enabled;
  if (enabled) {
    getCode();
  }
});
</script>

<style lang="scss" scoped>
.auth-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item:last-of-type) {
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

.submit-btn {
  width: 100%;
  margin-top: 6px;
}

/* ---------- 未开放注册 ---------- */
.register-skeleton {
  padding: 4px 0 8px;
}

.register-closed {
  padding: 4px 0 2px;
  text-align: center;

  .closed-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    margin: 0 auto 16px;
    border-radius: 14px;
    background: var(--brand-50);
    color: var(--brand-600);
  }

  h3 {
    color: var(--text);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  p {
    margin-top: 8px;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.75;
  }

  .closed-btn {
    width: 100%;
    margin-top: 22px;
  }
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
