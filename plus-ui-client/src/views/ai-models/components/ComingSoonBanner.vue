<!-- 对话上线说明：明确当前仅支持选型与偏好，不提供假发送入口 -->
<template>
  <section class="soon" aria-labelledby="soon-title">
    <span class="soon-bg" aria-hidden="true"></span>
    <span class="soon-icon" aria-hidden="true">
      <el-icon :size="24"><ChatDotRound /></el-icon>
    </span>

    <div class="soon-copy">
      <div class="soon-title-row">
        <h3 id="soon-title">对话功能正在接入中</h3>
        <span class="soon-tag">
          <span class="soon-tag-dot" aria-hidden="true"></span>
          COMING SOON
        </span>
      </div>
      <p>
        当前页面仅用于模型选择与偏好设置，暂不提供对话。你选择的
        <strong>{{ modelName }}</strong>
        与开关偏好已保存在本机，对话接入后会自动沿用；若管理员调整了可用模型，将以最新列表为准。
      </p>
    </div>

    <div class="soon-art" aria-hidden="true">
      <span class="soon-bubble soon-bubble--one"></span>
      <span class="soon-bubble soon-bubble--two"></span>
      <el-icon class="soon-spark" :size="16"><MagicStick /></el-icon>
    </div>
  </section>
</template>

<script setup lang="ts">
import {ChatDotRound, MagicStick} from '@element-plus/icons-vue';

defineProps<{
  /** 当前选中的模型名称 */
  modelName: string;
}>();
</script>

<style lang="scss" scoped>
.soon {
  position: relative;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 22px 26px;
  overflow: hidden;
  border: 1px solid #d8e5fb;
  border-radius: 22px;
  background:
    radial-gradient(360px 160px at 92% 0%, rgba(56, 189, 248, 0.2), transparent 72%),
    radial-gradient(300px 160px at 8% 100%, rgba(139, 92, 246, 0.12), transparent 70%),
    linear-gradient(120deg, #f3f7ff 0%, #ffffff 48%, #f2fbff 100%);
  box-shadow: var(--shadow-sm);
}

.soon-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(37, 99, 235, 0.14) 1px, transparent 1px);
  background-size: 16px 16px;
  mask-image: linear-gradient(90deg, transparent 30%, #000 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 30%, #000 100%);
  opacity: 0.55;
  pointer-events: none;
}

.soon-icon {
  position: relative;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border-radius: 15px;
  background: linear-gradient(145deg, #3b82f6 0%, #2563eb 60%, #6d28d9 100%);
  box-shadow:
    0 14px 28px -14px rgba(37, 99, 235, 0.7),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  color: #ffffff;
}

.soon-copy {
  position: relative;
  flex: 1;
  min-width: 0;
}

.soon-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;

  h3 {
    color: var(--text);
    font-size: 15px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.45;
  }
}

.soon-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: 1px solid #cfe0fb;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.8);
  color: var(--brand-700);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1.5;
}

.soon-tag-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #38bdf8;
  box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.18);
}

.soon-copy p {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.8;
  overflow-wrap: anywhere;

  strong {
    color: var(--brand-700);
    font-weight: 600;
  }
}

.soon-art {
  position: relative;
  flex: none;
  width: 80px;
  height: 60px;
  margin-left: 4px;
}

.soon-bubble {
  position: absolute;
  border: 1px solid #cfe0fb;
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 10px 20px -16px rgba(37, 99, 235, 0.5);
}

.soon-bubble--one {
  top: 4px;
  left: 4px;
  width: 46px;
  height: 28px;
  border-radius: 14px 14px 14px 4px;

  &::before {
    content: '';
    position: absolute;
    top: 8px;
    left: 9px;
    width: 18px;
    height: 3px;
    border-radius: 2px;
    background: #bfdbfe;
    box-shadow: 0 6px 0 #dbeafe;
  }
}

.soon-bubble--two {
  right: 0;
  bottom: 2px;
  width: 38px;
  height: 24px;
  border-radius: 12px 12px 4px 12px;
  background: linear-gradient(145deg, #e0f2fe 0%, #dbeafe 100%);

  &::before {
    content: '';
    position: absolute;
    top: 8px;
    left: 9px;
    width: 14px;
    height: 3px;
    border-radius: 2px;
    background: #93c5fd;
    box-shadow: 0 5px 0 #bfdbfe;
  }
}

.soon-spark {
  position: absolute;
  top: -2px;
  right: 6px;
  color: #7c3aed;
}

@media (max-width: 640px) {
  .soon {
    align-items: flex-start;
    gap: 12px;
    padding: 18px 16px;
    border-radius: 18px;
  }

  .soon-icon {
    width: 42px;
    height: 42px;
    border-radius: 13px;
  }

  .soon-title-row h3 {
    font-size: 14px;
  }

  .soon-art {
    display: none;
  }
}
</style>
