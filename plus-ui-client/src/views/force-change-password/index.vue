<template>
  <div class="force-pwd-page">
    <div class="force-pwd-card">
      <h3 class="title">修改初始密码</h3>
      <el-alert
        class="tip"
        type="warning"
        :closable="false"
        show-icon
        title="您的密码为系统初始密码，为保障账号安全，请先修改密码后再使用系统。"
      />
      <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-width="80px" class="force-pwd-form">
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="pwdForm.oldPassword"
            type="password"
            size="large"
            show-password
            placeholder="请输入旧密码（即初始密码）"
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
          />
          <div class="pwd-tip">8~20 位，需包含大写字母、小写字母、数字和特殊字符（@$!%*?&）</div>
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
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
        <el-form-item>
          <el-button type="primary" size="large" style="width: 100%" :loading="submitting" @click="submit">
            确认修改
          </el-button>
        </el-form-item>
        <div class="logout-tip">
          <span>暂不修改？</span>
          <el-button link type="primary" :disabled="submitting" @click="handleLogout">退出登录</el-button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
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
 * 退出登录（不修改密码时兜底出口）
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
.force-pwd-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 24px;
  box-sizing: border-box;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.force-pwd-card {
  width: 460px;
  max-width: 100%;
  padding: 36px 30px 20px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
}

.title {
  margin: 0 auto 22px auto;
  text-align: center;
  color: #333;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.tip {
  margin-bottom: 22px;
}

.force-pwd-form {
  :deep(.el-input__wrapper) {
    background-color: rgba(255, 255, 255, 0.9);
  }
}

.pwd-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: #909399;
}

.logout-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 13px;
  color: #909399;
}
</style>
