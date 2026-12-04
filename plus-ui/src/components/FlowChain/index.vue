<template>
  <div class="flow-chain">
    <template v-for="(item, index) in items" :key="index">
      <div class="flow-node" :class="[`type-${item.type}`, item.status ? `status-${item.status}` : '']" @click="emit('node-click', item, index)">
        <div class="flow-node-title">
          <span class="flow-node-name">{{ item.label }}</span>
          <span v-if="item.modeText" class="flow-node-mode">{{ item.modeText }}</span>
          <span v-if="item.statusText" class="flow-node-status">{{ item.statusText }}</span>
        </div>

        <!-- 审批节点：逐处理人展示 处理人 / 状态 / 时间 / 用时 / 审批意见 -->
        <template v-if="item.persons && item.persons.length">
          <div v-for="(person, personIndex) in item.persons" :key="personIndex" class="flow-person">
            <div class="flow-person-head">
              <span class="flow-person-name">{{ person.name }}</span>
              <span v-if="person.statusText" class="flow-person-state" :class="person.status ? `state-${person.status}` : ''">{{ person.statusText }}</span>
              <span v-if="person.timeText" class="flow-person-time">{{ person.timeText }}</span>
              <span v-if="person.durationText" class="flow-person-duration">{{ person.durationText }}</span>
            </div>
            <div v-if="person.comment" class="flow-person-comment">“{{ person.comment }}”</div>
          </div>
          <!-- 会签 / 或签 / 转办节点有多个处理人时，补一行节点总用时 -->
          <div v-if="item.durationText" class="flow-node-total">{{ item.durationText }}</div>
        </template>

        <!-- 开始 / 结束 / 历史节点：节点级时间与意见 -->
        <template v-else>
          <div v-if="item.timeText" class="flow-node-meta">{{ item.timeText }}</div>
          <div v-if="item.durationText" class="flow-node-meta">{{ item.durationText }}</div>
          <div v-if="item.commentText" class="flow-node-comment">“{{ item.commentText }}”</div>
          <div v-if="item.subLabel" class="flow-node-sub" :title="item.tooltip ?? item.subLabel">{{ item.subLabel }}</div>
        </template>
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
 * 纯展示组件，节点状态配色由 status 决定（对应字典 biz_flow_task_status）。
 * 审批节点优先渲染结构化的 persons（处理人/状态/时间/用时/意见）；
 * 没有 persons 的节点（开始/结束/历史/外部复用）回退渲染 subLabel。
 */

/** 单个处理人 */
interface FlowChainPerson {
  /** 处理人昵称 */
  name: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案 */
  statusText?: string;
  /** 时间：指派 → 处理 */
  timeText?: string;
  /** 用时 / 已等待时长 */
  durationText?: string;
  /** 本人审批意见 */
  comment?: string;
}

/** 链路节点 */
interface FlowChainItem {
  /** 节点名称 */
  label: string;
  /** 节点副标题（兜底文本） */
  subLabel?: string;
  /** 副标题悬停完整文本 */
  tooltip?: string;
  /** 审批方式标注：单人 / 会签 / 或签（仅审批节点有值） */
  modeText?: string;
  /** 节点类型：start 开始 / approval 审批 / end 结束 */
  type: string;
  /** 任务状态编码，用于配色 */
  status?: string;
  /** 任务状态文案 */
  statusText?: string;
  /** 审批节点处理人明细 */
  persons?: FlowChainPerson[];
  /** 节点级时间说明 */
  timeText?: string;
  /** 节点级总用时（多处理人时） */
  durationText?: string;
  /** 节点级意见（历史节点用） */
  commentText?: string;
}

defineProps<{ items: FlowChainItem[] }>();

const emit = defineEmits(['node-click']);
</script>

<style scoped>
.flow-chain {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 12px 0;
}
.flow-node {
  width: min(460px, 100%);
  box-sizing: border-box;
  padding: 12px 16px;
  border: 2px solid #c0c4cc;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
}
.flow-node-title {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px;
  text-align: center;
}
.flow-node-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
/* 审批方式小标签（单人 / 会签 / 或签） */
.flow-node-mode {
  display: inline-block;
  padding: 0 6px;
  font-size: 11px;
  font-weight: normal;
  line-height: 18px;
  color: #606266;
  background: #f0f2f5;
  border-radius: 4px;
}
/* 节点状态小标签 */
.flow-node-status {
  display: inline-block;
  padding: 0 6px;
  font-size: 11px;
  font-weight: normal;
  line-height: 18px;
  border-radius: 9px;
  background: #f0f2f5;
  color: #606266;
}
/* 处理人卡片 */
.flow-person {
  margin-top: 10px;
  padding: 8px 10px;
  background: #f7f8fa;
  border-radius: 6px;
}
.flow-person-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.flow-person-name {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}
.flow-person-state {
  padding: 0 6px;
  font-size: 11px;
  line-height: 18px;
  border-radius: 9px;
  background: #ebeef5;
  color: #606266;
}
.flow-person-state.state-1 {
  background: #f0f9eb;
  color: #67c23a;
}
.flow-person-state.state-0 {
  background: #fdf6ec;
  color: #e6a23c;
}
.flow-person-state.state-2 {
  background: #fef0f0;
  color: #f56c6c;
}
.flow-person-state.state-3 {
  background: #ecf5ff;
  color: #409eff;
}
.flow-person-state.state-4,
.flow-person-state.state-5,
.flow-person-state.state-6 {
  background: #f4f4f5;
  color: #909399;
}
.flow-person-time {
  font-size: 12px;
  color: #909399;
}
.flow-person-duration {
  padding: 0 6px;
  font-size: 11px;
  line-height: 18px;
  color: #606266;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}
.flow-person-comment {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: #303133;
  word-break: break-word;
  white-space: pre-wrap;
}
/* 开始 / 结束节点 */
.flow-node.type-start,
.flow-node.type-end {
  border-color: #909399;
  border-radius: 20px;
  background: #f4f4f5;
  text-align: center;
}
.flow-node-meta {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.5;
  color: #909399;
  text-align: center;
  word-break: break-word;
}
.flow-node-comment {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: #303133;
  text-align: left;
  word-break: break-word;
  white-space: pre-wrap;
}
.flow-node-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  /* 单行折叠，避免超长处理人 / 意见把节点撑高；完整内容悬停看 title */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flow-node-total {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  text-align: right;
}
/* 节点状态配色（以节点代表状态为准，处理人各自状态用 person-state） */
.flow-node.status-1 {
  border-color: #67c23a;
  background: #f0f9eb;
}
.flow-node.status-1 .flow-node-status {
  background: #e1f3d8;
  color: #67c23a;
}
.flow-node.status-0 {
  border-color: #e6a23c;
  background: #fdf6ec;
}
.flow-node.status-0 .flow-node-status {
  background: #faecd8;
  color: #e6a23c;
}
.flow-node.status-2 {
  border-color: #f56c6c;
  background: #fef0f0;
}
.flow-node.status-2 .flow-node-status {
  background: #fde2e2;
  color: #f56c6c;
}
.flow-node.status-3 {
  border-color: #409eff;
  background: #ecf5ff;
}
.flow-node.status-3 .flow-node-status {
  background: #d9ecff;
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
  background: #f0f2f5;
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
