<!-- 模型卡片加载骨架：结构与 ModelCard 对齐，带柔和流光 -->
<template>
  <div class="skeleton-card" aria-hidden="true">
    <div class="sk-row">
      <span class="sk sk-emblem"></span>
      <span class="sk sk-badge"></span>
    </div>
    <span class="sk sk-title"></span>
    <span class="sk sk-line"></span>
    <span class="sk sk-line sk-line--mid"></span>
    <div class="sk-tags">
      <span class="sk sk-tag"></span>
      <span class="sk sk-tag sk-tag--wide"></span>
      <span class="sk sk-tag"></span>
    </div>
    <div class="sk-stats">
      <span class="sk sk-stat"></span>
      <span class="sk sk-stat"></span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-height: 280px;
  padding: 20px 22px 16px;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.sk {
  display: block;
  border-radius: 8px;
  background: linear-gradient(100deg, #edf1f7 20%, #f8fafc 42%, #edf1f7 64%);
  background-size: 220% 100%;
  animation: sk-shimmer 1.5s linear infinite;
}

@keyframes sk-shimmer {
  from {
    background-position: 120% 0;
  }

  to {
    background-position: -100% 0;
  }
}

.sk-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.sk-emblem {
  width: 42px;
  height: 42px;
  border-radius: 13px;
}

.sk-badge {
  width: 64px;
  height: 20px;
  border-radius: var(--radius-pill);
}

.sk-title {
  width: 56%;
  height: 18px;
  margin-top: 4px;
}

.sk-line {
  width: 100%;
  height: 11px;

  &--mid {
    width: 78%;
  }
}

.sk-tags {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.sk-tag {
  width: 64px;
  height: 22px;
  border-radius: var(--radius-pill);

  &--wide {
    width: 84px;
  }
}

.sk-stats {
  display: flex;
  gap: 12px;
  margin-top: auto;
  padding-top: 16px;
}

.sk-stat {
  flex: 1;
  height: 48px;
  border-radius: 12px;
}

@media (max-width: 640px) {
  /* 移动端单列只保留 3 张骨架，避免加载态过长 */
  .skeleton-card:nth-child(n + 4) {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sk {
    animation: none;
    background: #eef2f8;
  }
}
</style>
