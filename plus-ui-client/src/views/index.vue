<template>
  <div class="home">
    <UserHeader />
    <main class="home-main">
      <div class="hero">
        <h2>欢迎使用 YueX 用户端</h2>
        <p>安全、稳定、高效的企业级服务平台</p>
        <div class="features">
          <div class="feature-card">
            <el-icon :size="48" color="#409eff"><UserFilled /></el-icon>
            <h3>用户中心</h3>
            <p>管理您的个人信息与账号安全</p>
          </div>
          <div class="feature-card">
            <el-icon :size="48" color="#67c23a"><Lock /></el-icon>
            <h3>安全可靠</h3>
            <p>多重加密保障您的数据安全</p>
          </div>
          <div class="feature-card">
            <el-icon :size="48" color="#e6a23c"><Service /></el-icon>
            <h3>优质服务</h3>
            <p>7×24小时技术支持和帮助</p>
          </div>
        </div>
      </div>
    </main>
    <footer class="home-footer">
      <span>Copyright © 2024-2026 YueX All Rights Reserved.</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import UserHeader from '@/components/UserHeader.vue';
import {initSSE} from '@/utils/sse';
import {Lock, Service, UserFilled} from '@element-plus/icons-vue';

/** 连接 SSE */
onMounted(() => {
  initSSE(import.meta.env.VITE_APP_BASE_API + '/resource/sse');
});
</script>

<style lang="scss" scoped>
.home {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fa;
}

.home-main {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.hero {
  text-align: center;
  max-width: 900px;

  h2 {
    font-size: 36px;
    color: #303133;
    margin: 0 0 16px 0;
    font-weight: 600;
  }

  p {
    font-size: 18px;
    color: #909399;
    margin: 0 0 60px 0;
  }
}

.features {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 32px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.feature-card {
  background: #fff;
  border-radius: 12px;
  padding: 40px 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s, box-shadow 0.2s;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  }

  h3 {
    margin: 16px 0 8px;
    font-size: 18px;
    color: #303133;
  }

  p {
    font-size: 14px;
    color: #909399;
    margin: 0;
  }
}

.home-footer {
  height: 60px;
  line-height: 60px;
  text-align: center;
  color: #909399;
  font-size: 13px;
  background: #fff;
  border-top: 1px solid #ebeef5;
}
</style>
