<template>
  <AuthShell title="修改初始密码" subtitle="为了账号安全，请先设置新密码后再使用">
    <el-alert
      class="pwd-alert"
      type="warning"
      :closable="false"
      show-icon
      title="当前密码为系统初始密码，修改成功后即可正常使用。"
    />

    <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-position="top" class="pwd-form" @submit.prevent>
      <el-form-item label="旧密码" prop="oldPassword">
        <el-input
          v-model="pwdForm.oldPassword"
          type="password"
          size="large"
          show-password
          placeholder="请输入初始密码"
          @keyup.enter="submit"
        />
      </el-form-item>

      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="pwdForm.newPassword"
          type="password"
          size="large"
          show-password
          maxlength="20"
          placeholder="请输入新密码"
          @keyup.enter="submit"
        />
        <p class="pwd-hint">8~20 位，需包含大小写字母、数字和特殊字符（@$!%*?&）</p>
      </el-form-item>

      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="pwdForm.confirmPassword"
          type="password"
          size="large"
          show-password
          maxlength="20"
          placeholder="请再次输入新密码"
          @keyup.enter="submit"
        />
      </el-form-item>

      <el-button class="submit-btn" type="primary" size="large" :loading="submitting" @click="submit">
        确认修改
      </el-button>
    </el-form>

    <template #footer>
      <p class="auth-switch">
        暂不修改？
        <el-button link type="primary" :disabled="submitting" @click="handleLogout">退出登录</el-button>
      </p>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import AuthShell from '@/components/AuthShell.vue';
import {updateUserPwd} from '@/api/user';
import type {ResetPwdForm} from '@/api/types';
import {useUserStore} from '@/stores/modules/user';
import {removeToken} from '@/utils/auth';
import type {FormInstance, FormRules} from 'element-plus';

/** P1 强密码：8~20 位，含大写字母、小写字母、数字和特殊字符（@$!%*?&） */
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

/** 强密码校验失败提示文案 */
const PASSWORD_MESSAGE = '密码必须包含大写字母、小写字母、数字和特殊字符（@$!%*?&），长度8~20位';

const userStore = useUserStore();
const router = useRouter();

/** 修改密码表单 */
const pwdForm = ref<ResetPwdForm>({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

const pwdRef = ref<FormInstance>();
/** 是否正在提交 */
const submitting = ref(false);

/**
 * 确认密码一致性校验
 * @param value 确认密码输入值
 * @param callback 校验回调
 */
const equalToPassword = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (value !== pwdForm.value.newPassword) {
    callback(new Error('两次输入的密码不一致'));
  } else {
    callback();
  }
};

/** 修改密码校验规则 */
const pwdRules: FormRules = {
  oldPassword: [{required: true, message: '旧密码不能为空', trigger: 'blur'}],
  newPassword: [
    {required: true, message: '新密码不能为空', trigger: 'blur'},
    {pattern: PASSWORD_PATTERN, message: PASSWORD_MESSAGE, trigger: 'blur'}
  ],
  confirmPassword: [
    {required: true, message: '确认密码不能为空', trigger: 'blur'},
    {validator: equalToPassword, trigger: 'blur'}
  ]
};

/**
 * 提交修改密码
 */
const submit = () => {
  pwdRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    submitting.value = true;
    try {
      await updateUserPwd(pwdForm.value.oldPassword, pwdForm.value.newPassword);
      ElMessage.success('密码修改成功');
      // 后端已清除强制改密标记，本地同步置为 false 后回首页
      userStore.needChangePwd = false;
      await router.replace('/index');
    } catch {
      // 错误提示已由响应拦截器统一处理
    } finally {
      submitting.value = false;
    }
  });
};

/**
 * 退出登录（不修改密码时的兜底出口）
 */
const handleLogout = async () => {
  try {
    await userStore.logout();
  } catch {
    // 退出接口异常时兜底清理本地 token，避免无法回到登录页
    removeToken();
  } finally {
    await router.replace('/login');
  }
};
</script>

<style lang="scss" scoped>
.pwd-alert {
  margin-bottom: 22px;

  :deep(.el-alert__title) {
    color: #7c4a03;
    font-size: var(--text-sm);
  }
}

.pwd-form {
  :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  :deep(.el-form-item__label) {
    padding-bottom: 6px;
    font-size: var(--text-sm);
  }
}

.pwd-hint {
  margin-top: 6px;
  color: var(--faint);
  font-size: var(--text-xs);
  line-height: 1.6;
}

.submit-btn {
  width: 100%;
  margin-top: 8px;
}

.auth-switch {
  margin-top: 22px;
  color: var(--muted);
  font-size: var(--text-sm);
  text-align: center;

  :deep(.el-button) {
    min-height: 24px;
    padding: 2px 2px;
    font-size: var(--text-sm);
    font-weight: 600;
  }
}
</style>
