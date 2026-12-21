<!-- 品牌标识：渐变字母标 + 产品名，供顶栏与认证页共用 -->
<template>
  <span class="brand-logo" :class="{ 'is-light': light, 'is-compact': compact }">
    <span class="brand-mark" aria-hidden="true">A</span>
    <span v-if="!compact" class="brand-text">
      <strong>Axdxa</strong>
      <em>用户端</em>
    </span>
  </span>
</template>

<script setup lang="ts">
defineProps({
  /** 深色/渐变底上使用（文字反白） */
  light: {
    type: Boolean,
    default: false
  },
  /** 只显示字母标 */
  compact: {
    type: Boolean,
    default: false
  }
});
</script>

<style lang="scss" scoped>
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-mark {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: linear-gradient(145deg, #60a5fa 0%, #2563eb 48%, #1e40af 100%);
  color: #ffffff;
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1;
  box-shadow: 0 8px 18px -8px rgba(37, 99, 235, 0.75);
}

.brand-text {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;

  strong {
    color: var(--text);
    font-size: 17px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
    white-space: nowrap;
  }

  em {
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--brand-50);
    color: var(--brand-700);
    font-size: 12px;
    font-style: normal;
    font-weight: 600;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
}

.brand-logo.is-light {
  .brand-mark {
    background: #ffffff;
    color: var(--brand-700);
    box-shadow: 0 8px 20px -10px rgba(2, 6, 23, 0.55);
  }

  .brand-text {
    strong {
      color: #ffffff;
    }

    em {
      background: rgba(255, 255, 255, 0.14);
      color: rgba(255, 255, 255, 0.86);
    }
  }
}
</style>
