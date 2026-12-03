<template>
  <div class="force-pwd">
    <el-card class="force-pwd-card">
      <template #header>
        <div class="force-pwd-card__title">修改初始密码</div>
      </template>
      <el-alert title="当前密码为系统初始密码，请先修改密码后再使用系统" type="warning" :closable="false" show-icon class="force-pwd-tip" />
      <el-form ref="pwdRef" :model="form" :rules="rules" label-width="90px" class="force-pwd-form">
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input v-model="form.oldPassword" type="password" show-password placeholder="请输入系统初始密码" @keyup.enter="submit" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="form.newPassword" type="password" show-password placeholder="请输入新密码" @keyup.enter="submit" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="form.confirmPassword" type="password" show-password placeholder="请再次输入新密码" @keyup.enter="submit" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submit">保存</el-button>
          <el-button @click="handleLogout">退出登录</el-button>
        </el-form-item>
      </el-form>
      <div class="force-pwd-rule">密码需 8~20 位，且同时包含大写字母、小写字母、数字和特殊字符（@$!%*?&）</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { updateUserPwd } from '@/api/system/user';
import type { ResetPwdForm } from '@/api/system/user/types';
import { useUserStore } from '@/store/modules/user';
import { removeToken } from '@/utils/auth';
import { passwordRules } from '@/utils/validate';

const userStore = useUserStore();
const router = useRouter();
const pwdRef = ref<ElFormInstance>();
const submitting = ref(false);

/** 改密表单 */
const form = ref<ResetPwdForm>({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

/** 两次输入的密码一致性校验 */
const equalToPassword = (_rule: any, value: string, callback: any) => {
  if (form.value.newPassword !== value) {
    callback(new Error('两次输入的密码不一致'));
  } else {
    callback();
  }
};

/** 校验规则：新密码使用强密码规则（与个人中心改密共用） */
const rules = ref({
  oldPassword: [{ required: true, message: '旧密码不能为空', trigger: 'blur' }],
  newPassword: passwordRules(),
  confirmPassword: [
    { required: true, message: '确认密码不能为空', trigger: 'blur' },
    { validator: equalToPassword, trigger: 'blur' }
  ]
});

/** 提交改密 */
const submit = () => {
  pwdRef.value?.validate(async (valid: boolean) => {
    if (!valid || submitting.value) return;
    submitting.value = true;
    try {
      await updateUserPwd(form.value.oldPassword, form.value.newPassword);
      // 后端改密成功后已清除会话中的强制改密标记，这里同步本地状态
      userStore.needChangePwd = false;
      ElMessage.success('密码修改成功');
      await router.replace('/');
    } catch {
      // 错误提示由 request 响应拦截器统一处理，这里仅结束 loading
    } finally {
      submitting.value = false;
    }
  });
};

/** 退出登录 */
const handleLogout = async () => {
  try {
    await userStore.logout();
  } catch {
    // 退出接口异常时兜底清理本地 token，否则带旧 token 回登录页会被守卫再弹回改密页
    removeToken();
  } finally {
    await router.replace('/login');
  }
};
</script>

<style lang="scss" scoped>
.force-pwd {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 16px;
  box-sizing: border-box;
  background: var(--el-bg-color-page);

  &-card {
    width: min(460px, 92vw);
  }

  &-card__title {
    font-size: 18px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  &-tip {
    margin-bottom: 20px;
  }

  &-rule {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--el-text-color-secondary);
  }
}
</style>
