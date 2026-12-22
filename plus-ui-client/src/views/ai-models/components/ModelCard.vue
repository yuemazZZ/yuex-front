<!-- 模型选择卡片：整卡为按钮，支持键盘操作；选中态含渐变描边、柔光底与勾选标记 -->
<template>
  <button
    type="button"
    class="model-card"
    :class="[`accent-${accent}`, {'is-selected': selected}]"
    :aria-pressed="selected"
    @click="emit('select', model)"
  >
    <span class="card-top">
      <span class="emblem" aria-hidden="true">
        <el-icon :size="21"><Cpu /></el-icon>
      </span>
      <span v-if="model.isDefault" class="default-badge">
        <el-icon :size="11" aria-hidden="true"><StarFilled /></el-icon>
        默认推荐
      </span>
      <span class="select-mark" :class="{'is-on': selected}" aria-hidden="true">
        <el-icon v-if="selected" :size="13"><Check /></el-icon>
      </span>
    </span>

    <span class="model-name">{{ model.modelName || model.modelCode }}</span>
    <span class="model-desc" :class="{'is-empty': !description}" :title="description || undefined">
      {{ description || '暂无模型说明' }}
    </span>

    <ModelCapabilities class="card-caps" :model="model" />

    <span class="model-stats">
      <span class="stat">
        <span class="stat-label">上下文窗口</span>
        <span class="stat-value">
          {{ formatTokenLimit(model.contextWindow) }}<small>tokens</small>
        </span>
      </span>
      <span class="stat-divider" aria-hidden="true"></span>
      <span class="stat">
        <span class="stat-label">最大输出</span>
        <span class="stat-value">
          {{ formatTokenLimit(model.maxOutputTokens) }}<small>tokens</small>
        </span>
      </span>
    </span>
  </button>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Check, Cpu, StarFilled} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';
import {formatTokenLimit} from '../modelMeta';
import ModelCapabilities from './ModelCapabilities.vue';

const props = withDefaults(
  defineProps<{
    /** 模型选项 */
    model: AiModelOptionVO;
    /** 是否为当前选中模型 */
    selected: boolean;
    /** 图标配色序号（0-3），仅用于网格内的视觉区分 */
    accent?: number;
  }>(),
  {accent: 0}
);

const emit = defineEmits<{(e: 'select', model: AiModelOptionVO): void}>();

/** 纯文本模型说明（仅做文本展示，不解析 HTML） */
const description = computed(() => (props.model.description || '').trim());
</script>

<style lang="scss" scoped>
.model-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 20px 22px 16px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  color: var(--text);
  text-align: left;
  cursor: pointer;
  isolation: isolate;
  transition:
    transform 220ms var(--ease),
    box-shadow 220ms var(--ease),
    border-color 220ms var(--ease),
    background 220ms var(--ease);

  /* 选中时右上角的柔光 */
  &::before {
    content: '';
    position: absolute;
    top: -80px;
    right: -60px;
    z-index: 0;
    width: 220px;
    height: 200px;
    border-radius: 50%;
    background: radial-gradient(closest-side, rgba(56, 189, 248, 0.2), transparent 72%);
    opacity: 0;
    pointer-events: none;
    transition: opacity 240ms var(--ease);
  }

  &:hover {
    transform: translateY(-3px);
    border-color: var(--brand-200);
    box-shadow: var(--shadow-md);
  }

  &:active {
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid var(--brand-500);
    outline-offset: 2px;
  }

  &.is-selected {
    border-color: transparent;
    background:
      linear-gradient(180deg, #f4f8ff 0%, #ffffff 46%) padding-box,
      linear-gradient(135deg, #2563eb 0%, #38bdf8 52%, #8b5cf6 100%) border-box;
    box-shadow:
      0 20px 42px -26px rgba(37, 99, 235, 0.55),
      0 2px 8px rgba(37, 99, 235, 0.08);
  }

  &.is-selected::before {
    opacity: 1;
  }

  &.is-selected:hover {
    transform: translateY(-3px);
    box-shadow:
      0 24px 48px -26px rgba(37, 99, 235, 0.62),
      0 2px 8px rgba(37, 99, 235, 0.1);
  }

  &:hover .emblem {
    transform: scale(1.04) rotate(-3deg);
  }
}

.card-top,
.model-name,
.model-desc,
.card-caps,
.model-stats {
  position: relative;
  z-index: 1;
}

.card-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.emblem {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 13px;
  background: linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #1d4ed8 100%);
  box-shadow:
    0 10px 20px -12px rgba(37, 99, 235, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  color: #ffffff;
  transition: transform 220ms var(--ease);
}

.accent-1 .emblem {
  background: linear-gradient(145deg, #c4b5fd 0%, #8b5cf6 55%, #6d28d9 100%);
  box-shadow:
    0 10px 20px -12px rgba(124, 58, 237, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.accent-2 .emblem {
  background: linear-gradient(145deg, #67e8f9 0%, #06b6d4 55%, #0e7490 100%);
  box-shadow:
    0 10px 20px -12px rgba(6, 182, 212, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.accent-3 .emblem {
  background: linear-gradient(145deg, #5eead4 0%, #14b8a6 55%, #0f766e 100%);
  box-shadow:
    0 10px 20px -12px rgba(20, 184, 166, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.default-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border: 1px solid #fbe3b5;
  border-radius: var(--radius-pill);
  background: linear-gradient(180deg, #fffdf6 0%, #fff7e6 100%);
  color: #b45309;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.5;

  .el-icon {
    color: #f59e0b;
  }
}

.select-mark {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-left: auto;
  border: 1.5px solid var(--line-strong);
  border-radius: 50%;
  background: var(--surface);
  color: #ffffff;
  transition:
    border-color 200ms var(--ease),
    background 200ms var(--ease),
    box-shadow 200ms var(--ease),
    transform 200ms var(--ease);

  &.is-on {
    border-color: transparent;
    background: linear-gradient(145deg, #3b82f6 0%, #2563eb 55%, #7c3aed 100%);
    box-shadow:
      0 6px 14px -6px rgba(37, 99, 235, 0.75),
      inset 0 1px 0 rgba(255, 255, 255, 0.35);
    transform: scale(1.02);
  }
}

.model-card:hover .select-mark:not(.is-on) {
  border-color: var(--brand-500);
  background: var(--brand-50);
}

.model-name {
  display: block;
  color: var(--text);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.model-desc {
  display: -webkit-box;
  flex: 1;
  min-height: 3.25em;
  margin-top: 7px;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
  overflow-wrap: anywhere;
  white-space: pre-line;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;

  &.is-empty {
    color: var(--placeholder);
    font-style: italic;
  }
}

.card-caps {
  margin-top: 14px;
}

.model-stats {
  display: flex;
  align-items: stretch;
  gap: 12px;
  margin-top: 16px;
  padding: 11px 13px;
  border: 1px solid #edf1f7;
  border-radius: 13px;
  background: var(--surface-2);
  transition:
    background 220ms var(--ease),
    border-color 220ms var(--ease);
}

.model-card.is-selected .model-stats {
  border-color: #dbe7fb;
  background: rgba(238, 244, 255, 0.72);
}

.stat {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.stat-label {
  color: var(--faint);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.45;
}

.stat-value {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  color: var(--text);
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
  line-height: 1.35;

  small {
    color: var(--faint);
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.02em;
  }
}

.stat-divider {
  flex: none;
  width: 1px;
  background: linear-gradient(180deg, transparent, var(--line-strong), transparent);
}

@media (max-width: 420px) {
  .model-card {
    padding: 18px 18px 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .model-card,
  .model-card::before,
  .emblem,
  .select-mark {
    transition: none;
  }

  .model-card:hover,
  .model-card.is-selected:hover {
    transform: none;
  }

  .model-card:hover .emblem {
    transform: none;
  }
}
</style>
