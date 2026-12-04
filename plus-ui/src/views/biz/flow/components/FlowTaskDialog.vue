<template>
  <el-dialog v-model="visible" :title="title" width="900px" append-to-body>
    <!-- 业务内容区：口子。业务详情页按业务类型各自实现，见 ./businessViews.ts；未接入时显示占位 -->
    <component :is="businessView" v-if="businessView" :business-id="businessId" />
    <el-empty v-else :image-size="60" :description="`业务详情页待接入（业务类型：${businessTypeLabel}）`" />

    <el-divider content-position="left">流程链路</el-divider>

    <div v-loading="chainLoading" class="min-h-[120px]">
      <FlowChain v-if="chainItems.length" :items="chainItems" :instance-id="currentRow?.instanceId" />
      <el-empty v-else-if="!chainLoading" :image-size="60" description="暂无审批流程" />
    </div>

    <template #footer>
      <div class="dialog-footer">
        <!-- 我的待办：转办 / 驳回 / 同意 -->
        <template v-if="mode === 'handle'">
          <el-button type="warning" icon="Share" @click="openAction('transfer')">转办</el-button>
          <el-button type="danger" icon="Close" @click="openAction('reject')">驳回</el-button>
          <el-button type="success" icon="Select" @click="openAction('approve')">同意</el-button>
        </template>
        <!-- 我的发起：已驳回 / 已撤销可由当前发起人重新提交 -->
        <el-button v-if="canResubmit" type="primary" icon="RefreshRight" @click="handleResubmit">重新提交</el-button>
        <!-- 我的发起：进行中 / 已驳回可撤销 -->
        <el-button v-if="canCancel" type="danger" icon="Delete" @click="handleCancel">撤销</el-button>
        <el-button @click="closeDialog">关 闭</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 动作弹窗挂在弹窗外层（自身 append-to-body），避免嵌套在 el-dialog 内容区里 -->
  <task-action-dialog ref="taskActionRef" @success="handleActionSuccess" />
</template>

<script setup name="FlowTaskDialog" lang="ts">
/**
 * 流程任务弹窗（我的待办 / 我的已办 / 我的发起 共用）
 *
 * 结构：上方业务内容 + 中间审批链路 + 底部动作，三种形态的差异只在底部：
 * - handle    我的待办：转办 / 驳回 / 同意
 * - detail    我的已办：只读，仅「关闭」
 * - initiated 我的发起：撤销（进行中 / 已驳回时） + 关闭
 *
 * 业务内容按 businessType 从注册表取（见 ./businessViews.ts），流程侧不引用任何业务组件；
 * 未接入的业务类型降级为占位提示，链路与动作不受影响。
 *
 * 行数据自带 businessType / businessId / instanceId，故不需要额外查流程实例。
 */
import { cancelFlow, getFlowChain, resubmitFlow } from '@/api/biz/flow';
import { FlowInstanceVO } from '@/api/biz/flow/flowInstance/types';
import { FlowTaskInfoVo } from '@/api/biz/flow/flowTodo/types';
import useDialog from '@/hooks/useDialog';
import { useUserStore } from '@/store/modules/user';
import { getBusinessView } from './businessViews';
// 副作用导入：求值即完成各业务模块 flowView.ts 的自动加载与注册（模块求值早于 setup，位置无关）。
// 勿删 —— 删掉后所有业务类型都静默走占位提示，且不报任何错。
import './businessViewsLoader';
import { buildChainItems, FlowChainItem } from './flowChain';
import TaskActionDialog from './TaskActionDialog.vue';

/** 弹窗形态 */
export type FlowTaskDialogMode = 'handle' | 'detail' | 'initiated';

/** 弹窗行数据：待办/已办传任务行，我的发起传流程实例行，两者都带 businessType/businessId/instanceId/status */
type FlowRow = FlowTaskInfoVo | FlowInstanceVO;

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const userStore = useUserStore();

const { biz_flow_task_status, biz_flow_business_type } = toRefs<any>(proxy?.useDict('biz_flow_task_status', 'biz_flow_business_type'));

const emit = defineEmits<{ (e: 'success'): void }>();

/** 弹窗状态（title / visible / closeDialog） */
const { title, visible, closeDialog } = useDialog();

const mode = ref<FlowTaskDialogMode>('handle');
const currentRow = ref<FlowRow>();
const chainItems = ref<FlowChainItem[]>([]);
const chainLoading = ref(false);
const taskActionRef = ref<InstanceType<typeof TaskActionDialog>>();

/** 业务主键（字符串形态，雪花 ID 不能转 Number） */
const businessId = computed(() => String(currentRow.value?.businessId ?? ''));

/** 业务类型文案（未接入业务详情时占位提示用） */
const businessTypeLabel = computed(() => {
  const type = currentRow.value?.businessType;
  return biz_flow_business_type.value?.find((d: DictDataOption) => d.value === type)?.label || type || '未知';
});

/** 业务内容组件（该业务类型未注册时为 undefined，模板降级为占位） */
const businessView = computed(() => getBusinessView(currentRow.value?.businessType));

/** 当前用户是否为本实例的「当前」发起人（换人重走后原发起人仍在列表可见，但不再能撤销） */
const isCurrentInitiator = computed(() => {
  const initiatorId = currentRow.value?.initiatorId;
  // ID 一律字符串比较：BigNumberSerializer 对超安全范围的 Long 出字符串、未超出的出数字，两侧类型不保证一致
  return initiatorId != null && String(initiatorId) === String(userStore.userId);
});

/** 是否显示「撤销」：仅我的发起，且仍为当前发起人，且流程进行中(0) / 已驳回(2) */
const canCancel = computed(() => mode.value === 'initiated' && isCurrentInitiator.value && ['0', '2'].includes(String(currentRow.value?.status)));

/** 是否显示「重新提交」：仅我的发起，且仍为当前发起人，且流程已驳回(2) / 已撤销(3) */
const canResubmit = computed(() => mode.value === 'initiated' && isCurrentInitiator.value && ['2', '3'].includes(String(currentRow.value?.status)));

/** 加载审批链路 */
const loadChain = async () => {
  const instanceId = currentRow.value?.instanceId;
  chainItems.value = [];
  if (!instanceId) {
    return;
  }
  chainLoading.value = true;
  try {
    const res = await getFlowChain(instanceId);
    chainItems.value = buildChainItems(res.data || [], biz_flow_task_status.value);
  } catch {
    // 链路加载失败不阻塞弹窗（业务内容与底部动作仍可用），给出明确提示避免用户以为没流程
    proxy?.$modal.msgError('审批链路加载失败，请稍后重试');
  } finally {
    chainLoading.value = false;
  }
};

/**
 * 打开弹窗
 *
 * @param row 任务行（待办/已办）或流程实例行（我的发起）
 * @param m   弹窗形态，默认按待办处理
 */
const open = async (row: FlowRow, m: FlowTaskDialogMode = 'handle') => {
  mode.value = m;
  currentRow.value = row;
  title.value = m === 'handle' ? '流程处理' : '流程详情';
  visible.value = true;
  try {
    await loadChain();
  } catch {
    // loadChain 内部已提示，这里兜底避免任何异常冒泡成 unhandled rejection
    proxy?.$modal.msgError('审批链路加载失败，请稍后重试');
  }
};

/** 底部动作按钮 → 打开动作弹窗 */
const openAction = (act: 'approve' | 'reject' | 'transfer') => {
  if (!currentRow.value) return;
  taskActionRef.value?.open(currentRow.value as FlowTaskInfoVo, act);
};

/**
 * 动作提交成功（同意 / 驳回 / 转办都走这里）
 *
 * 三个动作做完后任务都已不在本人名下，弹窗留着会让人以为还能再处理一次
 * （对着同一行再点同意，后端只会报「任务状态不允许」），故只刷新列表、直接关闭弹窗。
 */
const handleActionSuccess = () => {
  emit('success');
  closeDialog();
};

/**
 * 撤销流程（仅我的发起）
 *
 * 撤销后同样直接关弹窗：currentRow 是列表传进来的旧行对象，撤销不改它，
 * canCancel 会一直为 true，留着弹窗就还能对着已撤销的流程再点一次。
 */
const handleCancel = async () => {
  try {
    await proxy?.$modal.confirm('是否确认撤销该流程？');
  } catch {
    // 用户点了取消，什么都不做
    return;
  }
  const instanceId = currentRow.value?.instanceId;
  if (!instanceId) return;
  await cancelFlow(instanceId);
  proxy?.$modal.msgSuccess('撤销成功');
  emit('success');
  closeDialog();
};

/**
 * 重新提交流程（仅我的发起，已驳回 / 已撤销）
 *
 * 复用原实例重新提交（后端 /flow/resubmit 已限制仅当前发起人或拥有 flow:flowInstance:edit 权限）。
 * 提交后实例状态回到进行中，currentRow 仍是列表传进来的旧行对象，故直接关弹窗刷新列表。
 */
const handleResubmit = async () => {
  try {
    await proxy?.$modal.confirm('是否确认重新提交该流程？');
  } catch {
    // 用户点了取消，什么都不做
    return;
  }
  const row = currentRow.value;
  if (!row) return;
  try {
    // businessId 一律字符串透传，雪花 ID 禁止 Number 转换
    await resubmitFlow({
      businessType: row.businessType,
      businessId: String(row.businessId),
      title: row.title
    });
  } catch {
    // 失败提示由 request 统一负责，保持弹窗打开便于重试
    return;
  }
  proxy?.$modal.msgSuccess('提交成功');
  emit('success');
  closeDialog();
};

defineExpose({ open });
</script>
