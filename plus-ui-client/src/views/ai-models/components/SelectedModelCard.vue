<!-- 当前选型摘要：展示已选模型的身份、完整说明、能力标签与 token 上限 -->
<template>
  <article class="selected-card" aria-labelledby="selected-model-title">
    <span class="card-decoration" aria-hidden="true"></span>

    <header class="selected-head">
      <span class="eyebrow">
        <span class="eyebrow-bar" aria-hidden="true"></span>
        当前选型
      </span>
      <span class="active-flag">
        <el-icon :size="12" aria-hidden="true"><CircleCheckFilled /></el-icon>
        当前已选
      </span>
    </header>

    <div class="selected-identity">
      <span class="selected-emblem" aria-hidden="true">
        <el-icon :size="24"><Cpu /></el-icon>
      </span>
      <div class="selected-title-group">
        <h3 id="selected-model-title">{{ model.modelName || model.modelCode }}</h3>
        <div class="selected-meta">
          <span v-if="model.isDefault" class="default-tag">
            <el-icon :size="11" aria-hidden="true"><StarFilled /></el-icon>
            默认推荐
          </span>
          <code class="model-code" :title="`模型编码：${model.modelCode}`">{{ model.modelCode }}</code>
        </div>
      </div>
    </div>

    <p class="selected-desc" :class="{'is-empty': !description}">
      {{ description || '该模型暂无详细说明。' }}
    </p>

    <ModelCapabilities class="selected-caps" :model="model" size="md" label="已选模型能力" />

    <div class="selected-metrics">
      <div class="metric">
        <span class="metric-icon metric-icon--blue" aria-hidden="true">
          <el-icon :size="15"><Odometer /></el-icon>
        </span>
        <span class="metric-body">
          <span class="metric-label">上下文窗口</span>
          <span class="metric-value">
            {{ formatTokenLimit(model.contextWindow) }} <small>tokens</small>
          </span>
        </span>
      </div>
      <div class="metric">
        <span class="metric-icon metric-icon--violet" aria-hidden="true">
          <el-icon :size="15"><ChatLineRound /></el-icon>
        </span>
        <span class="metric-body">
          <span class="metric-label">最大输出</span>
          <span class="metric-value">
            {{ formatTokenLimit(model.maxOutputTokens) }} <small>tokens</small>
          </span>
        </span>
      </div>
    </div>

    <p class="selected-foot">
      <el-icon :size="13" aria-hidden="true"><InfoFilled /></el-icon>
      <span>切换模型后，新模型不支持的偏好开关会自动关闭，不会沿用旧状态。</span>
    </p>
  </article>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ChatLineRound, CircleCheckFilled, Cpu, InfoFilled, Odometer, StarFilled} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';
import {formatTokenLimit} from '../modelMeta';
import ModelCapabilities from './ModelCapabilities.vue';

const props = defineProps<{
  /** 当前选中的模型 */
  model: AiModelOptionVO;
}>();

/** 纯文本模型说明（不解析 HTML） */
const description = computed(() => (props.model.description || '').trim());
</script>

<style lang="scss" scoped>
.selected-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 24px 26px 22px;
  overflow: hidden;
  border: 1px solid #dbe7fb;
  border-radius: 22px;
  background:
    radial-gradient(360px 220px at 100% 0%, rgba(56, 189, 248, 0.16), transparent 68%),
    radial-gradient(300px 220px at 0% 100%, rgba(139, 92, 246, 0.1), transparent 70%),
    linear-gradient(160deg, #f7faff 0%, #ffffff 58%);
  box-shadow: var(--shadow-sm);
}

.card-decoration {
  position: absolute;
  top: -38px;
  right: -38px;
  width: 152px;
  height: 152px;
  border: 1px solid rgba(37, 99, 235, 0.12);
  border-radius: 50%;
  pointer-events: none;

  &::after {
    content: '';
    position: absolute;
    inset: 22px;
    border: 1px dashed rgba(37, 99, 235, 0.16);
    border-radius: 50%;
  }
}

.selected-head {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--brand-700);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  line-height: 1.4;
}

.eyebrow-bar {
  width: 3px;
  height: 12px;
  border-radius: 2px;
  background: linear-gradient(180deg, #38bdf8, #2563eb);
}

.active-flag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: var(--radius-pill);
  background: rgba(14, 159, 110, 0.08);
  color: #0b7d56;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
}

.selected-identity {
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
  margin-top: 16px;
}

.selected-emblem {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(145deg, #60a5fa 0%, #2563eb 52%, #6d28d9 120%);
  box-shadow:
    0 14px 26px -14px rgba(37, 99, 235, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  color: #ffffff;
}

.selected-title-group {
  min-width: 0;

  h3 {
    color: var(--text);
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.025em;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
}

.selected-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
}

.default-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border: 1px solid #fbe3b5;
  border-radius: var(--radius-pill);
  background: #fff7e6;
  color: #b45309;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;

  .el-icon {
    color: #f59e0b;
  }
}

.model-code {
  display: inline-block;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.045);
  color: var(--faint);
  font-family: var(--font-mono);
  font-size: 10.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.selected-desc {
  position: relative;
  margin-top: 14px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.75;
  overflow-wrap: anywhere;
  white-space: pre-line;

  &.is-empty {
    color: var(--placeholder);
    font-style: italic;
  }
}

.selected-caps {
  position: relative;
  margin-top: 14px;
}

.selected-metrics {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: auto;
  padding-top: 16px;
}

.metric {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 11px 12px;
  border: 1px solid rgba(219, 231, 251, 0.9);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.78);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.metric-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 10px;
}

.metric-icon--blue {
  background: #eef4ff;
  color: var(--brand-600);
}

.metric-icon--violet {
  background: #f4f0ff;
  color: #7c3aed;
}

.metric-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.metric-label {
  color: var(--faint);
  font-size: 11px;
  line-height: 1.4;
}

.metric-value {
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
  }
}

.selected-foot {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px dashed rgba(191, 219, 254, 0.9);
  color: var(--faint);
  font-size: 11.5px;
  line-height: 1.65;

  .el-icon {
    flex: none;
    margin-top: 2px;
    color: var(--brand-500);
  }
}

@media (max-width: 640px) {
  .selected-card {
    padding: 20px 18px;
    border-radius: 18px;
  }

  .selected-title-group h3 {
    font-size: 18px;
  }

  .selected-metrics {
    gap: 8px;
  }

  .metric {
    gap: 8px;
    padding: 9px 10px;
  }
}
</style>
