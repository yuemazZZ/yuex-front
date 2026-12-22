<!-- AI 模型页 Hero：深蓝渐变 + 青紫光效 + 轻量 CSS 插画，展示可用数量与当前选型摘要 -->
<template>
  <section class="hero" aria-labelledby="ai-hero-title">
    <span class="hero-orb hero-orb--cyan" aria-hidden="true"></span>
    <span class="hero-orb hero-orb--violet" aria-hidden="true"></span>

    <div class="hero-body">
      <p class="hero-eyebrow">
        <span class="eyebrow-dot" aria-hidden="true"></span>
        AXDXA AI · 模型中心
      </p>
      <h1 id="ai-hero-title">选择你的 <span class="hero-title-accent">AI 模型</span></h1>
      <p class="hero-desc">
        从下方可用模型中挑选最适合你的对话助手。对话功能即将上线，当前的选择与偏好会保存在本设备，接入后自动生效。
      </p>
      <div class="hero-chips">
        <span class="hero-chip">
          <el-icon :size="14" aria-hidden="true"><Grid /></el-icon>
          <span>可用模型</span>
          <strong>{{ countText }}</strong>
        </span>
        <span class="hero-chip hero-chip--selection">
          <el-icon :size="14" aria-hidden="true"><ChatDotRound /></el-icon>
          <span>当前选型</span>
          <strong class="hero-chip-value">{{ selectedName }}</strong>
        </span>
        <span class="hero-chip hero-chip--soon">
          <el-icon :size="14" aria-hidden="true"><Clock /></el-icon>
          <span>对话接入即将上线</span>
        </span>
      </div>
    </div>

    <div class="hero-art" aria-hidden="true">
      <span class="art-ring art-ring--outer"></span>
      <span class="art-ring art-ring--inner"></span>
      <span class="art-tile">
        <el-icon :size="38"><Opportunity /></el-icon>
      </span>
      <span class="art-spark art-spark--one"></span>
      <span class="art-spark art-spark--two"></span>
      <span class="art-float art-float--a">
        <el-icon :size="13"><Grid /></el-icon>
        多模型可选
      </span>
      <span class="art-float art-float--b">
        <el-icon :size="13"><Finished /></el-icon>
        偏好本地保存
      </span>
      <span class="art-float art-float--c">
        <el-icon :size="13"><ChatDotRound /></el-icon>
        对话即将上线
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {ChatDotRound, Clock, Finished, Grid, Opportunity} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';

const props = withDefaults(
  defineProps<{
    /** 可用模型数量 */
    modelCount: number;
    /** 当前选中的模型（未加载完成 / 无模型时为 null） */
    selectedModel: AiModelOptionVO | null;
    /** 是否正在加载模型列表 */
    loading?: boolean;
    /** 模型列表是否加载失败 */
    failed?: boolean;
  }>(),
  {loading: false, failed: false}
);

/** 可用模型数量文案 */
const countText = computed(() => {
  if (props.loading) return '加载中';
  if (props.failed) return '暂不可用';
  return `${props.modelCount} 个`;
});

/** 当前选型摘要文案 */
const selectedName = computed(() => {
  if (props.loading) return '加载中…';
  if (props.selectedModel) return props.selectedModel.modelName || props.selectedModel.modelCode;
  return '暂未选择';
});
</script>

<style lang="scss" scoped>
.hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  padding: 36px 38px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 24px;
  background:
    radial-gradient(560px 320px at 92% 4%, rgba(34, 211, 238, 0.44), transparent 68%),
    radial-gradient(440px 300px at 70% 112%, rgba(139, 92, 246, 0.44), transparent 68%),
    linear-gradient(118deg, #172554 0%, #1e3a8a 30%, #1d4ed8 62%, #2563eb 100%);
  box-shadow:
    0 28px 60px -34px rgba(30, 58, 138, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.16);
  color: #ffffff;
  isolation: isolate;

  /* 细网格 + 大圆环装饰 */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, transparent 1px);
    background-size: 34px 34px;
    mask-image: radial-gradient(ellipse 72% 92% at 78% 42%, #000 8%, transparent 74%);
    -webkit-mask-image: radial-gradient(ellipse 72% 92% at 78% 42%, #000 8%, transparent 74%);
    pointer-events: none;
  }

  &::after {
    content: '';
    position: absolute;
    top: -150px;
    right: -80px;
    z-index: 0;
    width: 380px;
    height: 380px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 50%;
    pointer-events: none;
  }
}

.hero-orb {
  position: absolute;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
}

.hero-orb--cyan {
  right: 120px;
  bottom: -160px;
  width: 280px;
  height: 280px;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.36), transparent 68%);
}

.hero-orb--violet {
  top: -130px;
  right: -80px;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(167, 139, 250, 0.4), transparent 68%);
}

.hero-body {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 11px 5px 9px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.86);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  line-height: 1.4;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.eyebrow-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #67e8f9;
  box-shadow:
    0 0 0 3px rgba(103, 232, 249, 0.18),
    0 0 12px 1px rgba(103, 232, 249, 0.8);
  animation: hero-pulse 2.8s ease-in-out infinite;
}

.hero h1 {
  margin-top: 16px;
  color: #ffffff;
  font-size: clamp(28px, 3.2vw, 40px);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.18;
  text-wrap: balance;
}

.hero-title-accent {
  background: linear-gradient(92deg, #a5f3fc 0%, #ffffff 48%, #ddd6fe 100%);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.hero-desc {
  max-width: 34em;
  margin-top: 12px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  line-height: 1.8;
}

.hero-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;
}

.hero-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  padding: 6px 11px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.74);
  font-size: 12px;
  line-height: 1.4;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);

  .el-icon {
    flex: none;
    color: #a5f3fc;
  }

  strong {
    color: #ffffff;
    font-weight: 600;
  }
}

.hero-chip-value {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-chip--soon {
  border-color: rgba(253, 230, 138, 0.34);
  background: rgba(253, 230, 138, 0.12);
  color: #fef3c7;

  .el-icon {
    color: #fde68a;
  }
}

/* ---------- 右侧插画 ---------- */
.hero-art {
  position: relative;
  z-index: 1;
  flex: none;
  width: 300px;
  height: 230px;
}

.art-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  border-radius: 50%;
  pointer-events: none;
}

.art-ring--outer {
  width: 224px;
  height: 224px;
  margin: -112px 0 0 -112px;
  border: 1px dashed rgba(255, 255, 255, 0.3);
  animation: hero-spin 42s linear infinite;
}

.art-ring--inner {
  width: 166px;
  height: 166px;
  margin: -83px 0 0 -83px;
  border: 1px solid rgba(255, 255, 255, 0.16);
}

.art-tile {
  position: absolute;
  top: 50%;
  left: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 104px;
  height: 104px;
  border-radius: 30px;
  background: linear-gradient(150deg, #ffffff 0%, #e0f2fe 55%, #dbeafe 100%);
  box-shadow:
    0 26px 50px -22px rgba(2, 6, 23, 0.65),
    0 0 0 8px rgba(255, 255, 255, 0.08),
    inset 0 1px 0 #ffffff;
  color: #2563eb;
  transform: translate(-50%, -50%) rotate(-6deg);
}

.art-spark {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.art-spark--one {
  top: 28px;
  right: 70px;
  width: 6px;
  height: 6px;
  background: #a5f3fc;
  box-shadow: 0 0 12px 2px rgba(165, 243, 252, 0.8);
}

.art-spark--two {
  right: 48px;
  bottom: 40px;
  width: 4px;
  height: 4px;
  background: #ddd6fe;
  box-shadow: 0 0 10px 2px rgba(221, 214, 254, 0.8);
}

.art-float {
  position: absolute;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.14);
  box-shadow: 0 10px 24px -14px rgba(2, 6, 23, 0.6);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  animation: hero-float 7s ease-in-out infinite;
}

.art-float--a {
  top: 16px;
  left: 6px;
}

.art-float--b {
  bottom: 24px;
  left: -4px;
  animation-delay: -2.4s;
}

.art-float--c {
  top: 44px;
  right: -6px;
  border-color: rgba(253, 230, 138, 0.34);
  background: rgba(253, 230, 138, 0.16);
  color: #fef3c7;
  animation-delay: -4.2s;
}

@keyframes hero-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes hero-float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-6px);
  }
}

@keyframes hero-pulse {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(103, 232, 249, 0.18),
      0 0 12px 1px rgba(103, 232, 249, 0.8);
  }

  50% {
    box-shadow:
      0 0 0 5px rgba(103, 232, 249, 0.08),
      0 0 16px 2px rgba(103, 232, 249, 0.7);
  }
}

@media (max-width: 980px) {
  .hero {
    padding: 30px 28px;
  }

  .hero-art {
    width: 250px;
    transform: scale(0.88);
    transform-origin: right center;
  }
}

@media (max-width: 860px) {
  .hero-art {
    display: none;
  }
}

@media (max-width: 640px) {
  .hero {
    gap: 0;
    padding: 24px 20px;
    border-radius: 20px;
  }

  .hero h1 {
    margin-top: 12px;
  }

  .hero-desc {
    font-size: 13px;
    line-height: 1.75;
  }

  .hero-chips {
    gap: 6px;
    margin-top: 16px;
  }

  .hero-chip {
    padding: 5px 9px;
    font-size: 11.5px;
  }

  .hero-chip-value {
    max-width: 130px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eyebrow-dot,
  .art-ring--outer,
  .art-float {
    animation: none;
  }
}
</style>
