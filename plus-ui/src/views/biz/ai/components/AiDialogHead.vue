<template>
  <div class="ai-dialog-head">
    <span class="ai-dialog-head__icon" :class="`is-${tone}`" aria-hidden="true">
      <el-icon :size="19"><component :is="icon" /></el-icon>
    </span>
    <div class="ai-dialog-head__text">
      <div class="ai-dialog-head__title">
        <span>{{ title }}</span>
        <slot name="badge"></slot>
      </div>
      <div v-if="subtitle" class="ai-dialog-head__subtitle">{{ subtitle }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component, PropType } from 'vue';

defineProps({
  /** 标题左侧图标组件 */
  icon: { type: Object as PropType<Component>, required: true },
  /** 标题 */
  title: { type: String, required: true },
  /** 副标题/说明 */
  subtitle: { type: String, default: '' },
  /** 图标底色 */
  tone: { type: String as PropType<'blue' | 'teal' | 'violet' | 'amber'>, default: 'blue' }
});
</script>

<style lang="scss" scoped>
.ai-dialog-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding-right: 28px;
}

.ai-dialog-head__icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  color: #fff;
  border-radius: 12px;
  background: linear-gradient(140deg, #2f86ff 0%, #2ab6d9 100%);
  box-shadow: 0 10px 18px -12px rgba(37, 99, 235, 0.75);
}

.ai-dialog-head__icon.is-teal {
  background: linear-gradient(140deg, #0ea5a5 0%, #22c7a9 100%);
  box-shadow: 0 10px 18px -12px rgba(13, 148, 136, 0.75);
}

.ai-dialog-head__icon.is-violet {
  background: linear-gradient(140deg, #7c5cff 0%, #a78bfa 100%);
  box-shadow: 0 10px 18px -12px rgba(109, 75, 216, 0.75);
}

.ai-dialog-head__icon.is-amber {
  background: linear-gradient(140deg, #f59e0b 0%, #fbbf24 100%);
  box-shadow: 0 10px 18px -12px rgba(217, 119, 6, 0.75);
}

.ai-dialog-head__text {
  min-width: 0;
}

.ai-dialog-head__title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--el-text-color-primary);
}

.ai-dialog-head__subtitle {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}
</style>
