<template>
  <header class="app-header">
    <div class="header-inner">
      <router-link to="/index" class="brand-link" aria-label="Axdxa 用户端首页">
        <BrandLogo />
      </router-link>

      <nav class="header-nav" aria-label="主导航">
        <router-link
          to="/index"
          class="nav-link"
          :class="{ active: isActive('/index') }"
          :aria-current="isActive('/index') ? 'page' : undefined"
        >
          首页
        </router-link>
        <router-link
          to="/ai-models"
          class="nav-link"
          :class="{ active: isActive('/ai-models') }"
          :aria-current="isActive('/ai-models') ? 'page' : undefined"
        >
          AI 模型
        </router-link>
        <router-link
          to="/profile"
          class="nav-link"
          :class="{ active: isActive('/profile') }"
          :aria-current="isActive('/profile') ? 'page' : undefined"
        >
          个人中心
        </router-link>
      </nav>

      <div class="header-right">
        <el-dropdown trigger="click" @command="handleCommand">
          <button type="button" class="user-pill">
            <el-avatar :size="30" :src="avatarUrl">
              <el-icon :size="16"><UserFilled /></el-icon>
            </el-avatar>
            <span class="user-name">{{ displayName }}</span>
            <el-icon class="caret" :size="13"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">
                <el-icon><User /></el-icon>
                个人中心
              </el-dropdown-item>
              <el-dropdown-item v-if="showAdminBtn" command="admin">
                <el-icon><Monitor /></el-icon>
                去管理端
              </el-dropdown-item>
              <el-dropdown-item divided command="logout">
                <el-icon><SwitchButton /></el-icon>
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue';
import {useUserStore} from '@/stores/modules/user';
import {ArrowDown, Monitor, SwitchButton, User, UserFilled} from '@element-plus/icons-vue';

const userStore = useUserStore();
const router = useRouter();
const route = useRoute();

/** 头像地址（为空时显示默认图标） */
const avatarUrl = computed(() => userStore.avatar || undefined);

/** 显示名称 */
const displayName = computed(() => userStore.nickName || userStore.username || '用户');

/** 是否显示「去管理端」（app_user 不显示） */
const showAdminBtn = computed(() => userStore.userType !== 'app_user');

/** 管理端地址 */
const adminUrl = import.meta.env.VITE_APP_ADMIN_URL || '/';

/** 当前导航是否激活 */
const isActive = (path: string): boolean => {
  if (path === '/index') {
    return route.path === '/index' || route.path === '/';
  }
  return route.path === path || route.path.startsWith(`${path}/`);
};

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
.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: var(--page-max);
  height: var(--header-h);
  margin: 0 auto;
  padding: 0 24px;
}

.brand-link {
  flex: none;
  border-radius: 10px;

  &:focus-visible {
    outline: 2px solid var(--brand-500);
    outline-offset: 4px;
  }
}

.header-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}

.nav-link {
  padding: 7px 12px;
  border-radius: var(--radius-pill);
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  transition:
    color var(--dur) var(--ease),
    background-color var(--dur) var(--ease);

  &:hover {
    color: var(--text);
    background: var(--surface-2);
  }

  &.active {
    color: var(--brand-700);
    background: var(--brand-50);
    font-weight: 600;
  }
}

.header-right {
  margin-left: auto;
}

.user-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px 5px 6px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  cursor: pointer;
  transition:
    background-color var(--dur) var(--ease),
    border-color var(--dur) var(--ease);

  &:hover {
    background: var(--surface-2);
    border-color: var(--line);
  }

  .el-avatar {
    box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
  }
}

.user-name {
  max-width: 120px;
  overflow: hidden;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.caret {
  color: var(--faint);
}

@media (max-width: 640px) {
  .header-inner {
    gap: 10px;
    padding: 0 12px;
  }

  .header-nav {
    gap: 2px;
  }

  .nav-link {
    padding: 6px 8px;
    font-size: 12px;
    white-space: nowrap;
  }

  .user-name {
    display: none;
  }
}

/* 窄屏只留品牌字母标，给导航让出横向空间 */
@media (max-width: 480px) {
  .brand-link :deep(.brand-text) {
    display: none;
  }
}

/* 超窄屏进一步收紧导航间距，保证三个导航项 + 头像不换行、不溢出 */
@media (max-width: 380px) {
  .header-inner {
    gap: 8px;
  }

  .header-nav {
    gap: 0;
  }

  .nav-link {
    padding: 6px 6px;
    font-size: 11.5px;
  }
}
</style>
