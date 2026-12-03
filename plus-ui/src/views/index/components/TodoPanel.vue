<template>
  <el-card shadow="never" class="todo-panel">
    <template #header>
      <div class="panel-header">
        <span>{{ title }}</span>
        <div class="panel-actions">
          <!-- 待看条数：右侧红色小角标，count 为 0 时不渲染 -->
          <span v-if="count" class="panel-count">{{ count > 99 ? '99+' : count }}</span>
          <el-link type="primary" :underline="false" @click="goMore">更多 ></el-link>
        </div>
      </div>
    </template>

    <div v-loading="loading" class="todo-list">
      <el-empty v-if="!loading && !list.length" :image-size="60" :description="emptyText" />
      <div
        v-for="(row, index) in list"
        :key="row[rowKey] ?? index"
        class="todo-item"
        :class="{ 'is-clickable': clickable }"
        @click="clickable && emit('row-click', row)"
      >
        <div class="todo-main">
          <slot :row="row" />
        </div>
        <el-icon v-if="clickable" class="todo-arrow"><ArrowRight /></el-icon>
      </div>
    </div>
  </el-card>
</template>

<script setup name="TodoPanel" lang="ts">
import { useRouter } from 'vue-router';

/**
 * 首页待办面板
 *
 * 只负责「标题 + 更多链接 + 列表外壳 + 空态」，行内展示内容由默认插槽决定，
 * 流程待办与消息通知两个面板共用
 */
const props = withDefaults(
  defineProps<{
    /** 卡片标题 */
    title: string;
    /** 列表数据 */
    list: any[];
    /** 加载状态 */
    loading?: boolean;
    /** 「更多」跳转的目标路由路径 */
    morePath: string;
    /** 空态文案 */
    emptyText?: string;
    /** 行数据中用作 key 的字段名 */
    rowKey?: string;
    /** 整行是否可点击（为 true 时点击行会触发 row-click） */
    clickable?: boolean;
    /** 待看总条数（列表接口返回的 total，非当前页条数），0 或未传不显示红点 */
    count?: number;
  }>(),
  {
    loading: false,
    emptyText: '暂无待办',
    rowKey: 'id',
    clickable: false,
    count: 0
  }
);

const emit = defineEmits<{
  /** 行被点击 */
  (e: 'row-click', row: any): void;
}>();

const router = useRouter();

/** 「更多」按钮操作 */
const goMore = () => {
  router.push(props.morePath);
};
</script>

<style lang="scss" scoped>
.todo-panel {
  // 撑满 el-col（el-row 是 flex、默认 align-items: stretch，el-col 已被拉伸到本行最高），
  // 于是三块面板的卡片外框高度由最高的那块决定 —— 条数、空态差异都不会让它们高低不齐
  height: 100%;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  // 锁定卡头高度：角标出现/消失（三块面板的 count 各自可能是 0）都不改变卡头高度，
  // 卡头等高是卡片等高的前提
  height: 24px;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.panel-count {
  display: inline-block;
  padding: 0 6px;
  border-radius: 8px;
  background-color: var(--el-color-danger);
  color: #fff;
  font-size: 12px;
  // 16px < 卡头的 24px，角标不会把卡头顶高
  line-height: 16px;
}

.todo-list {
  // 固定最小高度，避免左右两个面板因空态与有数据的高度差而高低不齐
  min-height: 200px;
}

.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 4px;
  border-bottom: 1px solid var(--el-border-color-lighter);

  &:last-child {
    border-bottom: none;
  }

  &.is-clickable {
    cursor: pointer;

    &:hover {
      background-color: var(--el-fill-color-light);
    }
  }
}

.todo-main {
  flex: 1;
  min-width: 0;
}

.todo-arrow {
  flex-shrink: 0;
  color: var(--el-text-color-placeholder);
}
</style>
