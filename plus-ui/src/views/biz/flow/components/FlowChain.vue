<template>
  <div class="flow-chain">
    <template v-for="(item, index) in items" :key="index">
      <div class="flow-node" :class="[`type-${item.type}`, item.status ? `status-${item.status}` : '']" @click="emit('node-click', item, index)">
        <div class="flow-node-title">{{ item.label }}</div>
        <div v-if="item.subLabel" class="flow-node-sub">{{ item.subLabel }}</div>
        <div v-if="item.statusText" class="flow-node-status">{{ item.statusText }}</div>
      </div>
      <div v-if="index < items.length - 1" class="flow-arrow">
        <span class="flow-arrow-line"></span>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
interface FlowChainItem {
  label: string;
  subLabel?: string;
  type: string;
  status?: string;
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
.flow-node-sub {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  word-break: break-all;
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
