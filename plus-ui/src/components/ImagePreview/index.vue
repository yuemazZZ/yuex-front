<template>
  <div class="image-preview-list">
    <el-image
      v-for="(url, index) in realSrcList"
      :key="`${url}-${index}`"
      :src="url"
      :fit="fit"
      :style="`width:${realWidth};height:${realHeight};`"
      :preview-src-list="realSrcList"
      :initial-index="index"
      preview-teleported
    >
      <template #error>
        <div class="image-slot">
          <el-icon><picture-filled /></el-icon>
        </div>
      </template>
    </el-image>
  </div>
</template>

<script setup lang="ts">
import { propTypes } from '@/utils/propTypes';
import type { PropType } from 'vue';

/** Element Plus 图片填充方式 */
type ImageFit = 'fill' | 'contain' | 'cover' | 'none' | 'scale-down';

const props = defineProps({
  src: propTypes.string.def(''),
  width: {
    type: [Number, String],
    default: ''
  },
  height: {
    type: [Number, String],
    default: ''
  },
  /** 填充方式，证件照建议 contain 避免裁切 */
  fit: {
    type: String as PropType<ImageFit>,
    default: 'cover'
  }
});

/** 逗号分隔 URL 拆成列表，多图时全部展示缩略图 */
const realSrcList = computed(() => {
  if (!props.src) {
    return [];
  }
  return props.src
    .split(',')
    .map((item: string) => item.trim())
    .filter(Boolean);
});

const realWidth = computed(() => (typeof props.width == 'string' ? props.width : `${props.width}px`));

const realHeight = computed(() => (typeof props.height == 'string' ? props.height : `${props.height}px`));
</script>

<style lang="scss" scoped>
.image-preview-list {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 8px;
  vertical-align: top;
}

.el-image {
  border-radius: 5px;
  background-color: #ebeef5;
  box-shadow: 0 0 5px 1px #ccc;
  overflow: hidden;

  :deep(.el-image__inner) {
    transition: all 0.3s;
    cursor: pointer;

    &:hover {
      transform: scale(1.05);
    }
  }

  :deep(.image-slot) {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 100%;
    height: 100%;
    color: #909399;
    font-size: 30px;
  }
}
</style>
