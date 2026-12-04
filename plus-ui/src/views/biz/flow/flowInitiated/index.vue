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
        <el-form-item label="状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="请选择状态" clearable>
            <el-option v-for="dict in biz_flow_instance_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <el-table v-loading="loading" border :data="initiatedList">
        <el-table-column label="流程标题" align="center" prop="title" show-overflow-tooltip />
        <el-table-column label="业务类型" align="center" prop="businessType" width="160">
          <template #default="scope">
            <dict-tag :options="biz_flow_business_type" :value="scope.row.businessType" />
          </template>
        </el-table-column>
        <el-table-column label="流程名称" align="center" prop="flowName" width="140" />
        <el-table-column label="状态" align="center" prop="status" width="100">
          <template #default="scope">
            <dict-tag :options="biz_flow_instance_status" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="当前节点" align="center" prop="currentNodeNames" width="160" show-overflow-tooltip />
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
        <el-table-column label="操作" align="center" fixed="right" class-name="small-padding fixed-width" width="100">
          <template #default="scope">
            <el-tooltip content="详情" placement="top">
              <el-button link type="primary" icon="View" @click="handleDetail(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>

    <!-- 详情弹窗：复用待办弹窗；撤销在弹窗底部（仅进行中 / 已驳回显示） -->
    <flow-task-dialog ref="flowTaskDialogRef" @success="getList" />
  </div>
</template>

<script setup name="FlowInitiated" lang="ts">
import { listFlowInitiated } from '@/api/biz/flow';
import { FlowInstanceVO } from '@/api/biz/flow/flowInstance/types';
import FlowTaskDialog from '../components/FlowTaskDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_flow_instance_status, biz_flow_business_type } = toRefs<any>(proxy?.useDict('biz_flow_instance_status', 'biz_flow_business_type'));

const loading = ref(true);
const total = ref(0);
const initiatedList = ref<FlowInstanceVO[]>([]);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<{ pageNum: number; pageSize: number; businessType?: string; title?: string; status?: string }>({
  pageNum: 1,
  pageSize: 10,
  businessType: undefined,
  title: undefined,
  status: undefined
});

const flowTaskDialogRef = ref<InstanceType<typeof FlowTaskDialog>>();

/** 查询我的发起列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listFlowInitiated(queryParams.value);
    initiatedList.value = res.rows;
    total.value = res.total;
  } catch {
    // 失败提示由 request 统一负责，列表置空避免残留上一次数据
    initiatedList.value = [];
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

/** 详情按钮：打开详情弹窗（撤销 / 重新提交在弹窗底部，按发起人身份与状态显示） */
const handleDetail = (row: FlowInstanceVO) => {
  flowTaskDialogRef.value?.open(row, 'initiated');
};

onMounted(() => {
  getList();
});

// keep-alive 下首次挂载也会触发 activated，与 onMounted 叠加会双发请求，故跳过首次
let firstActivate = true;
onActivated(() => {
  if (firstActivate) {
    firstActivate = false;
    return;
  }
  getList();
});
</script>
