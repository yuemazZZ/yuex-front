<!-- 认证页外壳：左侧品牌介绍区 + 右侧卡片，登录 / 注册 / 强制改密共用 -->
<template>
  <div class="auth-shell">
    <aside class="auth-side">
      <div class="side-content">
        <BrandLogo light />

        <div class="side-copy">
          <p class="side-eyebrow">统一身份 · 安全登录</p>
          <h1>让每一次登录<br />都安心、顺畅</h1>
          <p class="side-desc">一个账号贯通个人资料、账号安全与管理端；登录状态在两端共享，切换无需重复输入。</p>
        </div>

        <ul class="side-points">
          <li><span class="point-dot" aria-hidden="true" />双端互通，同一账号全程可用</li>
          <li><span class="point-dot" aria-hidden="true" />传输全程加密，保护账号与数据</li>
          <li><span class="point-dot" aria-hidden="true" />简洁专注的桌面级使用体验</li>
        </ul>
      </div>

      <span class="side-deco" aria-hidden="true">
        <span class="orb orb-a" />
        <span class="orb orb-b" />
        <span class="deco-grid" />
      </span>
    </aside>

    <main class="auth-main">
      <div class="auth-card">
        <BrandLogo class="card-brand" />
        <header class="card-head">
          <h2>{{ title }}</h2>
          <p>{{ subtitle }}</p>
        </header>
        <slot />
        <slot name="footer" />
      </div>
      <p class="auth-copyright">Copyright © 2024-2026 Axdxa All Rights Reserved.</p>
    </main>
  </div>
</template>

<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo.vue';
defineProps({
  /** 卡片标题 */
  title: {
    type: String,
    required: true
  },
  /** 标题下的一句话说明 */
  subtitle: {
    type: String,
    default: ''
  }
});
</script>

<style lang="scss" scoped>
.auth-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 1fr);
  min-height: 100vh;
  background: var(--bg);
}

/* ---------- 左侧品牌区 ---------- */
.auth-side {
  position: relative;
  display: flex;
  align-items: center;
  padding: 64px clamp(40px, 6vw, 92px);
  overflow: hidden;
  color: #ffffff;
  background:
    radial-gradient(900px 620px at 8% -12%, rgba(96, 165, 250, 0.5), transparent 62%),
    radial-gradient(760px 560px at 108% 108%, rgba(34, 211, 238, 0.26), transparent 62%),
    linear-gradient(156deg, #0b1b3a 0%, #12326b 46%, #1d4ed8 100%);
}

.side-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 56px;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
}

.side-copy {
  .side-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 18px;
    color: rgba(255, 255, 255, 0.62);
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.16em;

    &::before {
      content: '';
      width: 26px;
      height: 1px;
      background: rgba(255, 255, 255, 0.45);
    }
  }

  h1 {
    margin: 0;
    color: #ffffff;
    font-size: clamp(28px, 2.6vw, 38px);
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.28;
  }

  .side-desc {
    max-width: 34em;
    margin-top: 18px;
    color: rgba(255, 255, 255, 0.72);
    font-size: 14px;
    line-height: 1.8;
  }
}

.side-points {
  display: flex;
  flex-direction: column;
  gap: 14px;

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    color: rgba(255, 255, 255, 0.82);
    font-size: 13px;
    line-height: 1.5;
  }
}

.point-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7dd3fc;
  box-shadow: 0 0 0 4px rgba(125, 211, 252, 0.16);
}

/* 装饰：光斑 + 细网格，保持克制 */
.side-deco {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
}

.orb-a {
  top: -120px;
  right: -100px;
  width: 360px;
  height: 360px;
  background: rgba(56, 189, 248, 0.4);
}

.orb-b {
  bottom: -160px;
  left: -120px;
  width: 440px;
  height: 440px;
  background: rgba(37, 99, 235, 0.5);
}

.deco-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.055) 1px, transparent 1px);
  background-size: 46px 46px;
  mask-image: radial-gradient(ellipse at 30% 25%, #000 10%, transparent 72%);
  -webkit-mask-image: radial-gradient(ellipse at 30% 25%, #000 10%, transparent 72%);
}

/* ---------- 右侧表单区 ---------- */
.auth-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  padding: 48px 32px;
  background:
    radial-gradient(640px 320px at 88% -6%, rgba(37, 99, 235, 0.07), transparent 70%),
    var(--bg);
}

.auth-card {
  width: 100%;
  max-width: 424px;
  padding: 40px 36px 32px;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow-lg);
}

.card-brand {
  display: none;
  margin-bottom: 26px;
}

.card-head {
  margin-bottom: 28px;

  h2 {
    margin: 0;
    color: var(--text);
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.25;
  }

  p {
    margin-top: 8px;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.6;
  }
}

.auth-copyright {
  color: var(--faint);
  font-size: 12px;
  letter-spacing: 0.02em;
}

@media (max-width: 980px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }

  .auth-side {
    display: none;
  }

  .auth-main {
    padding: 32px 20px;
  }

  .auth-card {
    max-width: 448px;
    padding: 32px 24px 26px;
  }

  .card-brand {
    display: inline-flex;
  }
}
</style>
