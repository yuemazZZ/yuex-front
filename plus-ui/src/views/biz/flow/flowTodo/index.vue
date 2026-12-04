<template>
  <div class="p-2">
    <el-card shadow="hover" class="mb-[10px]">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item label="流程标题" prop="title">
          <el-input v-model="queryParams.title" placeholder="请输入流程标题" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="业务类型" prop="businessType">
          <el-select v-model="queryParams.businessType" placeholder="请选择业务类型" clearable>
            <el-option v-for="dict in biz_flow_business_type" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <el-table v-loading="loading" border :data="todoList">
        <el-table-column label="流程标题" align="center" prop="title" show-overflow-tooltip />
        <el-table-column label="业务类型" align="center" prop="businessType" width="160">
          <template #default="scope">
            <dict-tag :options="biz_flow_business_type" :value="scope.row.businessType" />
          </template>
        </el-table-column>
        <el-table-column label="节点名称" align="center" prop="nodeName" width="140" />
        <el-table-column label="状态" align="center" prop="status" width="100">
          <template #default="scope">
            <dict-tag :options="biz_flow_task_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="发起人" align="center" prop="initiatorNickName" width="100" />
        <el-table-column label="指派时间" align="center" prop="assignTime" width="180">
          <template #default="scope">
            <span>{{ parseTime(scope.row.assignTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" fixed="right" class-name="small-padding fixed-width" width="100">
          <template #default="scope">
            <el-tooltip content="处理" placement="top">
              <el-button link type="primary" icon="Edit" @click="handleTask(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>

    <!-- 处理弹窗：业务内容 + 流程链路 + 转办 / 驳回 / 同意 -->
    <flow-task-dialog ref="flowTaskDialogRef" @success="getList" />
  </div>
</template>

<script setup name="FlowTodo" lang="ts">
import { useRoute } from 'vue-router';
import { listFlowTodo } from '@/api/biz/flow/flowTodo';
import { FlowTaskInfoVo } from '@/api/biz/flow/flowTodo/types';
import FlowTaskDialog from '../components/FlowTaskDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const { biz_flow_task_status, biz_flow_business_type } = toRefs<any>(proxy?.useDict('biz_flow_task_status', 'biz_flow_business_type'));

const loading = ref(true);
const total = ref(0);
const todoList = ref<FlowTaskInfoVo[]>([]);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<{ pageNum: number; pageSize: number; businessType?: string; title?: string }>({
  pageNum: 1,
  pageSize: 10,
  businessType: undefined,
  title: undefined
});

const flowTaskDialogRef = ref<InstanceType<typeof FlowTaskDialog>>();

/**
 * 深链任务ID
 *
 * 首页待办整行点击会带 taskId 跳转过来（/flow/flowTodo?taskId=xxx），
 * 列表加载后在本页数据里定位该任务并自动打开处理弹窗。
 */
const pendingTaskId = ref('');

/** 从路由读取深链任务ID（首次挂载与 keep-alive 二次激活都要读） */
const readDeepLinkTaskId = () => {
  const taskId = route.query.taskId;
  pendingTaskId.value = taskId == null ? '' : String(taskId);
};

/** 列表加载后尝试打开深链任务；找不到时提示（任务可能已被处理，或不在当前页） */
const openDeepLinkTask = () => {
  if (!pendingTaskId.value) return;
  const taskId = pendingTaskId.value;
  pendingTaskId.value = '';
  const row = todoList.value.find((item) => String(item.taskId) === taskId);
  if (row) {
    flowTaskDialogRef.value?.open(row, 'handle');
  } else {
    proxy?.$modal.msgWarning('任务不在当前页，请刷新或在列表中查找');
  }
};

/** 查询我的待办列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listFlowTodo(queryParams.value);
    todoList.value = res.rows;
    total.value = res.total;
    openDeepLinkTask();
  } catch {
    // 失败提示由 request 统一负责，列表置空避免残留上一次数据
    todoList.value = [];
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
  handleQuery();
};

/** 处理按钮：打开处理弹窗（转办 / 驳回 / 同意在弹窗底部） */
const handleTask = (row: FlowTaskInfoVo) => {
  flowTaskDialogRef.value?.open(row, 'handle');
};

onMounted(() => {
  readDeepLinkTaskId();
  getList();
});

// keep-alive 下首次挂载也会触发 activated，与 onMounted 叠加会双发请求，故跳过首次
let firstActivate = true;
onActivated(() => {
  if (firstActivate) {
    firstActivate = false;
    return;
  }
  // 从首页再次点待办进来时命中同一缓存页面，需重新读 taskId 才能自动打开对应任务
  readDeepLinkTaskId();
  getList();
});
</script>
