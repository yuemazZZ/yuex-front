<!-- 模型能力标签：只展示模型已支持的能力，带小图标与柔和配色；用 span + list 角色保证可合法放进模型卡片的按钮内 -->
<template>
  <span class="cap-list" :class="`cap-list--${size}`" role="list" :aria-label="label">
    <span
      v-for="cap in capabilities"
      :key="cap.field"
      class="cap"
      :class="`cap--${cap.tone}`"
      role="listitem"
    >
      <el-icon :size="12" aria-hidden="true"><component :is="cap.icon" /></el-icon>
      <span>{{ cap.label }}</span>
    </span>
    <span v-if="capabilities.length === 0" class="cap cap--neutral" role="listitem">
      <el-icon :size="12" aria-hidden="true"><ChatLineRound /></el-icon>
      <span>基础对话</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ChatLineRound} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';
import {getModelCapabilities} from '../modelMeta';

const props = withDefaults(
  defineProps<{
    /** 模型选项（能力字段直接来自接口） */
    model: AiModelOptionVO;
    /** 标签尺寸：卡片内用 sm，摘要区用 md */
    size?: 'sm' | 'md';
    /** 列表的无障碍名称 */
    label?: string;
  }>(),
  {size: 'sm', label: '模型能力'}
);

/** 当前模型已支持的能力标签 */
const capabilities = computed(() => getModelCapabilities(props.model));
</script>

<style lang="scss" scoped>
.cap-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cap {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 3px 8px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.45;
  white-space: nowrap;

  .el-icon {
    flex: none;
  }
}

.cap--blue {
  border-color: #dbe7fb;
  background: #eef4ff;
  color: #1d4ed8;
}

.cap--violet {
  border-color: #e7ddff;
  background: #f4f0ff;
  color: #6d28d9;
}

.cap--cyan {
  border-color: #cff5fb;
  background: #ecfeff;
  color: #0e7490;
}

.cap--teal {
  border-color: #c9f0e4;
  background: #ecfdf5;
  color: #0f766e;
}

.cap--amber {
  border-color: #fbe7c6;
  background: #fff7e8;
  color: #b45309;
}

.cap--neutral {
  border-color: var(--line);
  background: var(--surface-2);
  color: var(--muted);
}

.cap-list--md {
  gap: 7px;

  .cap {
    gap: 5px;
    padding: 4px 10px;
    font-size: 12px;
  }
}
</style>
