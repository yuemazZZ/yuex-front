<template>
  <div class="profile-page">
    <UserHeader />
    <main class="profile-main">
      <div class="profile-container">
        <el-row :gutter="24">
          <!-- 左侧：个人信息卡片 -->
          <el-col :span="8" :xs="24">
            <el-card class="info-card" shadow="never">
              <div class="avatar-box">
                <el-upload
                  action="#"
                  :show-file-list="false"
                  :before-upload="beforeAvatarUpload"
                  :http-request="uploadAvatarRequest"
                  accept="image/*"
                >
                  <div class="avatar-wrap">
                    <el-avatar :size="100" :src="profile.avatar || defAva">
                      <el-icon :size="48"><UserFilled /></el-icon>
                    </el-avatar>
                    <div class="avatar-mask">
                      <el-icon><Camera /></el-icon>
                      <span>更换头像</span>
                    </div>
                  </div>
                </el-upload>
                <h3 class="nickname">{{ profile.nickName || profile.userName }}</h3>
                <p class="username">@{{ profile.userName }}</p>
              </div>
              <el-divider />
              <ul class="info-list">
                <li>
                  <span class="label"><el-icon><Message /></el-icon>邮箱</span>
                  <span class="value">{{ profile.email || '未填写' }}</span>
                </li>
                <li>
                  <span class="label"><el-icon><Iphone /></el-icon>手机</span>
                  <span class="value">{{ profile.phonenumber || '未填写' }}</span>
                </li>
                <li>
                  <span class="label"><el-icon><User /></el-icon>性别</span>
                  <span class="value">{{ sexText }}</span>
                </li>
                <li>
                  <span class="label"><el-icon><Stamp /></el-icon>用户类型</span>
                  <span class="value">{{ userTypeText }}</span>
                </li>
                <li>
                  <span class="label"><el-icon><Clock /></el-icon>最近登录</span>
                  <span class="value">{{ profile.loginDate || '暂无' }}</span>
                </li>
              </ul>
            </el-card>
          </el-col>
          <!-- 右侧：资料编辑 / 修改密码 -->
          <el-col :span="16" :xs="24">
            <el-card shadow="never">
              <el-tabs v-model="activeTab">
                <el-tab-pane label="基本资料" name="info">
                  <el-form ref="profileRef" :model="profileForm" :rules="profileRules" label-width="80px" class="form-wrap">
                    <el-form-item label="用户姓名" prop="nickName">
                      <el-input v-model="profileForm.nickName" maxlength="30" placeholder="请输入用户姓名" />
                    </el-form-item>
                    <el-form-item label="手机号码" prop="phonenumber">
                      <el-input v-model="profileForm.phonenumber" maxlength="11" placeholder="请输入手机号码" />
                    </el-form-item>
                    <el-form-item label="邮箱" prop="email">
                      <el-input v-model="profileForm.email" maxlength="50" placeholder="请输入邮箱" />
                    </el-form-item>
                    <el-form-item label="性别">
                      <el-radio-group v-model="profileForm.sex">
                        <el-radio value="0">男</el-radio>
                        <el-radio value="1">女</el-radio>
                      </el-radio-group>
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" :loading="saving" @click="submitProfile">保存</el-button>
                    </el-form-item>
                  </el-form>
                </el-tab-pane>
                <el-tab-pane label="修改密码" name="pwd">
                  <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-width="80px" class="form-wrap">
                    <el-form-item label="旧密码" prop="oldPassword">
                      <el-input v-model="pwdForm.oldPassword" type="password" show-password placeholder="请输入旧密码" />
                    </el-form-item>
                    <el-form-item label="新密码" prop="newPassword">
                      <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="请输入新密码" />
                    </el-form-item>
                    <el-form-item label="确认密码" prop="confirmPassword">
                      <el-input v-model="pwdForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
                    </el-form-item>
                    <el-form-item>
                      <el-button type="primary" :loading="savingPwd" @click="submitPwd">保存</el-button>
                    </el-form-item>
                  </el-form>
                </el-tab-pane>
              </el-tabs>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import UserHeader from '@/components/UserHeader.vue';
import {getProfile, updateProfile, updateUserPwd, uploadAvatar} from '@/api/user';
import type {ProfileForm, ProfileUserVO, ResetPwdForm} from '@/api/types';
import {useUserStore} from '@/stores/modules/user';
import {Camera, Clock, Iphone, Message, Stamp, User, UserFilled} from '@element-plus/icons-vue';
import type {FormInstance, FormRules} from 'element-plus';
import defAva from '@/assets/images/profile.jpg';

const userStore = useUserStore();

/** 当前激活的 Tab */
const activeTab = ref('info');

/** 个人资料数据 */
const profile = ref<ProfileUserVO>({
  userId: '',
  userName: '',
  nickName: '',
  userType: '',
  email: '',
  phonenumber: '',
  sex: '0',
  avatar: ''
});

/** 基本资料表单 */
const profileForm = ref<ProfileForm>({
  nickName: '',
  phonenumber: '',
  email: '',
  sex: '0'
});

/** 修改密码表单 */
const pwdForm = ref<ResetPwdForm>({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

const profileRef = ref<FormInstance>();
const pwdRef = ref<FormInstance>();
const saving = ref(false);
const savingPwd = ref(false);

/** 性别文本 */
const sexText = computed(() => {
  const map: Record<string, string> = {'0': '男', '1': '女'};
  return map[profile.value.sex] || '未设置';
});

/** 用户类型文本 */
const userTypeText = computed(() => (profile.value.userType === 'app_user' ? '客户端用户' : '管理用户'));

/** 基本资料校验规则 */
const profileRules: FormRules = {
  nickName: [{required: true, message: '用户姓名不能为空', trigger: 'blur'}],
  email: [{type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change']}],
  phonenumber: [{pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur'}]
};

/** 密码一致性校验 */
const equalToPassword = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (value !== pwdForm.value.newPassword) {
    callback(new Error('两次输入的密码不一致'));
  } else {
    callback();
  }
};

/** 修改密码校验规则（新密码为 P1 强密码：8~20 位，含大写、小写、数字、特殊字符） */
const pwdRules: FormRules = {
  oldPassword: [{required: true, message: '旧密码不能为空', trigger: 'blur'}],
  newPassword: [
    {required: true, message: '新密码不能为空', trigger: 'blur'},
    {
      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/,
      message: '密码必须包含大写字母、小写字母、数字和特殊字符（@$!%*?&），长度8~20位',
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    {required: true, message: '确认密码不能为空', trigger: 'blur'},
    {validator: equalToPassword, trigger: 'blur'}
  ]
};

/**
 * 获取个人资料
 */
const getUser = async () => {
  const res = await getProfile();
  profile.value = res.data;
  profileForm.value = {
    nickName: res.data.nickName || '',
    phonenumber: res.data.phonenumber || '',
    email: res.data.email || '',
    // 仅保留男/女选项，非男/女的历史数据默认回退为男
    sex: res.data.sex === '0' || res.data.sex === '1' ? res.data.sex : '0'
  };
};

/**
 * 提交基本资料
 */
const submitProfile = () => {
  profileRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    saving.value = true;
    try {
      // 空字符串转换为 null，避免后端格式校验报错
      await updateProfile({
        nickName: profileForm.value.nickName,
        phonenumber: profileForm.value.phonenumber || null,
        email: profileForm.value.email || null,
        sex: profileForm.value.sex
      });
      ElMessage.success('修改成功');
      profile.value.nickName = profileForm.value.nickName;
      profile.value.phonenumber = profileForm.value.phonenumber || '';
      profile.value.email = profileForm.value.email || '';
      profile.value.sex = profileForm.value.sex;
    } finally {
      saving.value = false;
    }
  });
};

/**
 * 提交修改密码
 */
const submitPwd = () => {
  pwdRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    savingPwd.value = true;
    try {
      await updateUserPwd(pwdForm.value.oldPassword, pwdForm.value.newPassword);
      ElMessage.success('密码修改成功');
      pwdForm.value = {oldPassword: '', newPassword: '', confirmPassword: ''};
    } finally {
      savingPwd.value = false;
    }
  });
};

/**
 * 头像上传前校验
 */
const beforeAvatarUpload = (file: File) => {
  if (!file.type.startsWith('image/')) {
    ElMessage.error('请上传图片格式文件');
    return false;
  }
  if (file.size / 1024 / 1024 > 5) {
    ElMessage.error('头像大小不能超过 5MB');
    return false;
  }
  return true;
};

/**
 * 自定义头像上传
 */
const uploadAvatarRequest = async (options: {file: File}) => {
  const formData = new FormData();
  formData.append('avatarfile', options.file);
  const res = await uploadAvatar(formData);
  profile.value.avatar = res.data.imgUrl;
  userStore.setAvatar(res.data.imgUrl);
  ElMessage.success('头像更新成功');
};

onMounted(() => {
  getUser();
});
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
}

.profile-main {
  flex: 1;
  padding: 32px 24px;
}

.profile-container {
  max-width: 1200px;
  margin: 0 auto;
}

.info-card {
  :deep(.el-card__body) {
    padding: 32px 24px;
  }
}

.avatar-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;

  .avatar-wrap {
    position: relative;
    cursor: pointer;
    border-radius: 50%;

    .avatar-mask {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      color: #fff;
      font-size: 13px;
      background: rgba(0, 0, 0, 0.45);
      opacity: 0;
      transition: opacity 0.2s;
    }

    &:hover .avatar-mask {
      opacity: 1;
    }
  }

  .nickname {
    margin: 16px 0 4px;
    font-size: 20px;
    color: #303133;
  }

  .username {
    margin: 0;
    font-size: 13px;
    color: #909399;
  }
}

.info-list {
  list-style: none;
  padding: 0;
  margin: 0;

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0;
    font-size: 14px;

    .label {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #909399;
    }

    .value {
      color: #303133;
      max-width: 60%;
      text-align: right;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }
}

.form-wrap {
  max-width: 480px;
  padding-top: 8px;
}

@media (max-width: 768px) {
  .info-card {
    margin-bottom: 24px;
  }
}
</style>
