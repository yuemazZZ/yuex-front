<template>
  <div class="home-page">
    <UserHeader />

    <main class="page-main">
      <!-- 欢迎区 -->
      <section class="welcome">
        <div class="welcome-content">
          <p class="welcome-eyebrow">{{ todayText }} · 用户端</p>
          <h1>{{ greeting }}，{{ displayName }}</h1>
          <p class="welcome-desc">欢迎回到 Axdxa。个人资料、AI 模型与账号安全都可以在这里找到。</p>
          <div class="welcome-meta">
            <span class="meta-chip">
              <el-icon><User /></el-icon>
              @{{ userStore.username || 'user' }}
            </span>
            <span class="meta-chip">
              <el-icon><Stamp /></el-icon>
              {{ userTypeText }}
            </span>
          </div>
        </div>

        <div class="welcome-avatar">
          <el-avatar :size="76" :src="avatarUrl">
            <el-icon :size="30"><UserFilled /></el-icon>
          </el-avatar>
        </div>
      </section>

      <!-- 快捷操作 -->
      <section class="actions" aria-label="快捷操作">
        <ActionCard title="个人中心" desc="查看与编辑个人资料" :icon="User" tone="blue" @click="goProfile()" />
        <ActionCard
          title="AI 模型"
          desc="选择模型与偏好"
          :icon="MagicStick"
          tone="amber"
          @click="goAiModels()"
        />
        <ActionCard title="账号安全" desc="修改密码，保护账号" :icon="Lock" tone="green" @click="goPwd()" />
        <ActionCard title="退出登录" desc="安全退出当前账号" :icon="SwitchButton" tone="red" @click="handleLogout" />
      </section>

      <!-- 安全建议 -->
      <section class="safety">
        <div class="safety-copy">
          <div class="safety-head">
            <span class="safety-icon"><el-icon :size="18"><Lock /></el-icon></span>
            <div>
              <h2>账号安全建议</h2>
              <p>保持以下习惯，让你的账号更安全。</p>
            </div>
          </div>
          <ul class="safety-list">
            <li><span class="dot" aria-hidden="true" />定期修改密码，避免与其他平台共用</li>
            <li><span class="dot" aria-hidden="true" />不要向他人透露验证码或密码</li>
            <li><span class="dot" aria-hidden="true" />在公共设备使用后请及时退出登录</li>
          </ul>
        </div>
        <el-button class="safety-action" @click="goPwd()">去修改密码</el-button>
      </section>
    </main>

    <footer class="page-footer">Copyright © 2024-2026 Axdxa All Rights Reserved.</footer>
  </div>
</template>

<script setup lang="ts">
import UserHeader from '@/components/UserHeader.vue';
import ActionCard from '@/components/ActionCard.vue';
import {useUserStore} from '@/stores/modules/user';
import {initSSE} from '@/utils/sse';
import {Lock, MagicStick, Stamp, SwitchButton, User, UserFilled} from '@element-plus/icons-vue';

const userStore = useUserStore();
const router = useRouter();

/** 头像（为空时显示默认图标） */
const avatarUrl = computed(() => userStore.avatar || undefined);

/** 展示名称 */
const displayName = computed(() => userStore.nickName || userStore.username || '朋友');

/** 用户类型文案 */
const userTypeText = computed(() => (userStore.userType === 'app_user' ? '客户端用户' : '管理用户'));

/** 今天日期：12月4日 星期四 */
const todayText = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long'
}).format(new Date());

/** 按时段问候 */
const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return '凌晨好';
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

/** 跳转个人中心 */
const goProfile = () => {
  router.push('/profile');
};

/** 跳转 AI 模型选择页 */
const goAiModels = () => {
  router.push('/ai-models');
};

/** 跳转个人中心并切到修改密码 */
const goPwd = () => {
  router.push('/profile?tab=pwd');
};

/** 退出登录 */
const handleLogout = async () => {
  await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  await userStore.logout();
  router.push('/login');
};

/** 连接 SSE */
onMounted(() => {
  initSSE(import.meta.env.VITE_APP_BASE_API + '/resource/sse');
});
</script>

<style lang="scss" scoped>
.home-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg);
}

.page-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 40px 24px 64px;
}

/* ---------- 欢迎区 ---------- */
.welcome {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;
  padding: 34px 38px;
  overflow: hidden;
  border: 1px solid #dbe7fb;
  border-radius: 22px;
  background: linear-gradient(120deg, #eef4ff 0%, #f8fbff 56%, #ecfeff 100%);
  box-shadow: var(--shadow-sm);

  /* 装饰圆环 */
  &::before,
  &::after {
    content: '';
    position: absolute;
    border: 1px solid rgba(37, 99, 235, 0.1);
    border-radius: 50%;
    pointer-events: none;
  }

  &::before {
    top: -120px;
    right: -60px;
    width: 300px;
    height: 300px;
  }

  &::after {
    top: -60px;
    right: -10px;
    width: 180px;
    height: 180px;
    border-color: rgba(37, 99, 235, 0.14);
  }
}

.welcome-content {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.welcome-eyebrow {
  color: var(--brand-600);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.welcome h1 {
  margin-top: 8px;
  color: var(--text);
  font-size: clamp(24px, 2.6vw, 32px);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.25;
}

.welcome-desc {
  max-width: 36em;
  margin-top: 10px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.7;
}

.welcome-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border: 1px solid rgba(37, 99, 235, 0.12);
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.78);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 500;

  .el-icon {
    color: var(--brand-600);
  }
}

.welcome-avatar {
  position: relative;
  z-index: 1;
  flex: none;
  padding-right: 8px;

  .el-avatar {
    box-shadow:
      0 0 0 4px #ffffff,
      0 18px 36px -18px rgba(37, 99, 235, 0.55);
  }
}

/* ---------- 快捷操作 ---------- */
.actions {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

/* ---------- 安全建议 ---------- */
.safety {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 24px;
  padding: 24px 28px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.safety-head {
  display: flex;
  align-items: center;
  gap: 12px;

  h2 {
    color: var(--text);
    font-size: 15px;
    font-weight: 600;
  }

  p {
    margin-top: 2px;
    color: var(--muted);
    font-size: 12px;
  }
}

.safety-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--brand-50);
  color: var(--brand-600);
}

.safety-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  margin-top: 14px;
  padding-left: 52px;

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-2);
    font-size: 13px;
  }
}

.dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--brand-500);
}

.safety-action {
  flex: none;
}

.page-footer {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 24px 28px;
  color: var(--faint);
  font-size: 12px;
  letter-spacing: 0.02em;
  text-align: center;
}

@media (max-width: 1040px) {
  .actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .page-main {
    padding: 24px 16px 40px;
  }

  .welcome {
    flex-direction: column;
    align-items: flex-start;
    padding: 26px 22px;
  }

  .welcome-avatar {
    display: none;
  }

  .safety {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding: 20px;
  }

  .safety-list {
    padding-left: 0;
  }

  .safety-action {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .actions {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
