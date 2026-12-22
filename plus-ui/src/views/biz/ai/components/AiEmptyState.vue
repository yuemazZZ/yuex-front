<template>
  <div class="ai-empty" :class="`is-${tone}`">
    <div class="ai-empty__icon" aria-hidden="true">
      <el-icon :size="26"><component :is="icon" /></el-icon>
    </div>
    <div class="ai-empty__title">{{ title }}</div>
    <p v-if="description" class="ai-empty__desc">{{ description }}</p>
    <div v-if="$slots.default" class="ai-empty__actions">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component, PropType } from 'vue';

withDefaults(
  defineProps<{
    /** 空状态图标组件 */
    icon: Component;
    /** 空状态标题 */
    title: string;
    /** 空状态补充说明 */
    description?: string;
    /** 图标底色 */
    tone?: 'blue' | 'teal' | 'amber';
  }>(),
  { description: '', tone: 'blue' }
);
</script>

<style lang="scss" scoped>
.ai-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 34px 16px 38px;
  text-align: center;
}

.ai-empty__icon {
  position: relative;
  display: grid;
  place-items: center;
  width: 62px;
  height: 62px;
  margin-bottom: 14px;
  color: #2f86ff;
  border: 1px solid rgba(147, 197, 253, 0.5);
  border-radius: 20px;
  background: linear-gradient(145deg, #eef6ff 0%, #e8fbff 100%);
  box-shadow: 0 12px 24px -18px rgba(37, 99, 235, 0.55);
}

.ai-empty.is-teal .ai-empty__icon {
  color: #0f8f85;
  border-color: rgba(94, 234, 212, 0.55);
  background: linear-gradient(145deg, #ecfdf9 0%, #e6faf7 100%);
}

.ai-empty.is-amber .ai-empty__icon {
  color: #b7791f;
  border-color: rgba(253, 230, 138, 0.7);
  background: linear-gradient(145deg, #fffbeb 0%, #fff7e6 100%);
}

.ai-empty__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.ai-empty__desc {
  max-width: 420px;
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}

.ai-empty__actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

html.dark .ai-empty__icon {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: linear-gradient(145deg, rgba(37, 99, 235, 0.18) 0%, rgba(8, 145, 178, 0.14) 100%);
}

html.dark .ai-empty.is-teal .ai-empty__icon {
  color: #5eead4;
  border-color: rgba(45, 212, 191, 0.28);
  background: linear-gradient(145deg, rgba(13, 148, 136, 0.2) 0%, rgba(20, 184, 166, 0.12) 100%);
}

html.dark .ai-empty.is-amber .ai-empty__icon {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.28);
  background: linear-gradient(145deg, rgba(180, 83, 9, 0.22) 0%, rgba(217, 119, 6, 0.12) 100%);
}
</style>
