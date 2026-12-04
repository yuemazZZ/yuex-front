<template>
  <div class="p-2">
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="业务类型" prop="businessType">
              <el-select v-model="queryParams.businessType" placeholder="请选择业务类型" clearable>
                <el-option v-for="dict in biz_flow_business_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="发起人" prop="initiatorNickName">
              <el-input v-model="queryParams.initiatorNickName" placeholder="请输入发起人" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="流程标题" prop="title">
              <el-input v-model="queryParams.title" placeholder="请输入流程标题" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="请选择状态" clearable>
                <el-option v-for="dict in biz_flow_instance_status" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="发起时间">
              <el-date-picker
                v-model="dateRange"
                type="datetimerange"
                value-format="YYYY-MM-DD HH:mm:ss"
                range-separator="-"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
              <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>

    <el-card shadow="never">
      <template #header>
        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['flow:flowInstance:export']">导出</el-button>
          </el-col>
          <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="flowInstanceList">
        <el-table-column label="业务类型" align="center" prop="businessType" width="160">
          <template #default="scope">
            <dict-tag :options="biz_flow_business_type" :value="scope.row.businessType" />
          </template>
        </el-table-column>
        <el-table-column label="流程标题" align="center" prop="title" />
        <el-table-column label="发起人" align="center" prop="initiatorNickName" />
        <el-table-column label="状态" align="center" prop="status">
          <template #default="scope">
            <dict-tag :options="biz_flow_instance_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="当前节点" align="center" prop="currentNodeNames" show-overflow-tooltip />
        <el-table-column label="发起时间" align="center" prop="startTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.startTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="结束时间" align="center" prop="endTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.endTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" fixed="right" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="查看链路" placement="top">
              <el-button link type="primary" icon="Share" @click="handleChain(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="查看历史" placement="top">
              <el-button v-hasPermi="['flow:flowHistory:list']" link type="primary" icon="Clock" @click="handleHistory(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>

    <!-- 查看历史抽屉 -->
    <el-drawer v-model="historyVisible" title="流程历史" size="60%">
      <flow-chain :items="historyItems" :instance-id="historyInstanceId" />
    </el-drawer>

    <!-- 查看链路抽屉 -->
    <el-drawer v-model="chainVisible" title="审批链路" size="60%">
      <flow-chain :items="chainItems" :instance-id="chainInstanceId" />
    </el-drawer>
  </div>
</template>

<script setup name="FlowInstance" lang="ts">
import { getFlowChain } from '@/api/biz/flow';
import { listFlowInstance } from '@/api/biz/flow/flowInstance';
import { FlowInstanceQuery, FlowInstanceVO } from '@/api/biz/flow/flowInstance/types';
import { listFlowHistory } from '@/api/biz/flow/flowHistory';
import { listFlowNode } from '@/api/biz/flow/flowNode';
import { download } from '@/utils/request';
import { approveModeText, buildChainItems, FlowChainItem, formatTime, statusLabel } from '../components/flowChain';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const { biz_flow_instance_status, biz_flow_task_status, biz_flow_history_action, biz_flow_business_type } = toRefs<any>(
  proxy?.useDict('biz_flow_instance_status', 'biz_flow_task_status', 'biz_flow_history_action', 'biz_flow_business_type')
);

const flowInstanceList = ref<FlowInstanceVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);
const historyVisible = ref(false);
const chainVisible = ref(false);
const chainItems = ref<FlowChainItem[]>([]);
const historyItems = ref<FlowChainItem[]>([]);
/** 当前抽屉对应的实例ID（点击节点查看审批意见/附件用） */
const chainInstanceId = ref<string | number>();
const historyInstanceId = ref<string | number>();

const queryFormRef = ref<ElFormInstance>();
/** 发起时间范围（datetimerange 绑数组，watch 同步成 beginTime / endTime 字符串再查询） */
const dateRange = ref<[string, string] | null>(null);

const queryParams = ref<FlowInstanceQuery>({
  pageNum: 1,
  pageSize: 10,
  businessType: undefined,
  initiatorNickName: undefined,
  title: undefined,
  status: undefined,
  params: {}
});

// 时间选择器的数组值同步到接口入参（格式由 value-format 保证为 yyyy-MM-dd HH:mm:ss）
watch(dateRange, (range) => {
  queryParams.value.beginTime = range?.[0];
  queryParams.value.endTime = range?.[1];
});

/** 查询流程实例列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listFlowInstance(queryParams.value);
    flowInstanceList.value = res.rows;
    total.value = res.total;
  } catch {
    // 失败提示由 request 统一负责，列表置空避免残留上一次数据
    flowInstanceList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  dateRange.value = null;
  handleQuery();
};

/** 导出按钮操作 */
const handleExport = () => {
  download('/flow/flowInstance/export', queryParams.value, '流程实例.xlsx');
};

/** 是否展示结束节点（仅已通过/已撤销展示，进行中/已驳回不展示） */
const showEndNode = (status: string) => status === '1' || status === '3';

/** 加载流程节点（含开始/结束，按 nodeSort 排序） */
const loadNodes = async (definitionId: string | number) => {
  const nodeRes = await listFlowNode({ definitionId, pageNum: 1, pageSize: 1000 });
  return nodeRes.rows.sort((a, b) => Number(a.nodeSort) - Number(b.nodeSort));
};

/** 按节点快照构建历史链路，历史记录覆盖审批时间/意见（仅已通过/已撤销展示结束节点） */
const buildHistoryItems = async (row: FlowInstanceVO): Promise<FlowChainItem[]> => {
  const nodes = await loadNodes(row.definitionId);
  const historyRes = await listFlowHistory({ instanceId: row.instanceId, pageNum: 1, pageSize: 1000 });
  // 历史记录分组：nodeId 为空（发起/撤销）单独收集，其余按节点分组
  const historyByNode = new Map<string, any[]>();
  const noNodeHistory: any[] = [];
  historyRes.rows.forEach((h) => {
    if (h.nodeId != null) {
      const key = String(h.nodeId);
      const list = historyByNode.get(key) || [];
      list.push(h);
      historyByNode.set(key, list);
    } else {
      noNodeHistory.push(h);
    }
  });
  // 发起记录 / 撤销记录
  const submit = noNodeHistory.find((h) => h.action === 'submit');
  const cancel = noNodeHistory.find((h) => h.action === 'cancel');
  const items: FlowChainItem[] = nodes.map((n) => {
    if (n.nodeType === '0') {
      return {
        label: n.nodeName || '开始',
        subLabel: submit?.operatorNickName ? `发起人：${submit.operatorNickName}` : '',
        timeText: submit ? `发起于 ${formatTime(submit.createTime)}` : '',
        commentText: submit?.commentContent || '',
        type: 'start'
      };
    }
    if (n.nodeType === '2') {
      return {
        label: n.nodeName || '结束',
        subLabel: cancel?.operatorNickName ? `操作人：${cancel.operatorNickName}` : '',
        timeText: cancel ? `${formatTime(cancel.createTime)} 撤销` : '',
        commentText: cancel?.commentContent || '',
        type: 'end'
      };
    }
    const list = historyByNode.get(String(n.nodeId)) || [];
    const last = list[list.length - 1];
    const status = last ? historyActionStatus(last.action) : '5';
    // 历史节点逐条动作展示：操作人 / 动作 / 时间 / 意见（历史表没有指派时间，无法计算审批用时）
    const persons = list.map((h) => ({
      taskId: h.taskId,
      name: h.operatorNickName || '—',
      status: historyActionStatus(h.action),
      statusText: actionLabel(h.action),
      timeText: formatTime(h.createTime),
      comment: h.commentContent
    }));
    const sub = list
      .map((h) => [h.operatorNickName, actionLabel(h.action), formatTime(h.createTime), h.commentContent].filter(Boolean).join(' · '))
      .join(' / ');
    return {
      label: n.nodeName,
      subLabel: sub,
      // 节点快照上带审批方式，标注 单人 / 会签 / 或签
      modeText: approveModeText(n.approveMode),
      type: 'approval',
      status,
      statusText: statusLabel(status, biz_flow_task_status.value),
      persons
    };
  });
  return showEndNode(row.status) ? items : items.filter((it) => it.type !== 'end');
};

/** 历史操作类型 → 任务状态（用于节点配色） */
const historyActionStatus = (action: string) => {
  const map: Record<string, string> = { approve: '1', reject: '2', transfer: '3', cancel: '4' };
  return map[action] || '5';
};

/** 查看链路按钮操作（统一走 /flow/chain，不再依赖 flow:flowTask:list 权限） */
const handleChain = async (row: FlowInstanceVO) => {
  chainItems.value = [];
  chainInstanceId.value = row.instanceId;
  chainVisible.value = true;
  try {
    const res = await getFlowChain(row.instanceId);
    chainItems.value = buildChainItems(res.data || [], biz_flow_task_status.value);
  } catch {
    // 失败提示由 request 统一负责，抽屉保持空态
  }
};

/** 查看历史按钮操作（抽屉展示，箭头流转 + 审批时间/意见） */
const handleHistory = async (row: FlowInstanceVO) => {
  historyItems.value = [];
  historyInstanceId.value = row.instanceId;
  historyVisible.value = true;
  try {
    historyItems.value = await buildHistoryItems(row);
  } catch {
    // 失败提示由 request 统一负责，抽屉保持空态
  }
};

/** 历史操作类型中文标签（字典翻译） */
const actionLabel = (action: string) => {
  return biz_flow_history_action.value.find((d: any) => d.value === action)?.label || action;
};

onMounted(() => {
  getList();
});
</script>
