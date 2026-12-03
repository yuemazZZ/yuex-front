<template>
  <div class="p-2">
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="条目名称" prop="entryName">
              <el-input v-model="queryParams.entryName" placeholder="请输入条目名称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="跳转类型" prop="linkType">
              <el-select v-model="queryParams.linkType" placeholder="请选择跳转类型" clearable style="width: 160px">
                <el-option v-for="dict in sys_quick_entry_link_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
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
            <el-button v-hasPermi="['system:quickEntry:add']" type="primary" plain icon="Plus" @click="handleAdd">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:quickEntry:edit']" type="success" plain icon="Edit" :disabled="single" @click="handleUpdate()"
              >修改</el-button
            >
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:quickEntry:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">
              删除
            </el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table v-loading="loading" border :data="entryList" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="图标" align="center" width="80">
          <template #default="scope">
            <el-image v-if="scope.row.iconUrl" :src="scope.row.iconUrl" fit="cover" class="entry-icon-img" />
            <!-- 未配置图标时用名称首字兜底，与首页常用功能的占位表现保持一致 -->
            <span v-else class="entry-icon-placeholder">{{ (scope.row.entryName || '').charAt(0) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="条目名称" align="center" prop="entryName" :show-overflow-tooltip="true" />
        <el-table-column label="跳转类型" align="center" prop="linkType" width="100">
          <template #default="scope">
            <dict-tag :options="sys_quick_entry_link_type" :value="scope.row.linkType" />
          </template>
        </el-table-column>
        <el-table-column label="跳转地址" align="center" prop="path" :show-overflow-tooltip="true" />
        <el-table-column label="移动端路由" align="center" prop="appPath" :show-overflow-tooltip="true" />
        <el-table-column label="默认展示" align="center" prop="isDefault" width="100">
          <template #default="scope">
            <dict-tag :options="sys_yes_no" :value="scope.row.isDefault" />
          </template>
        </el-table-column>
        <el-table-column label="排序" align="center" prop="orderNum" width="80" />
        <el-table-column label="状态" align="center" prop="status" width="100">
          <template #default="scope">
            <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" prop="createTime" width="160">
          <template #default="scope">
            <span>{{ proxy.parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="150" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['system:quickEntry:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)"></el-button>
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['system:quickEntry:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)"></el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <!-- 添加或修改常用功能对话框 -->
    <entry-form ref="entryFormRef" @success="getList" />
  </div>
</template>

<script setup name="QuickEntry" lang="ts">
import { delQuickEntry, listQuickEntry } from '@/api/system/quickEntry';
import { QuickEntryQuery, QuickEntryVO } from '@/api/system/quickEntry/types';
import EntryForm from './components/EntryForm.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_quick_entry_link_type, sys_yes_no, sys_normal_disable } = toRefs<any>(
  proxy?.useDict('sys_quick_entry_link_type', 'sys_yes_no', 'sys_normal_disable')
);

const entryList = ref<QuickEntryVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<string | number>>([]);
const single = ref(true);
const multiple = ref(true);
const total = ref(0);

const queryFormRef = ref<ElFormInstance>();
const entryFormRef = ref<InstanceType<typeof EntryForm>>();

const queryParams = ref<QuickEntryQuery>({
  pageNum: 1,
  pageSize: 10,
  entryName: '',
  linkType: '',
  isDefault: '',
  status: ''
});

/** 查询常用功能条目列表 */
const getList = async () => {
  loading.value = true;
  try {
    const res = await listQuickEntry(queryParams.value);
    entryList.value = res.rows;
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
const handleSelectionChange = (selection: QuickEntryVO[]) => {
  ids.value = selection.map((item) => item.entryId);
  single.value = selection.length != 1;
  multiple.value = !selection.length;
};

/** 新增按钮操作 */
const handleAdd = () => {
  entryFormRef.value?.open();
};

/** 修改按钮操作 */
const handleUpdate = (row?: QuickEntryVO) => {
  // 工具栏按钮不传 row，此时取表格中唯一选中的那条；open() 只用到 entryId，其余字段由详情接口补齐
  const entryId = row?.entryId ?? ids.value[0];
  if (entryId == null) return;
  entryFormRef.value?.open({ entryId } as QuickEntryVO);
};

/** 删除按钮操作 */
const handleDelete = async (row?: QuickEntryVO) => {
  const entryIds = row?.entryId || ids.value;
  await proxy?.$modal.confirm('是否确认删除所选常用功能条目？');
  await delQuickEntry(entryIds);
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.entry-icon-img {
  width: 26px;
  height: 26px;
  border-radius: 4px;
  vertical-align: middle;
}

.entry-icon-placeholder {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  background-color: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  font-size: 13px;
  vertical-align: middle;
}
</style>
