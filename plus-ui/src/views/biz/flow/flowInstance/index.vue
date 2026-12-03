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
          <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="flowInstanceList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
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
    <!-- 添加或修改流程实例对话框 -->
    <el-dialog :title="dialog.title" v-model="dialog.visible" width="500px" append-to-body>
      <el-form ref="flowInstanceFormRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="流程定义ID" prop="definitionId">
          <el-input v-model="form.definitionId" placeholder="请输入流程定义ID" />
        </el-form-item>
        <el-form-item label="业务主键ID" prop="businessId">
          <el-input v-model="form.businessId" placeholder="请输入业务主键ID" />
        </el-form-item>
        <el-form-item label="流程标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入流程标题" />
        </el-form-item>
        <el-form-item label="发起人ID" prop="initiatorId">
          <el-input v-model="form.initiatorId" placeholder="请输入发起人ID" />
        </el-form-item>
        <el-form-item label="当前节点ID集合" prop="currentNodeIds">
          <el-input v-model="form.currentNodeIds" type="textarea" placeholder="请输入内容" />
        </el-form-item>
        <el-form-item label="发起时间" prop="startTime">
          <el-date-picker clearable v-model="form.startTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择发起时间">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker clearable v-model="form.endTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择结束时间">
          </el-date-picker>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 查看历史抽屉 -->
    <el-drawer v-model="historyVisible" title="流程历史" size="60%">
      <flow-chain :items="historyItems" />
    </el-drawer>

    <!-- 查看链路抽屉 -->
    <el-drawer v-model="chainVisible" title="审批链路" size="60%">
      <flow-chain :items="chainItems" />
    </el-drawer>
  </div>
</template>

<script setup name="FlowInstance" lang="ts">
import { addFlowInstance, delFlowInstance, getFlowInstance, listFlowInstance, updateFlowInstance } from '@/api/biz/flow/flowInstance';
import { FlowInstanceForm, FlowInstanceQuery, FlowInstanceVO } from '@/api/biz/flow/flowInstance/types';
import { listFlowHistory } from '@/api/biz/flow/flowHistory';
import { listFlowNode } from '@/api/biz/flow/flowNode';
import { listFlowTask } from '@/api/biz/flow/flowTask';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_flow_instance_status, biz_flow_task_status, biz_flow_history_action, biz_flow_business_type } = toRefs<any>(
  proxy?.useDict('biz_flow_instance_status', 'biz_flow_task_status', 'biz_flow_history_action', 'biz_flow_business_type')
);

const flowInstanceList = ref<FlowInstanceVO[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);
const historyVisible = ref(false);
const chainVisible = ref(false);
const chainItems = ref<any[]>([]);
const historyItems = ref<any[]>([]);

const queryFormRef = ref<ElFormInstance>();
const flowInstanceFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: FlowInstanceForm = {
  instanceId: undefined,
  definitionId: undefined,
  businessType: undefined,
  businessId: undefined,
  title: undefined,
  initiatorId: undefined,
  status: undefined,
  currentNodeIds: undefined,
  startTime: undefined,
  endTime: undefined
};
const data = reactive<PageData<FlowInstanceForm, FlowInstanceQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    businessType: undefined,
    initiatorNickName: undefined,
    title: undefined,
    params: {}
  },
  rules: {
    instanceId: [{ required: true, message: '流程实例ID不能为空', trigger: 'blur' }],
    definitionId: [{ required: true, message: '流程定义ID不能为空', trigger: 'blur' }],
    initiatorId: [{ required: true, message: '发起人ID不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

/** 查询流程实例列表 */
const getList = async () => {
  loading.value = true;
  const res = await listFlowInstance(queryParams.value);
  flowInstanceList.value = res.rows;
  total.value = res.total;
  loading.value = false;
};

/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};

/** 表单重置 */
const reset = () => {
  form.value = { ...initFormData };
  flowInstanceFormRef.value?.resetFields();
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  handleQuery();
};

/** 多选框选中数据 */
const handleSelectionChange = (selection: FlowInstanceVO[]) => {
  ids.value = selection.map((item) => item.instanceId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  dialog.visible = true;
  dialog.title = '添加流程实例';
};

/** 修改按钮操作 */
const handleUpdate = async (row?: FlowInstanceVO) => {
  reset();
  const _instanceId = row?.instanceId || ids.value[0];
  const res = await getFlowInstance(_instanceId);
  Object.assign(form.value, res.data);
  dialog.visible = true;
  dialog.title = '修改流程实例';
};

/** 提交按钮 */
const submitForm = () => {
  flowInstanceFormRef.value?.validate(async (valid: boolean) => {
    if (valid) {
      buttonLoading.value = true;
      if (form.value.instanceId) {
        await updateFlowInstance(form.value).finally(() => (buttonLoading.value = false));
      } else {
        await addFlowInstance(form.value).finally(() => (buttonLoading.value = false));
      }
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      await getList();
    }
  });
};

/** 删除按钮操作 */
const handleDelete = async (row?: FlowInstanceVO) => {
  const _instanceIds = row?.instanceId || ids.value;
  await proxy?.$modal.confirm('是否确认删除流程实例编号为"' + _instanceIds + '"的数据项？').finally(() => (loading.value = false));
  await delFlowInstance(_instanceIds);
  proxy?.$modal.msgSuccess('删除成功');
  await getList();
};

/** 格式化时间（兼容 ISO 时间字符串，截取到秒） */
const formatTime = (time: any) => {
  if (!time) return '';
  return String(time).replace('T', ' ').slice(0, 19);
};

/** 是否展示结束节点（仅已通过/已撤销展示，进行中/已驳回不展示） */
const showEndNode = (status: string) => status === '1' || status === '3';

/** 加载流程节点（含开始/结束，按 nodeSort 排序） */
const loadNodes = async (definitionId: any) => {
  const nodeRes = await listFlowNode({ definitionId, pageNum: 1, pageSize: 1000 });
  return nodeRes.rows.sort((a: any, b: any) => Number(a.nodeSort) - Number(b.nodeSort));
};

/** 审批方式文案（与 ApproveMode 枚举一致），未配置时返回 undefined 不显示 */
const approveModeLabel = (mode?: string) => {
  const map: Record<string, string> = { single: '单人', all: '会签', any: '或签' };
  return mode ? map[mode] || mode : undefined;
};

/** 任务状态优先级（同节点或签/会签合并时取代表状态：待办/驳回/通过 > 未到达/跳过） */
const statusPriority = (status: string) => {
  const map: Record<string, number> = { '0': 6, '2': 5, '1': 4, '3': 3, '4': 2, '5': 1, '6': 0 };
  return map[status] ?? -1;
};

/** 会签 / 或签的个人审批结果标识：同意✓ / 驳回✗（其余状态不标） */
const PERSON_STATUS_LABELS: Record<string, string> = { '1': '✓', '2': '✗' };

/**
 * 会签 / 或签的处理人列表（按昵称去重，同一人优先保留带审批结果的那条）
 *
 * 每个人的时间与意见单独取自己那条任务，不能都取代表任务 —— 会签时各人意见不同。
 */
const personNames = (tasks: any[]) => {
  const byName = new Map<string, any>();
  tasks.forEach((t: any) => {
    if (t.status === '6' || !t.assigneeNickName) return;
    const prev = byName.get(t.assigneeNickName);
    if (!prev || (!PERSON_STATUS_LABELS[prev.status] && PERSON_STATUS_LABELS[t.status])) {
      byName.set(t.assigneeNickName, t);
    }
  });
  return [...byName.values()].map((t: any) => ({
    /** 昵称 + 结果标识，如「张三✓」 */
    name: `${t.assigneeNickName}${PERSON_STATUS_LABELS[t.status] ?? ''}`,
    /** 处理时间（回落到指派时间） */
    time: t.handleTime || t.assignTime ? formatTime(t.handleTime || t.assignTime) : '',
    /** 本人审批意见 */
    comment: t.commentContent
  }));
};

/** 按任务执行顺序构建审批链路（含驳回回溯，始终包含开始/结束节点） */
const buildChainItems = async (row: FlowInstanceVO) => {
  const taskRes = await listFlowTask({ instanceId: row.instanceId, pageNum: 1, pageSize: 1000 });
  const nodeRes = await listFlowNode({ definitionId: row.definitionId, pageNum: 1, pageSize: 1000 });
  const nodeById = new Map(nodeRes.rows.map((n: any) => [n.nodeId, n]));
  // 按任务ID（创建顺序）排序，反映实际执行顺序（含驳回回溯）
  const tasks = taskRes.rows.sort((a: any, b: any) => Number(a.taskId) - Number(b.taskId));
  const items: any[] = [{ label: '开始', type: 'start' }];
  // 相邻同一节点合并为一个链路节点（或签/会签同节点多任务）
  let group: { nodeId: number; tasks: any[] } | null = null;
  const flushGroup = () => {
    if (!group) return;
    const node = nodeById.get(group.nodeId) || {};
    const rep = group.tasks.reduce((a: any, b: any) => (statusPriority(b.status) > statusPriority(a.status) ? b : a));
    const time = rep.handleTime ? formatTime(rep.handleTime) : '';
    // 会签/或签同节点有多条任务：处理人全部列出（跳过「已跳过」的候选人），并给每人标出同意 / 驳回
    const isMultiApprove =
      node.approveMode === 'all' ||
      node.approveMode === 'any' ||
      rep.approveMode === 'all' ||
      rep.approveMode === 'any' ||
      group.tasks.filter((t: any) => t.status !== '6').length > 1;
    const persons = isMultiApprove ? personNames(group.tasks) : [];
    const names = isMultiApprove
      ? persons.map((p: any) => p.name)
      : [
          ...new Set(
            group.tasks
              .filter((t: any) => t.status !== '6')
              .map((t: any) => t.assigneeNickName)
              .filter(Boolean)
          )
        ];
    // 超过 3 个处理人折叠成「前 3 个…」，完整名单放 tooltip（悬停展示）
    const nameText = names.length > 3 ? `${names.slice(0, 3).join('、')}…` : names.join('、');
    // 会签/或签的意见不只一条：副标题标出代表任务是谁说的，悬停里逐人列出各自的时间与意见
    const repComment = isMultiApprove && rep.commentContent ? `${rep.assigneeNickName}：${rep.commentContent}` : rep.commentContent;
    const sub = [nameText, time, repComment].filter(Boolean).join(' · ');
    const tooltip = isMultiApprove
      ? persons.map((p: any) => [p.name, p.time, p.comment].filter(Boolean).join(' · ')).join('；')
      : [names.join('、'), time, rep.commentContent].filter(Boolean).join(' · ');
    items.push({
      label: node.nodeName || String(group.nodeId),
      subLabel: sub,
      tooltip,
      // 节点上标注审批方式（单人 / 会签 / 或签）；节点未加载到时回落任务上的同名字段
      modeText: approveModeLabel(node.approveMode || rep.approveMode),
      type: 'approval',
      status: rep.status,
      statusText: statusLabel(rep.status)
    });
    group = null;
  };
  tasks.forEach((t: any) => {
    if (group && group.nodeId === t.nodeId) {
      group.tasks.push(t);
    } else {
      flushGroup();
      group = { nodeId: t.nodeId, tasks: [t] };
    }
  });
  flushGroup();
  items.push({ label: '结束', type: 'end' });
  return items;
};

/** 按节点快照构建历史链路，历史记录覆盖审批时间/意见（仅已通过/已撤销展示结束节点） */
const buildHistoryItems = async (row: FlowInstanceVO) => {
  const nodes = await loadNodes(row.definitionId);
  const historyRes = await listFlowHistory({ instanceId: row.instanceId, pageNum: 1, pageSize: 1000 });
  // 历史记录分组：nodeId 为空（发起/撤销）单独收集，其余按节点分组
  const historyByNode = new Map<number, any[]>();
  const noNodeHistory: any[] = [];
  historyRes.rows.forEach((h: any) => {
    if (h.nodeId != null) {
      const list = historyByNode.get(h.nodeId) || [];
      list.push(h);
      historyByNode.set(h.nodeId, list);
    } else {
      noNodeHistory.push(h);
    }
  });
  // 发起记录 / 撤销记录
  const submit = noNodeHistory.find((h: any) => h.action === 'submit');
  const cancel = noNodeHistory.find((h: any) => h.action === 'cancel');
  const items = nodes.map((n: any) => {
    if (n.nodeType === '0') {
      return {
        label: n.nodeName || '开始',
        subLabel: submit ? [submit.operatorNickName, '发起', formatTime(submit.createTime), submit.commentContent].filter(Boolean).join(' · ') : '',
        type: 'start'
      };
    }
    if (n.nodeType === '2') {
      return {
        label: n.nodeName || '结束',
        subLabel: cancel ? [cancel.operatorNickName, '撤销', formatTime(cancel.createTime), cancel.commentContent].filter(Boolean).join(' · ') : '',
        type: 'end'
      };
    }
    const list = historyByNode.get(n.nodeId) || [];
    const last = list[list.length - 1];
    const status = last ? historyActionStatus(last.action) : '5';
    const sub = list
      .map((h: any) => [h.operatorNickName, actionLabel(h.action), formatTime(h.createTime), h.commentContent].filter(Boolean).join(' · '))
      .join(' / ');
    return {
      label: n.nodeName,
      subLabel: sub,
      // 节点快照上带审批方式，标注 单人 / 会签 / 或签
      modeText: approveModeLabel(n.approveMode),
      type: 'approval',
      status,
      statusText: statusLabel(status)
    };
  });
  return showEndNode(row.status) ? items : items.filter((it: any) => it.type !== 'end');
};

/** 历史操作类型 → 任务状态（用于节点配色） */
const historyActionStatus = (action: string) => {
  const map: Record<string, string> = { 'approve': '1', 'reject': '2', 'transfer': '3', 'cancel': '4' };
  return map[action] || '5';
};

/** 查看链路按钮操作 */
const handleChain = async (row: FlowInstanceVO) => {
  chainItems.value = await buildChainItems(row);
  chainVisible.value = true;
};

/** 查看历史按钮操作（抽屉展示，箭头流转 + 审批时间/意见） */
const handleHistory = async (row: FlowInstanceVO) => {
  historyItems.value = await buildHistoryItems(row);
  historyVisible.value = true;
};

/** 任务状态中文标签（字典翻译） */
const statusLabel = (status: string) => {
  return biz_flow_task_status.value.find((d: any) => d.value === status)?.label || status;
};

/** 历史操作类型中文标签（字典翻译） */
const actionLabel = (action: string) => {
  return biz_flow_history_action.value.find((d: any) => d.value === action)?.label || action;
};

onMounted(() => {
  getList();
});
</script>
