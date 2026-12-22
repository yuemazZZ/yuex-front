<!-- 模型列表异常态 / 空态：说明原因并提供重新加载入口 -->
<template>
  <div class="state-notice" :class="`state-notice--${type}`" :role="type === 'error' ? 'alert' : 'status'">
    <div class="state-visual" aria-hidden="true">
      <span class="state-ring state-ring--outer"></span>
      <span class="state-ring state-ring--inner"></span>
      <span class="state-icon">
        <el-icon :size="26">
          <WarningFilled v-if="type === 'error'" />
          <Box v-else />
        </el-icon>
      </span>
    </div>

    <h3 class="state-title">{{ title }}</h3>
    <p class="state-desc">{{ description }}</p>

    <el-button
      class="state-action"
      :type="type === 'error' ? 'primary' : 'default'"
      @click="emit('retry')"
    >
      <el-icon><RefreshRight /></el-icon>
      <span>重新加载</span>
    </el-button>
  </div>
</template>

<script setup lang="ts">
import {Box, RefreshRight, WarningFilled} from '@element-plus/icons-vue';

withDefaults(
  defineProps<{
    /** 提示类型：error 接口失败 / empty 模型列表为空 */
    type?: 'error' | 'empty';
    /** 标题 */
    title: string;
    /** 补充说明（纯文本） */
    description: string;
  }>(),
  {type: 'empty'}
);

const emit = defineEmits<{(e: 'retry'): void}>();
</script>

<style lang="scss" scoped>
.state-notice {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 24px 40px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 22px;
  background:
    radial-gradient(420px 200px at 50% -30%, rgba(56, 189, 248, 0.16), transparent 72%),
    radial-gradient(360px 180px at 82% 118%, rgba(139, 92, 246, 0.1), transparent 72%),
    var(--surface);
  box-shadow: var(--shadow-sm);
  text-align: center;
}

.state-notice--error {
  border-color: #f6dcdc;
  background:
    radial-gradient(420px 200px at 50% -30%, rgba(248, 113, 113, 0.14), transparent 72%),
    radial-gradient(360px 180px at 82% 118%, rgba(251, 146, 60, 0.08), transparent 72%),
    var(--surface);
}

.state-visual {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 92px;
  height: 92px;
  margin-bottom: 14px;
}

.state-ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.state-ring--outer {
  inset: 0;
  border: 1px dashed rgba(37, 99, 235, 0.24);
  animation: state-spin 28s linear infinite;
}

.state-ring--inner {
  inset: 12px;
  border: 1px solid rgba(37, 99, 235, 0.12);
}

.state-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  border-radius: 17px;
  background: linear-gradient(145deg, #f2f7ff 0%, #e0f2fe 100%);
  box-shadow:
    0 12px 26px -16px rgba(37, 99, 235, 0.55),
    inset 0 1px 0 #ffffff;
  color: var(--brand-600);
}

.state-notice--error {
  .state-ring--outer {
    border-color: rgba(220, 38, 38, 0.2);
  }

  .state-ring--inner {
    border-color: rgba(220, 38, 38, 0.1);
  }

  .state-icon {
    background: linear-gradient(145deg, #fff7f7 0%, #fee2e2 100%);
    box-shadow:
      0 12px 26px -16px rgba(220, 38, 38, 0.45),
      inset 0 1px 0 #ffffff;
    color: var(--danger);
  }
}

.state-title {
  position: relative;
  color: var(--text);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.4;
}

.state-desc {
  position: relative;
  max-width: 36em;
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.75;
}

.state-action {
  position: relative;
  margin-top: 20px;
}

@keyframes state-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .state-notice {
    padding: 34px 18px 30px;
    border-radius: 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .state-ring--outer {
    animation: none;
  }
}
</style>
