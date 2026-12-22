<template>
  <section class="ai-hero">
    <span class="ai-hero__orb ai-hero__orb--one" aria-hidden="true"></span>
    <span class="ai-hero__orb ai-hero__orb--two" aria-hidden="true"></span>
    <span class="ai-hero__grid" aria-hidden="true"></span>

    <div class="ai-hero__main">
      <div class="ai-hero__icon" aria-hidden="true">
        <el-icon :size="28"><component :is="icon" /></el-icon>
      </div>
      <div class="ai-hero__text">
        <div class="ai-hero__eyebrow">
          <span class="ai-hero__pulse" aria-hidden="true"></span>
          <span>{{ eyebrow }}</span>
          <span v-if="badge" class="ai-hero__badge">{{ badge }}</span>
        </div>
        <h1 class="ai-hero__title">{{ title }}</h1>
        <p class="ai-hero__desc">{{ description }}</p>
      </div>
    </div>

    <div class="ai-hero__side">
      <div v-if="$slots.actions" class="ai-hero__actions">
        <slot name="actions"></slot>
      </div>
      <div v-if="stats.length" class="ai-hero__stats">
        <div v-for="item in stats" :key="item.label" class="ai-hero__stat" :class="`is-${item.tone || 'blue'}`">
          <span class="ai-hero__stat-value">{{ item.value }}</span>
          <span class="ai-hero__stat-label">{{ item.label }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Component, PropType } from 'vue';

/** 顶部概览统计项（数值由页面根据真实列表数据 / total 计算，不写死） */
type HeroStatTone = 'blue' | 'teal' | 'amber' | 'rose';

interface HeroStat {
  /** 统计名称 */
  label: string;
  /** 统计值 */
  value: string | number;
  /** 数值强调色 */
  tone?: HeroStatTone;
}

defineProps({
  /** 标题左侧图标组件 */
  icon: { type: Object as PropType<Component>, required: true },
  /** 标题上方的小标签文案 */
  eyebrow: { type: String, default: 'AI 能力中枢' },
  /** 小标签右侧的轻量徽标文案 */
  badge: { type: String, default: '' },
  /** 页面主标题 */
  title: { type: String, required: true },
  /** 页面说明 */
  description: { type: String, default: '' },
  /** 概览统计（基于真实数据） */
  stats: { type: Array as PropType<HeroStat[]>, default: () => [] }
});
</script>

<style lang="scss" scoped>
.ai-hero {
  --hero-title: #102a43;
  --hero-desc: #49647f;
  --hero-eyebrow: #0e7490;
  --hero-border: rgba(147, 197, 253, 0.55);
  --hero-stat-bg: rgba(255, 255, 255, 0.72);
  --hero-stat-border: rgba(255, 255, 255, 0.92);
  --hero-stat-label: #587492;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 20px 28px;
  overflow: hidden;
  padding: 26px 28px;
  margin-bottom: 14px;
  border: 1px solid var(--hero-border);
  border-radius: 20px;
  background:
    radial-gradient(120% 180% at 100% 0%, rgba(125, 211, 252, 0.46) 0%, rgba(125, 211, 252, 0) 46%),
    radial-gradient(120% 160% at 0% 100%, rgba(94, 234, 212, 0.36) 0%, rgba(94, 234, 212, 0) 48%),
    linear-gradient(118deg, #eef6ff 0%, #ecfbff 48%, #effdf8 100%);
  box-shadow:
    0 18px 38px -30px rgba(14, 116, 144, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.7);
}

.ai-hero__orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.ai-hero__orb--one {
  top: -120px;
  right: 10%;
  width: 220px;
  height: 220px;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, rgba(56, 189, 248, 0) 70%);
}

.ai-hero__orb--two {
  bottom: -160px;
  left: -90px;
  width: 260px;
  height: 260px;
  background: radial-gradient(circle, rgba(45, 212, 191, 0.3) 0%, rgba(45, 212, 191, 0) 70%);
}

.ai-hero__grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    linear-gradient(rgba(14, 116, 144, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(14, 116, 144, 0.055) 1px, transparent 1px);
  background-size: 28px 28px;
  -webkit-mask-image: linear-gradient(90deg, transparent 30%, #000 100%);
  mask-image: linear-gradient(90deg, transparent 30%, #000 100%);
}

.ai-hero__main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 18px;
  flex: 1 1 460px;
  min-width: 0;
}

.ai-hero__icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  color: #fff;
  border-radius: 20px;
  background: linear-gradient(140deg, #2f86ff 0%, #22b7d6 55%, #22c7a9 100%);
  box-shadow:
    0 14px 26px -12px rgba(14, 116, 144, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.ai-hero__text {
  min-width: 0;
}

.ai-hero__eyebrow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--hero-eyebrow);
}

.ai-hero__pulse {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);
}

.ai-hero__badge {
  padding: 2px 9px;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0;
  color: #0f766e;
  border: 1px solid rgba(45, 212, 191, 0.45);
  border-radius: 999px;
  background: rgba(240, 253, 250, 0.85);
}

.ai-hero__title {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: 0.01em;
  color: var(--hero-title);
}

.ai-hero__desc {
  max-width: 620px;
  margin: 7px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--hero-desc);
}

.ai-hero__side {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
  flex: 0 1 auto;
}

.ai-hero__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
}

.ai-hero__stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.ai-hero__stat {
  --stat-color: #1d5fbf;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 88px;
  padding: 8px 15px;
  border: 1px solid var(--hero-stat-border);
  border-radius: 13px;
  background: var(--hero-stat-bg);
  box-shadow: 0 8px 18px -16px rgba(15, 42, 74, 0.5);
  backdrop-filter: blur(6px);
}

.ai-hero__stat.is-teal {
  --stat-color: #0f8f85;
}

.ai-hero__stat.is-amber {
  --stat-color: #b7791f;
}

.ai-hero__stat.is-rose {
  --stat-color: #be4b5f;
}

.ai-hero__stat-value {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--stat-color);
  font-variant-numeric: tabular-nums;
}

.ai-hero__stat-label {
  font-size: 12px;
  line-height: 1.4;
  color: var(--hero-stat-label);
  white-space: nowrap;
}

html.dark .ai-hero {
  --hero-title: #eaf4ff;
  --hero-desc: #a9c1db;
  --hero-eyebrow: #7dd3fc;
  --hero-border: rgba(56, 189, 248, 0.22);
  --hero-stat-bg: rgba(15, 31, 50, 0.66);
  --hero-stat-border: rgba(125, 211, 252, 0.2);
  --hero-stat-label: #93aecb;
  background:
    radial-gradient(120% 180% at 100% 0%, rgba(14, 116, 144, 0.42) 0%, rgba(14, 116, 144, 0) 48%),
    radial-gradient(120% 160% at 0% 100%, rgba(15, 118, 110, 0.32) 0%, rgba(15, 118, 110, 0) 50%),
    linear-gradient(118deg, #101b2c 0%, #0d2334 52%, #0e282a 100%);
  box-shadow:
    0 18px 38px -28px rgba(0, 0, 0, 0.8),
    inset 0 1px 0 rgba(148, 197, 255, 0.08);
}

html.dark .ai-hero__badge {
  color: #7ee8d8;
  border-color: rgba(45, 212, 191, 0.3);
  background: rgba(15, 118, 110, 0.22);
}

html.dark .ai-hero__grid {
  background-image:
    linear-gradient(rgba(125, 211, 252, 0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(125, 211, 252, 0.07) 1px, transparent 1px);
}

html.dark .ai-hero__stat {
  --stat-color: #7cc4ff;
}

html.dark .ai-hero__stat.is-teal {
  --stat-color: #5eead4;
}

html.dark .ai-hero__stat.is-amber {
  --stat-color: #fcd34d;
}

html.dark .ai-hero__stat.is-rose {
  --stat-color: #fda4af;
}

@media (max-width: 900px) {
  .ai-hero {
    padding: 22px;
  }

  .ai-hero__side {
    align-items: flex-start;
    width: 100%;
  }

  .ai-hero__actions,
  .ai-hero__stats {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .ai-hero {
    padding: 18px;
    border-radius: 16px;
  }

  .ai-hero__main {
    align-items: flex-start;
    gap: 13px;
  }

  .ai-hero__icon {
    width: 52px;
    height: 52px;
    border-radius: 16px;
  }

  .ai-hero__title {
    font-size: 21px;
  }

  .ai-hero__stat {
    min-width: 78px;
    padding: 7px 12px;
  }

  .ai-hero__stat-value {
    font-size: 18px;
  }
}
</style>
