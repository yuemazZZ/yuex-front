<template>
  <el-dialog v-model="visible" :title="title" width="560px" append-to-body>
    <div v-loading="loading" class="min-h-[200px]">
      <FlowChain v-if="chainItems.length" :items="chainItems" :instance-id="flowInstanceId" />
      <el-empty v-else-if="!loading" description="暂无审批流程" />
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="closeDialog">关 闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="FlowViewDialog" lang="ts">
import { getFlowChain } from '@/api/biz/flow';
import { listFlowInstance } from '@/api/biz/flow/flowInstance';
import { buildChainItems, FlowChainItem } from './flowChain';
import useDialog from '@/hooks/useDialog';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const { biz_flow_task_status } = toRefs<any>(proxy?.useDict('biz_flow_task_status'));

/** 弹窗状态（title / visible / closeDialog） */
const { title, visible, closeDialog } = useDialog();

const loading = ref(false);

/** 审批链路节点 */
const chainItems = ref<FlowChainItem[]>([]);
/** 当前查看的流程实例ID（用于点击节点加载审批任务拓展） */
const flowInstanceId = ref<string | number>();

/**
 * 打开流程查看弹窗
 *
 * 供业务页面展示某条业务数据对应的审批链路（如业务单据的「进行中 / 待确认」阶段）。
 *
 * @param options.businessType 流程业务类型（与后端 FlowBusinessType 的 code 一致）
 * @param options.businessId   业务主键（字符串形态，避免雪花 ID 精度丢失）
 * @param options.title        弹窗标题，默认「流程查看」
 */
const open = async (options: { businessType: string; businessId: string | number; title?: string }) => {
  title.value = options.title || '流程查看';
  chainItems.value = [];
  visible.value = true;
  loading.value = true;
  try {
    // 按业务类型 + 业务主键定位流程实例（业务主键以字符串传递，避免雪花 ID 精度丢失）
    // 接口固定按 instanceId 升序返回，取一页后在本地选 instanceId 最大的一条 —— 19 位雪花 ID 定宽，字符串比较等价于数值序，禁止 Number() 转换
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
    flowInstanceId.value = instance.instanceId;
    const chainRes = await getFlowChain(instance.instanceId);
    chainItems.value = buildChainItems(chainRes.data || [], biz_flow_task_status.value);
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>
