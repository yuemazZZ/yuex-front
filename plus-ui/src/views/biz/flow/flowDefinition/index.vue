<template>
  <div class="p-2">
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="流程名称" prop="flowName">
              <el-input v-model="queryParams.flowName" placeholder="请输入流程名称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="流程标识" prop="flowKey">
              <el-input v-model="queryParams.flowKey" placeholder="请输入流程标识" clearable @keyup.enter="handleQuery" />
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
            <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['flow:flowDefinition:add']">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['flow:flowDefinition:export']">导出</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()" v-hasPermi="['flow:flowDefinition:remove']"
              >删除</el-button
            >
          </el-col>
          <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="flowDefinitionList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="流程定义ID" align="center" prop="definitionId" />
        <el-table-column label="流程名称" align="center" prop="flowName" />
        <el-table-column label="流程标识" align="center" prop="flowKey" />
        <el-table-column label="版本号" align="center" prop="version" />
        <el-table-column label="状态" align="center" prop="status">
          <template #default="scope">
            <dict-tag :options="biz_flow_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="备注" align="center" prop="remark" />
        <el-table-column label="创建时间" align="center" prop="createTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" fixed="right" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="编辑" placement="top">
              <el-button link type="primary" icon="Edit" @click="handleEdit(scope.row)" v-hasPermi="['flow:flowDefinition:edit']"></el-button>
            </el-tooltip>
            <el-tooltip content="新增版本" placement="top">
              <el-button
                link
                type="primary"
                icon="CopyDocument"
                @click="handleCopyVersion(scope.row)"
                v-hasPermi="['flow:flowDefinition:add']"
              ></el-button>
            </el-tooltip>
            <el-tooltip content="查看历史版本" placement="top">
              <el-button link type="primary" icon="Clock" @click="handleViewVersions(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip :content="scope.row.status === '0' ? '停用' : '启用'" placement="top">
              <el-button
                link
                type="primary"
                :icon="scope.row.status === '0' ? 'VideoPause' : 'VideoPlay'"
                @click="handleToggleStatus(scope.row)"
                v-hasPermi="['flow:flowDefinition:edit']"
              ></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['flow:flowDefinition:remove']"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>

    <!-- 新增 / 编辑 / 新增版本对话框 -->
    <el-dialog :title="dialog.title" v-model="dialog.visible" width="700px" append-to-body>
      <el-form ref="flowDefinitionFormRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="流程名称" prop="flowName">
          <el-input v-model="form.flowName" :disabled="versionMode" placeholder="请输入流程名称" />
        </el-form-item>
        <el-form-item label="流程标识" prop="flowKey">
          <el-input v-model="form.flowKey" :disabled="versionMode || editMode" placeholder="请输入流程标识" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in biz_flow_status" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
        <!-- 编辑只改基础信息：后端 PUT /flow/flowDefinition 不处理节点，故不复用 NodeEditor -->
        <el-form-item v-if="!editMode" label="审批节点" required>
          <node-editor ref="nodeEditorRef" :nodes="form.nodes" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 查看历史版本抽屉 -->
    <el-drawer v-model="versionVisible" title="历史版本" size="50%">
      <el-table :data="versionList" border>
        <el-table-column label="版本号" align="center" prop="version" width="80" />
        <el-table-column label="流程名称" align="center" prop="flowName" />
        <el-table-column label="状态" align="center" prop="status" width="100">
          <template #default="scope">
            <dict-tag :options="biz_flow_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip />
        <el-table-column label="创建时间" align="center" prop="createTime" width="180" />
        <el-table-column label="操作" align="center" width="80">
          <template #default="scope">
            <el-tooltip content="节点详情" placement="top">
              <el-button v-hasPermi="['flow:flowNode:list']" link type="primary" icon="View" @click="handleNodeDetail(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>

    <!-- 节点详情对话框 -->
    <el-dialog v-model="nodeDetailVisible" title="节点详情" width="800px" append-to-body>
      <flow-chain :items="nodeDetailChain" @node-click="handleNodeClick" />
    </el-dialog>

    <!-- 节点信息弹窗 -->
    <el-dialog v-model="clickedNodeVisible" title="节点信息" width="500px" append-to-body>
      <el-form v-if="clickedNode" label-width="90px">
        <el-form-item label="节点名称">
          <el-input v-model="clickedNodeName" placeholder="节点名称" />
        </el-form-item>
        <el-form-item label="节点类型">
          <el-input :model-value="nodeTypeLabel(clickedNode.nodeType)" disabled />
        </el-form-item>
        <el-form-item label="审批人">
          <el-input :model-value="clickedNode.approverType === 'expr' ? clickedNode.approverConfig : clickedNode.approverNames" disabled />
        </el-form-item>
        <el-form-item label="审批方式">
          <el-input :model-value="approveModeLabel(clickedNode.approveMode)" disabled />
        </el-form-item>
        <el-form-item label="条件表达式">
          <el-input :model-value="clickedNode.conditionExpr" disabled />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="clickedNodeVisible = false">取 消</el-button>
        <el-button v-hasPermi="['flow:flowNode:edit']" type="primary" @click="saveNodeName">保 存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="FlowDefinition" lang="ts">
import {
  addFlowDefinition,
  createFlowDefinitionVersion,
  delFlowDefinition,
  listFlowDefinition,
  listFlowDefinitionVersions,
  updateFlowDefinition
} from '@/api/biz/flow/flowDefinition';
import { FlowDefinitionForm, FlowDefinitionQuery, FlowDefinitionVO } from '@/api/biz/flow/flowDefinition/types';
import { listFlowNode, updateFlowNode } from '@/api/biz/flow/flowNode';
import type { FlowNodeVO } from '@/api/biz/flow/flowNode/types';
import { optionSelectIgnoreDataScope as optionSelectUser } from '@/api/system/user';
import { optionSelectIgnoreDataScope as optionSelectRole } from '@/api/system/role';
import { download } from '@/utils/request';
import NodeEditor from './components/NodeEditor.vue';

/**
 * 节点详情行：后端 FlowNodeVO 加上前端解析出的审批人展示名。
 * approverNames 由本页 resolveApproverNames 反查用户/角色名后回填，不是接口字段，
 * 故不放进共享的 FlowNodeVO（NodeEditor 的同名回显方法只写 userMap/roleMap）。
 */
interface FlowNodeRow extends FlowNodeVO {
  /** 审批人展示名（user/role 解析为昵称、角色名，expr 直接取表达式原文） */
  approverNames?: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const { biz_flow_status, biz_flow_node_type, biz_flow_approve_mode } = toRefs<any>(
  proxy?.useDict('biz_flow_status', 'biz_flow_node_type', 'biz_flow_approve_mode')
);

const flowDefinitionList = ref<FlowDefinitionVO[]>([]);
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const multiple = ref(true);
const total = ref(0);
const versionMode = ref(false);
const editMode = ref(false);
const versionVisible = ref(false);
const versionList = ref<FlowDefinitionVO[]>([]);
const nodeDetailVisible = ref(false);
const nodeDetailList = ref<FlowNodeRow[]>([]);
const nodeDetailChain = ref<any[]>([]);
const clickedNode = ref<FlowNodeRow | null>(null);
const clickedNodeName = ref('');
const clickedNodeVisible = ref(false);
const nodeEditorRef = ref();

const queryFormRef = ref<ElFormInstance>();
const flowDefinitionFormRef = ref<ElFormInstance>();

const dialog = reactive<DialogOption>({
  visible: false,
  title: ''
});

const initFormData: FlowDefinitionForm = {
  definitionId: undefined,
  flowName: undefined,
  flowKey: undefined,
  status: '0',
  remark: undefined,
  nodes: []
};
const data = reactive<PageData<FlowDefinitionForm, FlowDefinitionQuery>>({
  form: { ...initFormData },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    flowName: undefined,
    flowKey: undefined,
    status: undefined,
    params: {}
  },
  rules: {
    flowName: [{ required: true, message: '流程名称不能为空', trigger: 'blur' }],
    flowKey: [{ required: true, message: '流程标识不能为空', trigger: 'blur' }]
  }
});

const { queryParams, form, rules } = toRefs(data);

/** 查询流程定义列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listFlowDefinition(queryParams.value);
    flowDefinitionList.value = res.rows;
    total.value = res.total;
  } catch {
    // 失败提示由 request 统一负责，列表置空避免残留上一次数据
    flowDefinitionList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 取消按钮 */
const cancel = () => {
  reset();
  dialog.visible = false;
};

/** 表单重置 */
const reset = () => {
  // nodes 必须新建数组：{ ...initFormData } 是浅拷贝，直接沿用会让 NodeEditor 的
  // props.nodes.push 改写 initFormData.nodes，下一个弹窗打开时又带着上一次的节点
  form.value = { ...initFormData, nodes: [] };
  // 同时清掉 NodeEditor 里按下标缓存的审批人标签（组件在弹窗关闭后不销毁）
  nodeEditorRef.value?.resolveNodeDisplay([]);
  versionMode.value = false;
  editMode.value = false;
  flowDefinitionFormRef.value?.resetFields();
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
const handleSelectionChange = (selection: FlowDefinitionVO[]) => {
  ids.value = selection.map((item) => item.definitionId);
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  reset();
  versionMode.value = false;
  dialog.visible = true;
  dialog.title = '添加流程定义';
};

/**
 * 编辑按钮操作
 *
 * 只编辑流程名称 / 备注 / 状态：后端 PUT /flow/flowDefinition 不处理节点，
 * 节点维护走「新增版本」（复制旧版本节点后编辑），故这里不打开 NodeEditor。
 */
const handleEdit = (row: FlowDefinitionVO) => {
  reset();
  editMode.value = true;
  form.value.definitionId = row.definitionId;
  form.value.flowName = row.flowName;
  form.value.flowKey = row.flowKey;
  form.value.status = row.status;
  form.value.remark = row.remark;
  form.value.nodes = [];
  dialog.title = '编辑流程定义';
  dialog.visible = true;
};

/** 新增版本按钮操作 */
const handleCopyVersion = async (row: FlowDefinitionVO) => {
  reset();
  versionMode.value = true;
  form.value.flowKey = row.flowKey;
  form.value.flowName = row.flowName;
  // 复制旧版本时状态 / 备注一并带过来：status 默认 '0' 会把停用版本意外启用
  form.value.status = row.status;
  form.value.remark = row.remark;
  // 回显：复制旧版本审批节点供编辑（开始/结束由后端自动生成）
  const nodeRes = await listFlowNode({ definitionId: row.definitionId, pageNum: 1, pageSize: 1000 });
  form.value.nodes = nodeRes.rows
    .filter((n) => n.nodeType === '1')
    .map((n) => ({
      nodeName: n.nodeName,
      nodeType: n.nodeType,
      approverType: n.approverType,
      approverConfig: n.approverConfig,
      approveMode: n.approveMode,
      pickAssignee: n.pickAssignee,
      conditionExpr: n.conditionExpr
    }));
  dialog.title = '新增流程定义版本';
  dialog.visible = true;
  // el-dialog 首次打开时才渲染内容，先开弹窗再等一帧，NodeEditor 的 ref 才存在
  await nextTick();
  await nodeEditorRef.value?.resolveNodeDisplay(form.value.nodes);
};

/**
 * 解析审批人配置中的 ID 列表（兼容历史数据把雪花 ID 写成 JSON number 的情况）
 *
 * JSON.parse 对超过 2^53 的整数会按 IEEE754 截断，角色/用户 ID 末位一变就反查不到名称，
 * 页面只能退回显示原始 ID。这里先把 16 位以上的整数字面量加引号，再解析成字符串数组。
 */
const parseApproverConfigIds = (config?: string): string[] => {
  if (!config) return [];
  try {
    const safe = config.replace(/([\[,]\s*)(\d{16,})(?=\s*[,\]])/g, '$1"$2"');
    const arr = JSON.parse(safe);
    return Array.isArray(arr) ? arr.map((id) => String(id)) : [];
  } catch {
    // 非 JSON 数组：按逗号串兜底
    return config
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
};

/** 审批人配置是否为空（user/role 存 ID JSON 数组，空数组也视为未配置） */
const approverConfigEmpty = (node: any) => {
  const config = String(node.approverConfig ?? '').trim();
  if (!config) return true;
  if (node.approverType === 'user' || node.approverType === 'role') {
    return parseApproverConfigIds(config).length === 0;
  }
  return false;
};

/** 提交前校验节点：至少一个节点，逐节点校验名称与审批人配置（后端同样有校验，前端先拦一层） */
const validateNodes = () => {
  const nodes = form.value.nodes || [];
  if (nodes.length === 0) {
    proxy?.$modal.msgError('请至少添加一个审批节点');
    return false;
  }
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const label = `第 ${i + 1} 个节点`;
    if (!String(node.nodeName ?? '').trim()) {
      proxy?.$modal.msgError(`${label}名称不能为空`);
      return false;
    }
    if (approverConfigEmpty(node)) {
      proxy?.$modal.msgError(node.approverType === 'expr' ? `${label}的审批人表达式不能为空` : `${label}请至少选择一个审批人`);
      return false;
    }
  }
  return true;
};

/** 提交按钮 */
const submitForm = () => {
  flowDefinitionFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    // 编辑只提交基础信息，不带 nodes（后端该接口不处理节点）
    if (editMode.value) {
      buttonLoading.value = true;
      try {
        await updateFlowDefinition({
          definitionId: form.value.definitionId,
          flowName: form.value.flowName,
          flowKey: form.value.flowKey,
          status: form.value.status,
          remark: form.value.remark
        });
      } finally {
        buttonLoading.value = false;
      }
      proxy?.$modal.msgSuccess('操作成功');
      dialog.visible = false;
      await getList();
      return;
    }
    if (!validateNodes()) return;
    buttonLoading.value = true;
    try {
      if (versionMode.value) {
        await createFlowDefinitionVersion(form.value);
      } else {
        await addFlowDefinition(form.value);
      }
    } finally {
      buttonLoading.value = false;
    }
    proxy?.$modal.msgSuccess('操作成功');
    dialog.visible = false;
    await getList();
  });
};

/**
 * 启用 / 停用快捷操作
 *
 * 同样走 PUT /flow/flowDefinition（只更新基础信息，不带 nodes）；行数据补齐后再提交，
 * 避免后端按整体更新时把未传字段置空。
 */
const handleToggleStatus = async (row: FlowDefinitionVO) => {
  const nextStatus = row.status === '0' ? '1' : '0';
  const text = nextStatus === '0' ? '启用' : '停用';
  await updateFlowDefinition({
    definitionId: row.definitionId,
    flowName: row.flowName,
    flowKey: row.flowKey,
    status: nextStatus,
    remark: row.remark
  });
  proxy?.$modal.msgSuccess(`${text}成功`);
  await getList();
};

/** 导出按钮操作 */
const handleExport = () => {
  download('/flow/flowDefinition/export', queryParams.value, '流程定义.xlsx');
};

/** 删除按钮操作 */
const handleDelete = async (row?: FlowDefinitionVO) => {
  const _definitionIds = row?.definitionId || ids.value;
  await proxy?.$modal.confirm('是否确认删除流程定义编号为"' + _definitionIds + '"的数据项？').finally(() => (loading.value = false));
  await delFlowDefinition(_definitionIds);
  proxy?.$modal.msgSuccess('删除成功');
  await getList();
};

/** 查看历史版本按钮操作 */
const handleViewVersions = async (row: FlowDefinitionVO) => {
  const res = await listFlowDefinitionVersions(row.flowKey);
  versionList.value = res.data;
  versionVisible.value = true;
};

/** 节点详情按钮操作 */
const handleNodeDetail = async (row: FlowDefinitionVO) => {
  const res = await listFlowNode({ definitionId: row.definitionId, pageNum: 1, pageSize: 1000 });
  const nodes: FlowNodeRow[] = res.rows.sort((a, b) => Number(a.nodeSort) - Number(b.nodeSort));
  await resolveApproverNames(nodes);
  nodeDetailList.value = nodes;
  nodeDetailChain.value = nodes.map((n) => ({
    label: n.nodeName,
    subLabel:
      n.nodeType === '1'
        ? [n.approverType === 'expr' ? n.approverConfig : n.approverNames, approveModeLabel(n.approveMode), n.conditionExpr]
            .filter(Boolean)
            .join(' / ')
        : '',
    type: n.nodeType === '0' ? 'start' : n.nodeType === '2' ? 'end' : 'approval'
  }));
  nodeDetailVisible.value = true;
};

/** 点击节点查看详情 */
const handleNodeClick = (item: any, index: number) => {
  clickedNode.value = nodeDetailList.value[index] || null;
  clickedNodeName.value = nodeDetailList.value[index]?.nodeName || '';
  clickedNodeVisible.value = true;
};

/** 保存节点名称（仅名称可改） */
const saveNodeName = async () => {
  if (!clickedNode.value) return;
  clickedNode.value.nodeName = clickedNodeName.value;
  await updateFlowNode(clickedNode.value);
  proxy?.$modal.msgSuccess('节点名称修改成功');
  clickedNodeVisible.value = false;
  const idx = nodeDetailList.value.findIndex((n) => n.nodeId === clickedNode.value?.nodeId);
  if (idx >= 0) {
    nodeDetailChain.value[idx].label = clickedNodeName.value;
  }
};

/** 节点类型中文（字典翻译） */
const nodeTypeLabel = (type: string) => {
  return biz_flow_node_type.value.find((d: any) => d.value === type)?.label || type;
};

/** 审批方式中文（字典翻译） */
const approveModeLabel = (mode: string) => {
  return biz_flow_approve_mode.value.find((d: any) => d.value === mode)?.label || mode;
};

/** 解析节点审批人配置为用户昵称/角色名（回显走忽略数据权限接口，仅需登录） */
const resolveApproverNames = async (nodes: FlowNodeRow[]) => {
  const userIds = new Set<string>();
  const roleIds = new Set<string>();
  nodes.forEach((n) => {
    if (!n.approverConfig || (n.approverType !== 'user' && n.approverType !== 'role')) {
      return;
    }
    parseApproverConfigIds(n.approverConfig).forEach((id) => {
      if (n.approverType === 'user') userIds.add(id);
      else roleIds.add(id);
    });
  });
  let userMap: Map<string, string> = new Map();
  let roleMap: Map<string, string> = new Map();
  if (userIds.size > 0) {
    const res = await optionSelectUser([...userIds]);
    userMap = new Map((res.data as any[]).map((u) => [String(u.userId), u.nickName]));
  }
  if (roleIds.size > 0) {
    const res = await optionSelectRole([...roleIds]);
    roleMap = new Map((res.data as any[]).map((r) => [String(r.roleId), r.roleName]));
  }
  nodes.forEach((n) => {
    if (n.approverType === 'expr' || !n.approverConfig) {
      n.approverNames = n.approverConfig || '';
      return;
    }
    const map = n.approverType === 'user' ? userMap : roleMap;
    n.approverNames = parseApproverConfigIds(n.approverConfig)
      .map((id) => map.get(id) || id)
      .join('、');
  });
};

onMounted(() => {
  getList();
});
</script>
