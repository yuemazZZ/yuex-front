<template>
  <div class="flow-chain">
    <template v-for="(item, index) in items" :key="index">
      <div class="flow-node" :class="[`type-${item.type}`, item.status ? `status-${item.status}` : '']" @click="emit('node-click', item, index)">
        <div class="flow-node-title">
          {{ item.label }}
          <span v-if="item.modeText" class="flow-node-mode">{{ item.modeText }}</span>
        </div>
        <div v-if="item.subLabel" class="flow-node-sub" :title="item.tooltip ?? item.subLabel">{{ item.subLabel }}</div>
        <div v-if="item.statusText" class="flow-node-status">{{ item.statusText }}</div>
      </div>
      <div v-if="index < items.length - 1" class="flow-arrow">
        <span class="flow-arrow-line"></span>
      </div>
    </template>
  </div>
</template>

<script setup name="FlowChain" lang="ts">
/**
 * 审批链路展示组件（竖版流转图）
 *
 * 纯展示组件，节点状态配色由 status 决定（对应字典 biz_flow_task_status）
 */

/** 链路节点 */
interface FlowChainItem {
  /** 节点名称 */
  label: string;
  /** 节点副标题（处理人 / 时间 / 审批意见） */
  subLabel?: string;
  /** 副标题悬停时展示的完整文本（subLabel 被折叠截断时用） */
  tooltip?: string;
  /** 审批方式标注：单人 / 会签 / 或签（仅审批节点有值） */
  modeText?: string;
  /** 节点类型：start 开始 / approval 审批 / end 结束 */
  type: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案 */
  statusText?: string;
}

defineProps<{ items: FlowChainItem[] }>();

const emit = defineEmits(['node-click']);
</script>

<style scoped>
.flow-chain {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
}
.flow-node {
  width: 300px;
  padding: 10px 16px;
  border: 2px solid #c0c4cc;
  border-radius: 8px;
  background: #fff;
  text-align: center;
  cursor: pointer;
}
.flow-node-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
/* 审批方式小标签（单人 / 会签 / 或签），跟在节点名后面，不撑宽节点 */
.flow-node-mode {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: normal;
  line-height: 18px;
  color: #606266;
  background: #f0f2f5;
  border-radius: 4px;
  vertical-align: 1px;
}
.flow-node-sub {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  /* 单行折叠，避免超长处理人 / 意见把节点撑高；完整内容悬停看 title */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flow-node-status {
  font-size: 12px;
  margin-top: 4px;
}
/* 开始/结束节点 */
.flow-node.type-start,
.flow-node.type-end {
  border-color: #909399;
  border-radius: 20px;
  background: #f4f4f5;
}
/* 审批节点状态颜色 */
.flow-node.status-1 {
  border-color: #67c23a;
  background: #f0f9eb;
}
.flow-node.status-1 .flow-node-status {
  color: #67c23a;
}
.flow-node.status-0 {
  border-color: #e6a23c;
  background: #fdf6ec;
}
.flow-node.status-0 .flow-node-status {
  color: #e6a23c;
}
.flow-node.status-2 {
  border-color: #f56c6c;
  background: #fef0f0;
}
.flow-node.status-2 .flow-node-status {
  color: #f56c6c;
}
.flow-node.status-3 {
  border-color: #409eff;
  background: #ecf5ff;
}
.flow-node.status-3 .flow-node-status {
  color: #409eff;
}
.flow-node.status-5,
.flow-node.status-6,
.flow-node.status-4 {
  border-color: #dcdfe6;
  background: #fafafa;
}
.flow-node.status-5 .flow-node-status,
.flow-node.status-6 .flow-node-status,
.flow-node.status-4 .flow-node-status {
  color: #c0c4cc;
}
/* 竖版箭头 */
.flow-arrow {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 2px 0;
}
.flow-arrow-line {
  width: 2px;
  height: 22px;
  background: #c0c4cc;
  position: relative;
}
.flow-arrow-line::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 50%;
  transform: translateX(-50%);
  border: 5px solid transparent;
  border-top-color: #c0c4cc;
}
</style>
