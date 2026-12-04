<!-- 首页快捷入口卡片：浅染图标底 + 标题说明 + 右侧箭头 -->
<template>
  <button type="button" class="action-card" :class="`tone-${tone}`" @click="emit('click')">
    <span class="action-icon">
      <el-icon :size="20"><component :is="icon" /></el-icon>
    </span>
    <span class="action-body">
      <span class="action-title">{{ title }}</span>
      <span class="action-desc">{{ desc }}</span>
    </span>
    <el-icon class="action-arrow" :size="16"><ArrowRight /></el-icon>
  </button>
</template>

<script setup lang="ts">
import type { Component, PropType } from 'vue';
import { ArrowRight } from '@element-plus/icons-vue';

defineProps({
  /** 标题 */
  title: {
    type: String,
    required: true
  },
  /** 一句话说明 */
  desc: {
    type: String,
    default: ''
  },
  /** Element Plus 图标组件 */
  icon: {
    type: [Object, Function] as PropType<Component>,
    required: true
  },
  /** 图标底色：blue / green / amber / red */
  tone: {
    type: String,
    default: 'blue'
  }
});

const emit = defineEmits<{ (e: 'click'): void }>();
</script>

<style lang="scss" scoped>
.action-card {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  text-align: left;
  transition:
    transform 180ms var(--ease),
    box-shadow 180ms var(--ease),
    border-color 180ms var(--ease);

  &:hover {
    transform: translateY(-2px);
    border-color: var(--brand-200);
    box-shadow: var(--shadow-md);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid var(--brand-500);
    outline-offset: 2px;
  }
}

.action-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 13px;
}

.action-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.action-title {
  color: var(--text);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.action-desc {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}

.action-arrow {
  margin-left: auto;
  flex: none;
  color: var(--faint);
  transition:
    transform 180ms var(--ease),
    color 180ms var(--ease);
}

.action-card:hover .action-arrow {
  transform: translateX(2px);
  color: var(--brand-600);
}

.tone-blue .action-icon {
  background: var(--brand-50);
  color: var(--brand-600);
}

.tone-green .action-icon {
  background: #e6f5ee;
  color: var(--success);
}

.tone-amber .action-icon {
  background: #fbf1e6;
  color: var(--warning);
}

.tone-red .action-icon {
  background: #fceaea;
  color: var(--danger);
}
</style>
