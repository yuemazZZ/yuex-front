<template>
  <div class="p-2">
    <el-alert
      v-if="status"
      class="mb-[10px]"
      :type="status.enabled ? (status.configured ? 'success' : 'warning') : 'warning'"
      :closable="false"
      :title="alertTitle"
    >
      <template #default>
        <span>总开关在「参数设置」的 <code>ai.enabled</code>；服务地址、密钥、模型、提示词、召回参数在本页按场景维护，改完即时生效。</span>
      </template>
    </el-alert>

    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="配置名称" prop="configName">
              <el-input v-model="queryParams.configName" placeholder="请输入配置名称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="使用场景" prop="scene">
              <el-input v-model="queryParams.scene" placeholder="如 default / customer_service" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 160px">
                <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
              <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>

    <el-card shadow="hover">
      <template #header>
        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5">
            <el-button v-hasPermi="['ai:config:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['ai:config:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">删除</el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="configList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="配置名称" align="center" prop="configName" :show-overflow-tooltip="true" />
        <el-table-column label="使用场景" align="center" prop="scene" width="140" />
        <el-table-column label="模型" align="center" prop="model" width="160" :show-overflow-tooltip="true" />
        <el-table-column label="服务地址" align="center" prop="baseUrl" :show-overflow-tooltip="true" />
        <el-table-column label="知识库检索" align="center" prop="ragEnabled" width="110">
          <template #default="scope">
            <dict-tag :options="sys_yes_no" :value="scope.row.ragEnabled" />
          </template>
        </el-table-column>
        <el-table-column label="默认配置" align="center" prop="isDefault" width="100">
          <template #default="scope">
            <dict-tag :options="sys_yes_no" :value="scope.row.isDefault" />
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" prop="status" width="90">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="更新时间" align="center" prop="updateTime" width="160">
          <template #default="scope">
            <span>{{ proxy.parseTime(scope.row.updateTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="130" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['ai:config:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:config:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <config-form ref="configFormRef" @success="getList" />
  </div>
</template>

<script setup name="AiConfig" lang="ts">
import { delAiConfig, listAiConfig } from '@/api/ai/config';
import { AiConfigQuery, AiConfigVO } from '@/api/ai/config/types';
import { getAiStatus } from '@/api/ai/chat';
import { AiStatusVO } from '@/api/ai/chat/types';
import ConfigForm from './components/ConfigForm.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_yes_no, sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_yes_no', 'sys_normal_disable'));

const configList = ref<AiConfigVO[]>([]);
const status = ref<AiStatusVO>();
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const multiple = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();
const configFormRef = ref<InstanceType<typeof ConfigForm>>();

const queryParams = ref<AiConfigQuery>({
  pageNum: 1,
  pageSize: 10,
  configName: '',
  scene: '',
  status: ''
});

/** 顶部状态提示语 */
const alertTitle = computed(() => {
  if (!status.value) {
    return '正在读取 AI 功能状态…';
  }
  if (!status.value.enabled) {
    return 'AI 功能未开启：对话接口会拒绝请求，请到「参数设置」把 ai.enabled 改为 true';
  }
  return status.value.configured ? `AI 功能已开启（模型：${status.value.model}）` : 'AI 功能已开启但默认配置未填密钥，对话会提示「密钥未配置」';
});

/** 查询 AI 配置列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listAiConfig(queryParams.value);
    configList.value = res.rows;
    total.value = res.total;
  } finally {
    loading.value = false;
  }
};

/** 查询功能状态 */
const loadStatus = async () => {
  const res = await getAiStatus();
  status.value = res.data;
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
const handleSelectionChange = (selection: AiConfigVO[]) => {
  ids.value = selection.map((item) => item.configId);
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  configFormRef.value?.open();
};

/** 修改按钮操作 */
const handleUpdate = (row: AiConfigVO) => {
  configFormRef.value?.open(row);
};

/** 删除按钮操作 */
const handleDelete = async (row?: AiConfigVO) => {
  const configIds = row?.configId || ids.value;
  await proxy?.$modal.confirm('是否确认删除所选 AI 配置？删除后对应场景的对话会提示「AI 参数未配置」。');
  await delAiConfig(configIds);
  await getList();
  await loadStatus();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
  loadStatus();
});
</script>
