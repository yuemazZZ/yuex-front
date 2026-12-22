<!-- 对话偏好：仅展示当前模型支持的能力开关，切换即时保存；不支持的开关不渲染 -->
<template>
  <article class="pref-card" aria-labelledby="pref-title">
    <header class="pref-head">
      <div class="pref-heading">
        <span class="pref-head-icon" aria-hidden="true">
          <el-icon :size="18"><SetUp /></el-icon>
        </span>
        <div class="pref-head-text">
          <h3 id="pref-title">对话偏好</h3>
          <p>仅对当前选中的模型生效，修改后自动保存。</p>
        </div>
      </div>
      <span v-if="storageAvailable" class="auto-save">
        <el-icon :size="12" aria-hidden="true"><CircleCheckFilled /></el-icon>
        自动保存
      </span>
    </header>

    <ul v-if="hasAnySwitch" class="pref-list">
      <li v-if="supportsWebSearch" class="pref-item">
        <span class="pref-item-icon pref-item-icon--cyan" aria-hidden="true">
          <el-icon :size="18"><Search /></el-icon>
        </span>
        <span class="pref-item-text">
          <span class="pref-item-title">联网搜索</span>
          <span class="pref-item-desc">允许模型检索实时信息后再回答，让答案更贴近当下。</span>
        </span>
        <el-switch
          class="pref-switch"
          :model-value="webSearch"
          aria-label="联网搜索"
          inline-prompt
          active-text="开"
          inactive-text="关"
          @update:model-value="onSwitchChange('webSearch', $event)"
        />
      </li>

      <li v-if="supportsThinking" class="pref-item">
        <span class="pref-item-icon pref-item-icon--violet" aria-hidden="true">
          <el-icon :size="18"><MagicStick /></el-icon>
        </span>
        <span class="pref-item-text">
          <span class="pref-item-title">深度思考</span>
          <span class="pref-item-desc">让模型先推演再作答，回答更严谨，响应可能稍慢。</span>
        </span>
        <el-switch
          class="pref-switch"
          :model-value="thinking"
          aria-label="深度思考"
          inline-prompt
          active-text="开"
          inactive-text="关"
          @update:model-value="onSwitchChange('thinking', $event)"
        />
      </li>
    </ul>

    <div v-else class="pref-empty">
      <span class="pref-empty-icon" aria-hidden="true">
        <el-icon :size="17"><InfoFilled /></el-icon>
      </span>
      <p>当前模型暂不支持联网搜索与深度思考。切换到支持这些能力的模型后，可在这里开启对应偏好。</p>
    </div>

    <p v-if="!storageAvailable" class="pref-warning">
      <el-icon :size="13" aria-hidden="true"><WarningFilled /></el-icon>
      <span>当前浏览器禁用了本地存储，选择仅在本次访问期间有效。</span>
    </p>

    <Transition name="pref-notice">
      <p v-if="clearedNotice" class="pref-cleared">
        <el-icon :size="13" aria-hidden="true"><InfoFilled /></el-icon>
        <span>{{ clearedNotice }}</span>
      </p>
    </Transition>

    <p class="pref-foot">
      <el-icon :size="13" aria-hidden="true"><Lock /></el-icon>
      <span>偏好仅保存在当前浏览器，不会改动账号或模型配置。</span>
    </p>
  </article>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {
  CircleCheckFilled,
  InfoFilled,
  Lock,
  MagicStick,
  Search,
  SetUp,
  WarningFilled
} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';
import {supportsSwitch, type PreferenceSwitchKey} from '../preferences';

const props = defineProps<{
  /** 当前选中的模型 */
  model: AiModelOptionVO;
  /** 联网搜索开关 */
  webSearch: boolean;
  /** 深度思考开关 */
  thinking: boolean;
  /** 本地存储是否可写 */
  storageAvailable: boolean;
  /** 自动关闭不支持开关后的提示文案 */
  clearedNotice: string;
}>();

const emit = defineEmits<{(e: 'toggle', key: PreferenceSwitchKey, value: boolean): void}>();

/** 当前模型是否支持联网搜索 */
const supportsWebSearch = computed(() => supportsSwitch(props.model, 'webSearch'));

/** 当前模型是否支持深度思考 */
const supportsThinking = computed(() => supportsSwitch(props.model, 'thinking'));

/** 是否至少有一个可展示的偏好开关 */
const hasAnySwitch = computed(() => supportsWebSearch.value || supportsThinking.value);

/**
 * 处理开关变化并向上抛出（父组件负责校验能力与持久化）
 * @param key 开关字段名
 * @param value el-switch 抛出的新值
 */
const onSwitchChange = (key: PreferenceSwitchKey, value: string | number | boolean) => {
  emit('toggle', key, Boolean(value));
};
</script>

<style lang="scss" scoped>
.pref-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 24px 26px 22px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 22px;
  background:
    radial-gradient(340px 200px at 100% 0%, rgba(56, 189, 248, 0.1), transparent 70%),
    linear-gradient(180deg, #ffffff 0%, #fbfdff 100%);
  box-shadow: var(--shadow-sm);
}

.pref-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
}

.pref-heading {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.pref-head-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid #dbe7fb;
  border-radius: 12px;
  background: linear-gradient(145deg, #f3f8ff 0%, #e8f1ff 100%);
  color: var(--brand-600);
}

.pref-head-text {
  min-width: 0;

  h3 {
    color: var(--text);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -0.015em;
    line-height: 1.4;
  }

  p {
    margin-top: 2px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
  }
}

.auto-save {
  flex: none;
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
  white-space: nowrap;
}

.pref-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 18px;
}

.pref-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: linear-gradient(180deg, #fbfdff 0%, #f8fafc 100%);
  transition:
    border-color 200ms var(--ease),
    background 200ms var(--ease),
    box-shadow 200ms var(--ease);

  &:hover {
    border-color: var(--brand-200);
    background: #f8fbff;
    box-shadow: 0 8px 20px -18px rgba(37, 99, 235, 0.45);
  }
}

.pref-item-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
}

.pref-item-icon--cyan {
  border: 1px solid #d5f6fb;
  background: linear-gradient(145deg, #ecfeff 0%, #cffafe 100%);
  color: #0e7490;
}

.pref-item-icon--violet {
  border: 1px solid #e7ddff;
  background: linear-gradient(145deg, #f5f3ff 0%, #ede9fe 100%);
  color: #6d28d9;
}

.pref-item-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.pref-item-title {
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.45;
}

.pref-item-desc {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.65;
}

.pref-switch {
  flex: none;
  margin-left: 4px;
  --el-switch-on-color: var(--brand-600);
  --el-switch-off-color: #cbd5e1;
}

.pref-empty {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 18px;
  padding: 15px 16px;
  border: 1px dashed var(--line-strong);
  border-radius: 14px;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.7;

  p {
    min-width: 0;
  }
}

.pref-empty-icon {
  flex: none;
  display: inline-flex;
  color: var(--brand-500);
  margin-top: 1px;
}

.pref-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 12px;
  padding: 9px 11px;
  border: 1px solid #fbe7c6;
  border-radius: 11px;
  background: #fff7e8;
  color: #92400e;
  font-size: 11.5px;
  line-height: 1.6;

  .el-icon {
    flex: none;
    margin-top: 2px;
  }
}

.pref-cleared {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid #d6e6ff;
  border-radius: 11px;
  background: #eef6ff;
  color: #1e40af;
  font-size: 12px;
  line-height: 1.6;

  .el-icon {
    flex: none;
    margin-top: 2px;
  }
}

.pref-notice-enter-active,
.pref-notice-leave-active {
  transition:
    opacity 200ms var(--ease),
    transform 200ms var(--ease);
}

.pref-notice-enter-from,
.pref-notice-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.pref-foot {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: auto;
  padding-top: 16px;
  color: var(--faint);
  font-size: 11.5px;
  line-height: 1.6;

  .el-icon {
    flex: none;
    margin-top: 2px;
  }
}

@media (max-width: 640px) {
  .pref-card {
    padding: 20px 18px;
    border-radius: 18px;
  }

  .pref-foot {
    margin-top: 4px;
    padding-top: 16px;
  }
}

@media (max-width: 420px) {
  .pref-item {
    gap: 10px;
    padding: 12px;
  }

  .pref-item-icon {
    width: 34px;
    height: 34px;
    border-radius: 10px;
  }

  .pref-switch {
    margin-left: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pref-item,
  .pref-notice-enter-active,
  .pref-notice-leave-active {
    transition: none;
  }
}
</style>
