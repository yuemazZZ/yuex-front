<template>
  <!-- destroy-on-close：弹窗内的临时状态（如签名画板）随关闭销毁，下次打开不留上一次的内容 -->
  <el-dialog v-model="visible" :title="actionMeta.title" width="560px" append-to-body destroy-on-close>
    <!-- label-width 取 auto：下一节点审批人的 label 是节点名（可达十余字），定宽 80px 会把 label 压成竖排 -->
    <el-form ref="formRef" :model="form" :rules="rules" label-width="auto">
      <!-- 驳回：目标节点（后端按当前任务动态计算） -->
      <el-form-item v-if="action === 'reject'" label="驳回至" prop="targetNodeId">
        <el-select v-model="form.targetNodeId" placeholder="请选择驳回目标节点" style="width: 100%">
          <el-option v-for="n in rejectTargets" :key="n.nodeId" :label="n.nodeType === '0' ? '退回发起人' : n.nodeName" :value="n.nodeId" />
        </el-select>
      </el-form-item>

      <!-- 转办：选人（复用全局 UserSelect 组件） -->
      <el-form-item v-if="action === 'transfer'" label="转办人" prop="assigneeId">
        <div class="flex items-center">
          <el-button link type="primary" icon="User" @click="userSelectRef?.open()">选择用户</el-button>
          <el-tag v-if="form.assigneeNickName" class="ml-2">{{ form.assigneeNickName }}</el-tag>
        </div>
      </el-form-item>

      <!-- 通过：下一节点要求由上一审批人指定审批人时，从该节点配置的候选范围里选 -->
      <el-form-item v-if="action === 'approve' && nextApprover" :label="nextApprover.nodeName" prop="nextApproverIds">
        <el-select
          v-model="form.nextApproverIds"
          multiple
          filterable
          :multiple-limit="nextApprover.approveMode === 'single' ? 1 : 0"
          placeholder="请指定下一节点审批人"
          style="width: 100%"
        >
          <el-option v-for="c in nextApprover.candidates" :key="c.userId" :label="c.nickName || String(c.userId)" :value="c.userId" />
        </el-select>
      </el-form-item>

      <el-form-item :label="actionMeta.commentLabel" prop="comment">
        <!-- maxlength 与后端 biz_flow_task / biz_flow_history 的 comment_content varchar(1000) 对齐 -->
        <el-input v-model="form.comment" type="textarea" :rows="3" :maxlength="1000" show-word-limit :placeholder="actionMeta.commentPlaceholder" />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="closeDialog">取 消</el-button>
        <el-button type="primary" :loading="buttonLoading" @click="submit">确 定</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 用户选择弹窗挂在动作弹窗外层 -->
  <user-select ref="userSelectRef" :multiple="false" @confirmCallBack="onUserConfirm" />
</template>

<script setup name="TaskActionDialog" lang="ts">
/**
 * 流程任务动作弹窗（通过 / 驳回 / 转办 三个动作合一）
 *
 * 由 FlowTaskDialog 底部按钮调用 open(row, action) 打开；提交成功后 emit('success')，
 * 由调用方刷新列表与审批链路。
 *
 * 三个动作表单一模一样（意见 + 动作特有的一个必填项），故合并为一个组件，
 * 标题与文案通过 actionMeta 按 action 切换。
 */
import { approveFlow, getNextApprovers, listRejectTargets, rejectFlow, transferFlow } from '@/api/biz/flow';
import { FlowTaskInfoVo, NextApproverVO } from '@/api/biz/flow/flowTodo/types';
import useDialog from '@/hooks/useDialog';

/** 动作类型 */
type ActionType = 'approve' | 'reject' | 'transfer';

/** 驳回目标节点 */
interface RejectTarget {
  /** 节点ID */
  nodeId: string | number;
  /** 节点名称 */
  nodeName: string;
  /** 节点类型：0 开始 / 1 审批 / 2 结束 */
  nodeType: string;
}

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const emit = defineEmits<{ (e: 'success'): void }>();

/** 弹窗状态（title 不用 useDialog 的 title：标题随动作变化，直接绑 actionMeta） */
const { visible, closeDialog } = useDialog();

const formRef = ref<ElFormInstance>();
/** 全局组件 UserSelect 的 ref（自动注册的组件拿不到类型，与 NodeEditor.vue 保持一致） */
const userSelectRef = ref();

const action = ref<ActionType>('approve');
const buttonLoading = ref(false);
const currentTask = ref<FlowTaskInfoVo>();
const rejectTargets = ref<RejectTarget[]>([]);
/** 下一节点待指定审批人的候选池（下一节点未配置该方式时为 null） */
const nextApprover = ref<NextApproverVO | null>(null);

const form = reactive({
  /** 驳回目标节点ID */
  targetNodeId: undefined as string | number | undefined,
  /** 转办人ID */
  assigneeId: undefined as string | number | undefined,
  /** 转办人昵称（仅回显用） */
  assigneeNickName: '',
  /** 指定的下一节点审批人（原样透传后端返回的 userId，禁止数值转换） */
  nextApproverIds: [] as (string | number)[],
  /** 意见 */
  comment: ''
});

/** 动作对应的标题与文案 */
const actionMeta = computed(() => {
  const map: Record<ActionType, { title: string; commentLabel: string; commentPlaceholder: string }> = {
    approve: { title: '通过审批', commentLabel: '审批意见', commentPlaceholder: '请输入审批意见' },
    reject: { title: '驳回', commentLabel: '驳回意见', commentPlaceholder: '请输入驳回意见' },
    transfer: { title: '转办', commentLabel: '转办意见', commentPlaceholder: '请输入转办意见' }
  };
  return map[action.value];
});

/** 校验规则：同意/驳回/转办意见都必填；驳回目标、转办人等仅对应动作展示时参与校验 */
const rules = computed<ElFormRules>(() => ({
  targetNodeId: [{ required: true, message: '请选择驳回目标节点', trigger: 'change' }],
  assigneeId: [{ required: true, message: '请选择转办人', trigger: 'change' }],
  nextApproverIds: nextApprover.value ? [{ required: true, type: 'array', min: 1, message: '请指定下一节点审批人', trigger: 'change' }] : [],
  comment: [{ required: true, whitespace: true, message: `请输入${actionMeta.value.commentLabel}`, trigger: 'blur' }]
}));

/**
 * 打开弹窗
 *
 * @param row 待办任务行
 * @param act 动作类型
 */
const open = async (row: FlowTaskInfoVo, act: ActionType) => {
  action.value = act;
  currentTask.value = row;
  form.targetNodeId = undefined;
  form.assigneeId = undefined;
  form.assigneeNickName = '';
  form.nextApproverIds = [];
  form.comment = '';
  rejectTargets.value = [];
  nextApprover.value = null;
  // 前置数据（驳回目标节点 / 下一节点候选审批人）拉取失败时不打开弹窗，避免半初始化状态下提交
  try {
    // 驳回需要先拿到可选的目标节点
    if (act === 'reject') {
      const res = await listRejectTargets(row.taskId);
      rejectTargets.value = res.data || [];
    }
    // 通过前先看下一节点是否要求由本审批人指定审批人；返回 null 表示无需指定
    if (act === 'approve') {
      const res = await getNextApprovers(row.taskId);
      nextApprover.value = res.data || null;
    }
  } catch {
    proxy?.$modal.msgError(act === 'reject' ? '驳回目标节点加载失败，请稍后重试' : '下一节点审批人加载失败，请稍后重试');
    return;
  }
  visible.value = true;
};

/** 用户选择确认（转办人） */
const onUserConfirm = (users: any[]) => {
  if (users && users.length > 0) {
    form.assigneeId = users[0].userId;
    form.assigneeNickName = users[0].nickName;
    // 选人后清掉必填校验的红字
    formRef.value?.validateField('assigneeId');
  }
};

/** 提交动作 */
const submit = async () => {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  // 驳回 / 转办提交前二次确认（驳回会退回节点、转办后任务易主，都属于影响他人的不可逆动作）；同意不强制
  if (action.value === 'reject') {
    try {
      await proxy?.$modal.confirm('是否确认驳回该任务？');
    } catch {
      // 用户点了取消，什么都不做
      return;
    }
  } else if (action.value === 'transfer') {
    try {
      await proxy?.$modal.confirm(form.assigneeNickName ? `是否确认转办给「${form.assigneeNickName}」？` : '是否确认转办该任务？');
    } catch {
      // 用户点了取消，什么都不做
      return;
    }
  }
  const task = currentTask.value;
  if (!task) return;
  buttonLoading.value = true;
  try {
    const base = { taskId: task.taskId, instanceId: task.instanceId, comment: form.comment };
    if (action.value === 'approve') {
      await approveFlow({ ...base, nextApproverIds: nextApprover.value ? form.nextApproverIds : undefined });
    } else if (action.value === 'reject') {
      await rejectFlow({ ...base, targetNodeId: form.targetNodeId as string | number });
    } else {
      await transferFlow({ ...base, assigneeId: form.assigneeId as string | number });
    }
    proxy?.$modal.msgSuccess('操作成功');
    closeDialog();
    emit('success');
  } finally {
    // 无论成功失败都要复位，否则失败一次后按钮永久转圈
    buttonLoading.value = false;
  }
};

defineExpose({ open });
</script>
