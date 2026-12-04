<template>
  <div class="flow-chain">
    <template v-for="(item, index) in items" :key="index">
      <div class="flow-node" :class="[`type-${item.type}`, item.status ? `status-${item.status}` : '']" @click="openNode(item, index)">
        <div class="flow-node-title">
          <span class="flow-node-name">{{ item.label }}</span>
          <span v-if="item.modeText" class="flow-node-mode">{{ item.modeText }}</span>
          <span v-if="item.statusText" class="flow-node-status">{{ item.statusText }}</span>
        </div>
        <!-- 折叠态：只展示审批人与用时；审批意见 / 附件点击后看详情 -->
        <span v-if="isClickable(item)" class="flow-node-detail">详情</span>

        <template v-if="item.persons && item.persons.length">
          <div v-for="(person, personIndex) in item.persons" :key="personIndex" class="flow-person">
            <span class="flow-person-name">{{ person.name }}</span>
            <span v-if="person.statusText" class="flow-person-state" :class="person.status ? `state-${person.status}` : ''">{{ person.statusText }}</span>
            <span v-if="person.durationText" class="flow-person-duration">{{ person.durationText }}</span>
          </div>
        </template>

        <!-- 开始 / 结束节点：定义页等未传 instanceId 的场景保留摘要 -->
        <div v-else-if="!instanceId && item.subLabel" class="flow-node-sub" :title="item.tooltip ?? item.subLabel">{{ item.subLabel }}</div>
      </div>
      <div v-if="index < items.length - 1" class="flow-arrow">
        <span class="flow-arrow-line"></span>
      </div>
    </template>

    <!-- 审批详情：意见 + 时间/用时 + 审批任务拓展（图片/附件/JSON） -->
    <el-dialog v-model="detailVisible" title="审批详情" width="620px" append-to-body>
      <div v-loading="detailLoading" class="flow-detail">
        <div class="flow-detail-head">
          <span class="flow-detail-node">{{ detailItem?.label }}</span>
          <span v-if="detailItem?.modeText" class="flow-detail-mode">{{ detailItem.modeText }}</span>
          <span v-if="detailItem?.statusText" class="flow-detail-status" :class="detailItem?.status ? `state-${detailItem.status}` : ''">{{ detailItem.statusText }}</span>
        </div>

        <template v-if="detailItem?.persons?.length">
          <div v-for="(person, personIndex) in detailItem.persons" :key="personIndex" class="flow-detail-person">
            <div class="flow-detail-person-head">
              <span class="flow-detail-name">{{ person.name }}</span>
              <span v-if="person.statusText" class="flow-detail-state" :class="person.status ? `state-${person.status}` : ''">{{ person.statusText }}</span>
              <span v-if="person.timeText" class="flow-detail-time">{{ person.timeText }}</span>
              <span v-if="person.durationText" class="flow-detail-duration">{{ person.durationText }}</span>
            </div>

            <div class="flow-detail-block">
              <div class="flow-detail-label">审批意见</div>
              <div v-if="person.comment" class="flow-detail-comment">“{{ person.comment }}”</div>
              <div v-else class="flow-detail-empty">未填写</div>
            </div>

            <div class="flow-detail-block">
              <div class="flow-detail-label">审批任务拓展</div>
              <template v-if="extsOf(person).length">
                <div v-for="ext in extsOf(person)" :key="ext.extId" class="flow-ext-item">
                  <div class="flow-ext-head">
                    <span class="flow-ext-name">{{ ext.fieldName }}</span>
                    <el-tag size="small" type="info">{{ extTypeText(ext.fieldType) }}</el-tag>
                    <span v-if="ext.remark" class="flow-ext-remark">{{ ext.remark }}</span>
                  </div>
                  <template v-if="ext.fieldType === 'image'">
                    <div class="flow-ext-images">
                      <el-image
                        v-for="(img, imgIndex) in splitValues(ext.fieldValue)"
                        :key="imgIndex"
                        :src="img"
                        :preview-src-list="splitValues(ext.fieldValue)"
                        :initial-index="imgIndex"
                        fit="cover"
                        class="flow-ext-image"
                      />
                    </div>
                  </template>
                  <template v-else-if="ext.fieldType === 'file'">
                    <div class="flow-ext-files">
                      <a v-for="(url, urlIndex) in splitValues(ext.fieldValue)" :key="urlIndex" :href="url" target="_blank" rel="noopener">{{ fileName(url) }}</a>
                    </div>
                  </template>
                  <pre v-else-if="ext.fieldType === 'json'" class="flow-ext-json">{{ prettyJson(ext.fieldValue) }}</pre>
                  <div v-else class="flow-ext-text">{{ ext.fieldValue }}</div>
                </div>
              </template>
              <div v-else class="flow-detail-empty">无</div>
            </div>
          </div>
        </template>

        <!-- 开始 / 结束 / 历史节点：节点级说明 -->
        <template v-else>
          <div v-if="detailItem?.timeText" class="flow-detail-line">{{ detailItem.timeText }}</div>
          <div v-if="detailItem?.subLabel" class="flow-detail-line">{{ detailItem.subLabel }}</div>
          <div v-if="detailItem?.commentText" class="flow-detail-block">
            <div class="flow-detail-label">意见</div>
            <div class="flow-detail-comment">“{{ detailItem.commentText }}”</div>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关 闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="FlowChain" lang="ts">
import { listTaskExtByInstance } from '@/api/biz/flow';
import type { FlowTaskExtVO } from '@/api/biz/flow/flowTaskExt/types';

/**
 * 审批链路展示组件（竖版流转图）
 *
 * 折叠态只展示「审批人 + 状态 + 用时」，避免链路被长审批意见撑开；
 * 点击节点（传了 instanceId 时）弹出审批详情：审批意见、指派/处理时间、用时、审批任务拓展（图片/附件/JSON）。
 *
 * 不传 instanceId 的场景（如流程定义页的节点预览）保持纯展示：点击仍只 emit node-click，不弹详情。
 */

/** 单个处理人 */
interface FlowChainPerson {
  /** 任务ID（匹配 taskExt 用） */
  taskId?: string | number;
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
  /** 节点副标题（无 instanceId 时的兜底展示） */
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
  /** 节点级总用时 */
  durationText?: string;
  /** 节点级意见（历史节点用） */
  commentText?: string;
}

const props = defineProps<{ items: FlowChainItem[]; instanceId?: string | number }>();

const emit = defineEmits(['node-click']);

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

/** 详情弹窗状态 */
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailItem = ref<FlowChainItem | null>(null);
/** 当前实例的全部审批任务拓展 */
const extList = ref<FlowTaskExtVO[]>([]);
/** 按实例缓存拓展数据，避免每次打开都请求 */
const extCache = new Map<string, FlowTaskExtVO[]>();

/** 是否有可展示的详情（处理人 / 节点级说明） */
const hasDetail = (item: FlowChainItem) => !!(item.persons?.length || item.timeText || item.commentText || item.subLabel);

/** 是否可点击查看详情：只有传了 instanceId 的流程场景才弹详情 */
const isClickable = (item: FlowChainItem) => !!props.instanceId && hasDetail(item);

/** 点击节点：保留 node-click（流程定义页用于编辑节点），有 instanceId 时加载并弹出审批详情 */
const openNode = async (item: FlowChainItem, index: number) => {
  emit('node-click', item, index);
  if (!isClickable(item)) return;
  detailItem.value = item;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const key = String(props.instanceId);
    let list = extCache.get(key);
    if (!list) {
      const res = await listTaskExtByInstance(props.instanceId as string | number);
      list = res.data || [];
      extCache.set(key, list);
    }
    extList.value = list;
  } catch {
    extList.value = [];
    proxy?.$modal.msgError('审批任务拓展加载失败，请稍后重试');
  } finally {
    detailLoading.value = false;
  }
};

/** 当前处理人的拓展数据（按 taskId 精确匹配） */
const extsOf = (person: FlowChainPerson): FlowTaskExtVO[] => {
  if (!person.taskId) return [];
  return extList.value.filter((ext) => String(ext.taskId) === String(person.taskId));
};

/** 拓展字段类型中文 */
const extTypeText = (type: string) => {
  const map: Record<string, string> = { text: '文本', image: '图片', file: '附件', json: 'JSON' };
  return map[type] || type || '其他';
};

/** 图片/附件值可能是 JSON 数组或逗号串；data URI 内含逗号，不能按逗号拆 */
const splitValues = (value?: string): string[] => {
  if (!value) return [];
  const raw = String(value).trim();
  if (raw.startsWith('data:')) return [raw];
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr.map((v) => String(v)).filter(Boolean);
  } catch {
    // 非 JSON，按逗号串处理
  }
  return raw
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

/** 从 URL 中取文件名用于附件展示 */
const fileName = (url: string) => {
  const clean = String(url).split('?')[0];
  const index = clean.lastIndexOf('/');
  return index >= 0 ? clean.slice(index + 1) : clean;
};

/** JSON 字段格式化展示 */
const prettyJson = (value?: string) => {
  if (!value) return '';
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
};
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
  position: relative;
  width: min(460px, 100%);
  box-sizing: border-box;
  padding: 12px 16px;
  border: 2px solid #c0c4cc;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: box-shadow 0.2s;
}
.flow-node:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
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
/* 右上角「详情」提示 */
.flow-node-detail {
  position: absolute;
  top: 10px;
  right: 12px;
  font-size: 12px;
  color: #409eff;
}
/* 折叠态处理人行：只展示审批人、状态、用时 */
.flow-person {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 6px 10px;
  background: #f7f8fa;
  border-radius: 6px;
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
.flow-person-duration {
  margin-left: auto;
  font-size: 12px;
  color: #606266;
}
/* 开始 / 结束节点 */
.flow-node.type-start,
.flow-node.type-end {
  border-color: #909399;
  border-radius: 20px;
  background: #f4f4f5;
  text-align: center;
}
.flow-node-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 节点状态配色（折叠态以节点代表状态为准） */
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
/* ===== 审批详情弹窗 ===== */
.flow-detail-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
}
.flow-detail-node {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.flow-detail-mode,
.flow-detail-status {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 10px;
  background: #f0f2f5;
  color: #606266;
}
.flow-detail-status.state-1 {
  background: #f0f9eb;
  color: #67c23a;
}
.flow-detail-status.state-0 {
  background: #fdf6ec;
  color: #e6a23c;
}
.flow-detail-status.state-2 {
  background: #fef0f0;
  color: #f56c6c;
}
.flow-detail-status.state-3 {
  background: #ecf5ff;
  color: #409eff;
}
.flow-detail-status.state-4,
.flow-detail-status.state-5,
.flow-detail-status.state-6 {
  background: #f4f4f5;
  color: #909399;
}
.flow-detail-person {
  padding: 12px 0;
  border-bottom: 1px dashed #ebeef5;
}
.flow-detail-person:last-child {
  border-bottom: none;
}
.flow-detail-person-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.flow-detail-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
.flow-detail-state {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 10px;
  background: #f0f2f5;
  color: #606266;
}
.flow-detail-state.state-1 {
  background: #f0f9eb;
  color: #67c23a;
}
.flow-detail-state.state-0 {
  background: #fdf6ec;
  color: #e6a23c;
}
.flow-detail-state.state-2 {
  background: #fef0f0;
  color: #f56c6c;
}
.flow-detail-state.state-3 {
  background: #ecf5ff;
  color: #409eff;
}
.flow-detail-state.state-4,
.flow-detail-state.state-5,
.flow-detail-state.state-6 {
  background: #f4f4f5;
  color: #909399;
}
.flow-detail-time {
  font-size: 12px;
  color: #909399;
}
.flow-detail-duration {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  color: #606266;
  background: #f7f8fa;
  border-radius: 4px;
}
.flow-detail-block {
  margin-top: 10px;
}
.flow-detail-label {
  margin-bottom: 4px;
  font-size: 12px;
  color: #909399;
}
.flow-detail-comment {
  padding: 8px 10px;
  font-size: 13px;
  line-height: 1.6;
  color: #303133;
  background: #f7f8fa;
  border-radius: 6px;
  word-break: break-word;
  white-space: pre-wrap;
}
.flow-detail-empty {
  font-size: 12px;
  color: #c0c4cc;
}
.flow-detail-line {
  margin-top: 8px;
  font-size: 13px;
  color: #606266;
}
.flow-ext-item {
  margin-top: 8px;
  padding: 8px 10px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
}
.flow-ext-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
}
.flow-ext-name {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
}
.flow-ext-remark {
  font-size: 12px;
  color: #909399;
}
.flow-ext-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.flow-ext-image {
  width: 80px;
  height: 80px;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}
.flow-ext-files {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.flow-ext-files a {
  font-size: 13px;
  color: #409eff;
  text-decoration: none;
  word-break: break-all;
}
.flow-ext-files a:hover {
  text-decoration: underline;
}
.flow-ext-json {
  max-height: 240px;
  margin: 0;
  padding: 8px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.5;
  color: #303133;
  background: #f7f8fa;
  border-radius: 4px;
}
.flow-ext-text {
  font-size: 13px;
  color: #303133;
  word-break: break-word;
  white-space: pre-wrap;
}
</style>
