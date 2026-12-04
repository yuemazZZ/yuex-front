<template>
  <div class="profile-page">
    <UserHeader />

    <main class="page-main">
      <header class="page-head">
        <h1>个人中心</h1>
        <p>管理你的账号资料与安全设置。</p>
      </header>

      <div class="profile-grid">
        <!-- 左侧：账号概览 -->
        <aside class="profile-card">
          <div class="cover" aria-hidden="true" />
          <div class="profile-body">
            <el-upload
              class="avatar-upload"
              action="#"
              :show-file-list="false"
              :before-upload="beforeAvatarUpload"
              :http-request="uploadAvatarRequest"
              accept="image/*"
            >
              <div class="avatar-wrap">
                <el-avatar :size="88" :src="profile.avatar || defAva">
                  <el-icon :size="40"><UserFilled /></el-icon>
                </el-avatar>
                <div class="avatar-mask">
                  <el-icon><Camera /></el-icon>
                  <span>更换头像</span>
                </div>
              </div>
            </el-upload>

            <h2 class="nickname">{{ profile.nickName || profile.userName }}</h2>
            <p class="username">@{{ profile.userName }}</p>
            <el-tag class="type-tag" type="primary" effect="plain">{{ userTypeText }}</el-tag>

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
          </div>
        </aside>

        <!-- 右侧：资料编辑 / 修改密码 -->
        <section class="profile-panel">
          <el-tabs v-model="activeTab">
            <el-tab-pane label="基本资料" name="info">
              <el-form
                ref="profileRef"
                :model="profileForm"
                :rules="profileRules"
                label-width="92px"
                class="profile-form"
              >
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
                  <el-button type="primary" :loading="saving" @click="submitProfile">保存修改</el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <el-tab-pane label="修改密码" name="pwd">
              <el-form ref="pwdRef" :model="pwdForm" :rules="pwdRules" label-width="92px" class="profile-form">
                <el-form-item label="旧密码" prop="oldPassword">
                  <el-input v-model="pwdForm.oldPassword" type="password" show-password placeholder="请输入旧密码" />
                </el-form-item>
                <el-form-item label="新密码" prop="newPassword">
                  <el-input v-model="pwdForm.newPassword" type="password" show-password placeholder="请输入新密码" />
                  <p class="form-hint">8~20 位，需包含大小写字母、数字和特殊字符（@$!%*?&）</p>
                </el-form-item>
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input v-model="pwdForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" :loading="savingPwd" @click="submitPwd">保存修改</el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
          </el-tabs>
        </section>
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
const route = useRoute();

/** 当前激活的 Tab：支持从首页「修改密码」直接切过来（?tab=pwd） */
const activeTab = ref(route.query.tab === 'pwd' ? 'pwd' : 'info');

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

watch(
  () => route.query.tab,
  (tab) => {
    activeTab.value = tab === 'pwd' ? 'pwd' : 'info';
  }
);

onMounted(() => {
  getUser();
});
</script>

<style lang="scss" scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg);
}

.page-main {
  flex: 1;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 40px 24px 64px;
}

.page-head {
  margin-bottom: 24px;

  h1 {
    color: var(--text);
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  p {
    margin-top: 6px;
    color: var(--muted);
    font-size: 14px;
  }
}

.profile-grid {
  display: grid;
  grid-template-columns: 356px minmax(0, 1fr);
  align-items: start;
  gap: 20px;
}

/* ---------- 左侧概览卡 ---------- */
.profile-card {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.cover {
  position: relative;
  height: 96px;
  background:
    radial-gradient(240px 140px at 82% -20%, rgba(34, 211, 238, 0.45), transparent 70%),
    linear-gradient(120deg, #1d4ed8 0%, #2563eb 55%, #3b82f6 100%);

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.08) 1px, transparent 1px);
    background-size: 26px 26px;
    mask-image: radial-gradient(circle at 20% 30%, #000 10%, transparent 78%);
    -webkit-mask-image: radial-gradient(circle at 20% 30%, #000 10%, transparent 78%);
  }
}

.profile-body {
  padding: 0 24px 24px;
  text-align: center;
}

.avatar-upload {
  display: inline-block;
  margin-top: -46px;
}

.avatar-wrap {
  position: relative;
  width: 88px;
  height: 88px;
  border-radius: 50%;
  box-shadow:
    0 0 0 4px var(--surface),
    0 16px 32px -18px rgba(15, 23, 42, 0.45);
  cursor: pointer;

  :deep(.el-avatar) {
    box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
  }

  .avatar-mask {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    border-radius: 50%;
    background: rgba(15, 23, 42, 0.52);
    color: #ffffff;
    font-size: 11px;
    opacity: 0;
    transition: opacity var(--dur) var(--ease);
  }

  &:hover .avatar-mask {
    opacity: 1;
  }
}

.nickname {
  margin-top: 14px;
  color: var(--text);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.username {
  margin-top: 4px;
  color: var(--muted);
  font-size: 12px;
}

.type-tag {
  margin-top: 12px;
  border-radius: var(--radius-pill);
}

.info-list {
  margin-top: 22px;
  padding-top: 6px;
  border-top: 1px solid var(--line);
  text-align: left;

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid var(--line);

    &:last-child {
      border-bottom: 0;
      padding-bottom: 0;
    }
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
    color: var(--muted);
    font-size: 13px;

    .el-icon {
      color: var(--faint);
    }
  }

  .value {
    min-width: 0;
    overflow: hidden;
    color: var(--text-2);
    font-size: 13px;
    text-align: right;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

/* ---------- 右侧面板 ---------- */
.profile-panel {
  padding: 26px 30px 30px;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.profile-form {
  max-width: 520px;

  :deep(.el-form-item__label) {
    color: var(--text-2);
  }
}

.form-hint {
  margin-top: 6px;
  color: var(--faint);
  font-size: var(--text-xs);
  line-height: 1.6;
}

@media (max-width: 960px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .page-main {
    padding: 24px 16px 40px;
  }

  .page-head h1 {
    font-size: 24px;
  }

  .profile-panel {
    padding: 20px 18px 24px;
  }

  .profile-form :deep(.el-form-item__label) {
    width: 82px !important;
  }
}
</style>
