<template>
  <section class="ai-section">
    <header class="ai-section__head">
      <span class="ai-section__index" aria-hidden="true">{{ index }}</span>
      <div class="ai-section__text">
        <h4 class="ai-section__title">{{ title }}</h4>
        <p v-if="hint" class="ai-section__hint">{{ hint }}</p>
      </div>
      <div v-if="$slots.extra" class="ai-section__extra">
        <slot name="extra"></slot>
      </div>
    </header>
    <div class="ai-section__body">
      <slot></slot>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps({
  /** 分组序号（如 01 / 02） */
  index: { type: String, default: '' },
  /** 分组标题 */
  title: { type: String, required: true },
  /** 分组说明 */
  hint: { type: String, default: '' }
});
</script>

<style lang="scss" scoped>
.ai-section {
  padding: 18px 18px 4px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 14px;
  background:
    linear-gradient(180deg, rgba(239, 246, 255, 0.55) 0%, rgba(255, 255, 255, 0) 64px),
    var(--el-bg-color);
}

.ai-section + .ai-section {
  margin-top: 14px;
}

.ai-section__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 16px;
}

.ai-section__index {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 22px;
  padding: 0 6px;
  margin-top: 1px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #1d6fe0;
  border: 1px solid rgba(147, 197, 253, 0.6);
  border-radius: 7px;
  background: linear-gradient(140deg, #eaf4ff 0%, #e6fbff 100%);
}

.ai-section__text {
  flex: 1;
  min-width: 0;
}

.ai-section__title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.6;
  color: var(--el-text-color-primary);
}

.ai-section__hint {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.ai-section__extra {
  flex: none;
}

.ai-section__body {
  min-width: 0;
}

html.dark .ai-section {
  background:
    linear-gradient(180deg, rgba(30, 58, 94, 0.32) 0%, rgba(255, 255, 255, 0) 64px),
    var(--el-bg-color);
}

html.dark .ai-section__index {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.32);
  background: rgba(56, 132, 255, 0.14);
}

@media (max-width: 640px) {
  .ai-section {
    padding: 14px 12px 2px;
  }
}
</style>
