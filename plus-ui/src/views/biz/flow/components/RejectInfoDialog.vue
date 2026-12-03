<template>
  <el-dialog v-model="visible" :title="title" width="640px" append-to-body>
    <el-table v-loading="loading" border :data="rejectList" max-height="360">
      <el-table-column label="驳回人" align="center" prop="operatorName" width="140" show-overflow-tooltip />
      <el-table-column label="驳回时间" align="center" prop="rejectTime" width="180" />
      <el-table-column label="驳回原因" align="center" prop="reason" show-overflow-tooltip />
    </el-table>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="closeDialog">关 闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="RejectInfoDialog" lang="ts">
import { getFlowChain } from '@/api/biz/flow';
import { listFlowInstance } from '@/api/biz/flow/flowInstance';
import useDialog from '@/hooks/useDialog';
import { parseTime } from '@/utils/ruoyi';

/** 任务状态「已驳回」（与后端 TaskStatus.REJECTED 一致，字典 biz_flow_task_status） */
const REJECTED_TASK_STATUS = '2';

/** 弹窗状态（title / visible / closeDialog） */
const { title, visible, closeDialog } = useDialog();

const loading = ref(false);

/** 驳回记录 */
const rejectList = ref<Array<{ operatorName: string; rejectTime: string; reason: string }>>([]);

/**
 * 打开驳回原因弹窗
 *
 * 数据取自流程链路的「已驳回」任务 —— 后端驳回时把审批意见、处理时间、处理人写在该任务上。
 *
 * ⚠️ 只覆盖**当前这一轮**：重新发起会把上一轮任务逻辑删除（`BizFlowServiceImpl#doRestart`），
 * 链路接口因此只返回本轮任务。这正是需要的口径 —— 处于「已驳回」状态时对应的就是本轮的驳回。
 * 同一轮内可能有多条（先驳回到中间节点、之后又被驳回至发起人），全部列出，最近一次在最前。
 *
 * @param options.businessType 流程业务类型（与后端 FlowBusinessType 的 code 一致）
 * @param options.businessId   业务主键（字符串形态，避免雪花 ID 精度丢失）
 */
const open = async (options: { businessType: string; businessId: string | number }) => {
  title.value = '驳回原因';
  rejectList.value = [];
  visible.value = true;
  loading.value = true;
  try {
    // 按业务类型 + 业务主键定位流程实例（业务主键以字符串传递，避免雪花 ID 精度丢失）
    // 后端保证同一业务恒等于一条实例，但接口固定按 instanceId 升序返回，直接取第一行会拿到最旧的一条；
    // 故取一页后在本地选 instanceId 最大的一条 —— 19 位雪花 ID 定宽，字符串比较等价于数值序，禁止 Number() 转换
    const instanceRes = await listFlowInstance({
      businessType: options.businessType,
      businessId: String(options.businessId),
      pageNum: 1,
      pageSize: 50
    });
    const instance = (instanceRes.rows || []).reduce<any>(
      (latest, cur) => (latest && String(latest.instanceId) >= String(cur.instanceId) ? latest : cur),
      null
    );
    if (!instance) {
      return;
    }
    // 链路按 taskId 升序返回（即实际执行顺序），倒序后即「最近一次驳回在最前」。
    // filter 已产出新数组，这里的 reverse 不会改动接口返回的原始数据
    const chainRes = await getFlowChain(instance.instanceId);
    rejectList.value = (chainRes.data || [])
      .filter((task: any) => String(task.status) === REJECTED_TASK_STATUS)
      .reverse()
      .map((task: any) => ({
        operatorName: task.assigneeNickName || '--',
        rejectTime: task.handleTime ? (parseTime(task.handleTime) as string) : '--',
        reason: task.commentContent || '--'
      }));
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>
