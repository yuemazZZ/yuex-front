<template>
  <!-- 配了图标就展示图片，没配就用条目名称首字兜底，避免出现空白的破图 -->
  <img v-if="iconUrl" :src="iconUrl" class="entry-icon" :style="iconStyle" alt="" />
  <span v-else class="entry-icon entry-icon-fallback" :style="iconStyle">{{ name.charAt(0) }}</span>
</template>

<script setup name="EntryIcon" lang="ts">
const props = withDefaults(
  defineProps<{
    /** 图标地址；为空时回落到首字占位 */
    iconUrl?: string;
    /** 条目名称，用于生成占位字符 */
    name: string;
    /** 图标边长（px） */
    size?: number;
  }>(),
  {
    iconUrl: '',
    size: 26
  }
);

const iconStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.round(props.size * 0.5)}px`
}));
</script>

<style lang="scss" scoped>
.entry-icon {
  display: inline-block;
  border-radius: 4px;
  object-fit: cover;
  vertical-align: middle;
}

.entry-icon-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  font-weight: 500;
  line-height: 1;
}
</style>
