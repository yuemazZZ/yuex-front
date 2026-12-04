<template>
  <div class="p-2">
    <el-alert
      class="mb-[10px]"
      type="info"
      :closable="false"
      title="知识库是智能客服回答「系统怎么用」的资料源：保存时按段落自动切片，提问时按关键词召回拼进提示词。"
    />

    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="标题" prop="title">
              <el-input v-model="queryParams.title" placeholder="请输入标题" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="分类" prop="category">
              <el-input v-model="queryParams.category" placeholder="如 登录认证" clearable @keyup.enter="handleQuery" />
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
            <el-button v-hasPermi="['ai:knowledge:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['ai:knowledge:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">删除</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['ai:knowledge:edit']" type="warning" plain icon="Refresh" :loading="rebuilding" @click="handleRebuildChunks">
              重建切片
            </el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="knowledgeList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="标题" align="center" prop="title" :show-overflow-tooltip="true" />
        <el-table-column label="分类" align="center" prop="category" width="140" />
        <el-table-column label="切片数" align="center" prop="chunkCount" width="90" />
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
              <el-button v-hasPermi="['ai:knowledge:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['ai:knowledge:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <knowledge-form ref="knowledgeFormRef" @success="getList" />
  </div>
</template>

<script setup name="AiKnowledge" lang="ts">
import { delAiKnowledge, listAiKnowledge, rebuildKnowledgeChunks } from '@/api/ai/knowledge';
import { AiKnowledgeQuery, AiKnowledgeVO } from '@/api/ai/knowledge/types';
import KnowledgeForm from './components/KnowledgeForm.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const knowledgeList = ref<AiKnowledgeVO[]>([]);
const loading = ref(true);
const rebuilding = ref(false);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const multiple = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();
const knowledgeFormRef = ref<InstanceType<typeof KnowledgeForm>>();

const queryParams = ref<AiKnowledgeQuery>({
  pageNum: 1,
  pageSize: 10,
  title: '',
  category: '',
  status: ''
});

/** 查询知识库列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listAiKnowledge(queryParams.value);
    knowledgeList.value = res.rows;
    total.value = res.total;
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

/** 多选框选中数据 */
const handleSelectionChange = (selection: AiKnowledgeVO[]) => {
  ids.value = selection.map((item) => item.knowledgeId);
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  knowledgeFormRef.value?.open();
};

/** 修改按钮操作 */
const handleUpdate = (row: AiKnowledgeVO) => {
  knowledgeFormRef.value?.open(row);
};

/** 删除按钮操作 */
const handleDelete = async (row?: AiKnowledgeVO) => {
  const knowledgeIds = row?.knowledgeId || ids.value;
  await proxy?.$modal.confirm('是否确认删除所选知识文档？删除后对应切片一并清除，已发生的对话记录不受影响。');
  await delAiKnowledge(knowledgeIds);
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

/** 重建全部切片（手工改过库或导入演示数据后使用） */
const handleRebuildChunks = async () => {
  await proxy?.$modal.confirm('将按正文重新生成全部知识切片，是否继续？');
  rebuilding.value = true;
  try {
    const res = await rebuildKnowledgeChunks();
    proxy?.$modal.msgSuccess(`已重建 ${res.data} 篇知识文档的切片`);
    await getList();
  } finally {
    rebuilding.value = false;
  }
};

onMounted(() => {
  getList();
});
</script>
