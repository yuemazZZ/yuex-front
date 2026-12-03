<template>
  <header class="user-header">
    <div class="header-content">
      <router-link to="/index" class="logo">YueX</router-link>
      <el-dropdown trigger="click" @command="handleCommand">
        <div class="avatar-wrapper">
          <el-avatar :size="36" :src="avatarUrl">
            <el-icon><UserFilled /></el-icon>
          </el-avatar>
          <span class="nickname">{{ displayName }}</span>
          <el-icon class="caret"><CaretBottom /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">
              <el-icon><User /></el-icon>
              个人中心
            </el-dropdown-item>
            <el-dropdown-item v-if="showAdminBtn" command="admin">
              <el-icon><Monitor /></el-icon>
              去后台
            </el-dropdown-item>
            <el-dropdown-item divided command="logout">
              <el-icon><SwitchButton /></el-icon>
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import {useUserStore} from '@/stores/modules/user';
import {CaretBottom, Monitor, SwitchButton, User, UserFilled} from '@element-plus/icons-vue';

const userStore = useUserStore();
const router = useRouter();

/** 头像地址（为空时显示默认图标） */
const avatarUrl = computed(() => userStore.avatar || undefined);

/** 显示名称 */
const displayName = computed(() => userStore.nickName || userStore.username || '用户');

/** 是否显示"去后台"（app_user 不显示） */
const showAdminBtn = computed(() => userStore.userType !== 'app_user');

/** 管理端地址 */
const adminUrl = import.meta.env.VITE_APP_ADMIN_URL || '/';

/**
 * 跳转个人中心
 */
const goProfile = () => {
  router.push('/profile');
};

/**
 * 跳转管理端（通过 URL 参数传递 token 解决跨端口 localStorage 隔离）
 */
const goAdmin = () => {
  const token = userStore.token;
  const sep = adminUrl.includes('?') ? '&' : '?';
  window.location.href = `${adminUrl}${sep}x_token=${encodeURIComponent(token || '')}`;
};

/**
 * 退出登录
 */
const handleLogout = async () => {
  await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  });
  await userStore.logout();
  router.push('/login');
};

/** 下拉命令映射 */
const commandMap: Record<string, () => void> = {
  profile: goProfile,
  admin: goAdmin,
  logout: handleLogout
};

/**
 * 处理下拉命令
 * @param command 命令名
 */
const handleCommand = (command: string) => {
  commandMap[command]?.();
};
</script>

<style lang="scss" scoped>
.user-header {
  background: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 100;

  .header-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 24px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .logo {
    font-size: 24px;
    font-weight: 700;
    color: #409eff;
    letter-spacing: 1px;
  }

  .avatar-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 6px;
    transition: background 0.2s;

    &:hover {
      background: #f5f7fa;
    }

    .nickname {
      color: #303133;
      font-size: 14px;
      max-width: 140px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .caret {
      color: #909399;
      font-size: 12px;
    }
  }
}
</style>
