<template>
  <div class="cap-list" :class="`is-${size}`">
    <span v-for="cap in activeCaps" :key="cap.key" class="cap-chip" :class="`is-${cap.tone}`">
      <el-icon :size="size === 'sm' ? 12 : 13"><component :is="cap.icon" /></el-icon>
      <span>{{ size === 'sm' ? cap.shortLabel : cap.label }}</span>
    </span>
    <span v-if="!activeCaps.length && showEmpty" class="cap-chip is-neutral">
      <el-icon :size="12"><ChatLineRound /></el-icon>
      <span>{{ emptyText }}</span>
    </span>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue';
import { ChatLineRound } from '@element-plus/icons-vue';
import type { AiModelCapabilityFlags } from '@/api/biz/ai/model/types';
import { MODEL_CAPABILITIES } from '../shared/capabilities';

const props = withDefaults(
  defineProps<{
    /** 能力布尔标记（可直接传模型行 / 场景模型项） */
    flags: AiModelCapabilityFlags;
    /** 胶囊尺寸：表格内用 sm，场景配置用 md */
    size?: 'sm' | 'md';
    /** 没有任何扩展能力时是否展示占位标签 */
    showEmpty?: boolean;
    /** 空能力占位文案 */
    emptyText?: string;
  }>(),
  { size: 'sm', showEmpty: true, emptyText: '基础对话' }
);

/** 当前模型支持的能力标签（仅展示“支持”的能力） */
const activeCaps = computed(() => MODEL_CAPABILITIES.filter((cap) => Boolean(props.flags?.[cap.key])));
</script>

<style lang="scss" scoped>
.cap-list {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
}

.cap-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 23px;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid #d5e8ff;
  border-radius: 999px;
  color: #0b6bcb;
  background: #eaf4ff;
}

.cap-chip.is-sky {
  color: #0b6bcb;
  border-color: #d5e8ff;
  background: #eaf4ff;
}

.cap-chip.is-violet {
  color: #6d4bd8;
  border-color: #e3dcff;
  background: #f2efff;
}

.cap-chip.is-teal {
  color: #0c857f;
  border-color: #c9f2ec;
  background: #e6faf7;
}

.cap-chip.is-amber {
  color: #a16207;
  border-color: #fde9bd;
  background: #fff7e6;
}

.cap-chip.is-emerald {
  color: #15803d;
  border-color: #c8f4d8;
  background: #ecfdf3;
}

.cap-chip.is-neutral {
  color: var(--el-text-color-secondary);
  border-color: var(--el-border-color-lighter);
  background: var(--el-fill-color-light);
}

.cap-list.is-md .cap-chip {
  height: 25px;
  padding: 0 9px;
  font-size: 12px;
}

html.dark .cap-chip.is-sky {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(56, 132, 255, 0.14);
}

html.dark .cap-chip.is-violet {
  color: #c4b5fd;
  border-color: rgba(139, 92, 246, 0.3);
  background: rgba(124, 58, 237, 0.16);
}

html.dark .cap-chip.is-teal {
  color: #5eead4;
  border-color: rgba(45, 212, 191, 0.28);
  background: rgba(13, 148, 136, 0.18);
}

html.dark .cap-chip.is-amber {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.28);
  background: rgba(180, 83, 9, 0.18);
}

html.dark .cap-chip.is-emerald {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.26);
  background: rgba(22, 163, 74, 0.16);
}
</style>
