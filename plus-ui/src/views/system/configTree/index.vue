<template>
  <div class="p-2">
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="配置类型" prop="configType">
              <el-select v-model="queryParams.configType" placeholder="请选择配置类型" style="width: 200px" @change="handleQuery">
                <el-option v-for="dict in sys_config_tree_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="配置名称" prop="name">
              <el-input v-model="queryParams.name" placeholder="请输入配置名称" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="配置键" prop="configKey">
              <el-input v-model="queryParams.configKey" placeholder="请输入配置键" clearable @keyup.enter="handleQuery" />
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
        <el-row :gutter="10">
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:configTree:add']" type="primary" plain icon="Plus" @click="handleAdd()">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button type="info" plain icon="Sort" @click="handleToggleExpandAll">展开/折叠</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['system:configTree:remove']" type="danger" plain icon="Refresh" @click="handleRefreshCache">刷新缓存</el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table
        ref="configTreeTableRef"
        v-loading="loading"
        :data="configList"
        row-key="id"
        border
        :tree-props="{ children: 'children' }"
        :default-expand-all="isExpandAll"
      >
        <el-table-column prop="name" label="配置名称" width="260"></el-table-column>
        <el-table-column prop="configKey" align="center" label="配置键" width="180" :show-overflow-tooltip="true"></el-table-column>
        <el-table-column prop="configType" align="center" label="配置类型" width="140">
          <template #default="scope">
            <dict-tag :options="sys_config_tree_type" :value="scope.row.configType" />
          </template>
        </el-table-column>
        <el-table-column prop="configValue" align="center" label="配置值" width="200" :show-overflow-tooltip="true"></el-table-column>
        <el-table-column prop="orderNum" align="center" label="排序" width="80"></el-table-column>
        <el-table-column label="创建时间" align="center" prop="createTime" width="180">
          <template #default="scope">
            <span>{{ proxy.parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="remark" align="center" label="备注" :show-overflow-tooltip="true"></el-table-column>
        <el-table-column fixed="right" align="center" label="操作" width="160">
          <template #default="scope">
            <el-tooltip content="修改" placement="top">
              <el-button v-hasPermi="['system:configTree:edit']" link type="primary" icon="Edit" @click="handleUpdate(scope.row)" />
            </el-tooltip>
            <el-tooltip content="新增下级" placement="top">
              <el-button v-hasPermi="['system:configTree:add']" link type="primary" icon="Plus" @click="handleAdd(scope.row)" />
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['system:configTree:remove']" link type="primary" icon="Delete" @click="handleDelete(scope.row)" />
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <ConfigTreeForm ref="configTreeFormRef" :type-options="sys_config_tree_type" @success="getList" />
  </div>
</template>

<script setup name="ConfigTree" lang="ts">
import { delConfigTree, refreshConfigTreeCache, treeConfigTree } from '@/api/system/configTree';
import { ConfigTreeQuery, ConfigTreeVO } from '@/api/system/configTree/types';
import ConfigTreeForm from './components/ConfigTreeForm.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_config_tree_type } = toRefs<any>(proxy?.useDict('sys_config_tree_type'));

const configList = ref<ConfigTreeVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const isExpandAll = ref(true);

const configTreeTableRef = ref<ElTableInstance>();
const queryFormRef = ref<ElFormInstance>();
const configTreeFormRef = ref<InstanceType<typeof ConfigTreeForm>>();

const queryParams = ref<Partial<ConfigTreeQuery>>({
  name: undefined,
  configKey: undefined,
  configType: undefined,
  configValue: undefined
});

/** 查询列表（后端返回扁平列表，这里按 id/parentId 组装成树） */
const getList = async () => {
  loading.value = true;
  const res = await treeConfigTree(queryParams.value);
  configList.value = proxy?.handleTree<ConfigTreeVO>(res.data, 'id') || [];
  loading.value = false;
};

/** 搜索按钮操作 */
const handleQuery = () => {
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.value.configType = defaultConfigType.value;
  handleQuery();
};

/** 新增按钮操作（row 有值为加下级，否则加顶级） */
const handleAdd = (row?: ConfigTreeVO) => {
  configTreeFormRef.value?.open(row ? { parentId: row.id, configType: row.configType } : { configType: queryParams.value.configType });
};

/** 修改按钮操作 */
const handleUpdate = (row: ConfigTreeVO) => {
  configTreeFormRef.value?.open({ id: row.id });
};

/** 删除按钮操作 */
const handleDelete = async (row: ConfigTreeVO) => {
  await proxy?.$modal.confirm('是否确认删除配置名称"' + row.name + '"的数据项？');
  await delConfigTree(row.id);
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

/** 刷新缓存（清空后端「配置键→名称」翻译缓存；本页数据是实时查询的，不受缓存影响，故不用重查列表） */
const handleRefreshCache = async () => {
  await refreshConfigTreeCache();
  proxy?.$modal.msgSuccess('刷新成功');
};

/** 展开/折叠操作 */
const handleToggleExpandAll = () => {
  isExpandAll.value = !isExpandAll.value;
  toggleExpandAll(configList.value, isExpandAll.value);
};
/** 展开/折叠所有 */
const toggleExpandAll = (data: ConfigTreeVO[], status: boolean) => {
  data.forEach((item) => {
    configTreeTableRef.value?.toggleRowExpansion(item, status);
    if (item.children && item.children.length > 0) toggleExpandAll(item.children, status);
  });
};

/**
 * 默认聚焦的配置域（字典第一项）。
 * 所有配置域混在一棵树里没有意义，因此首次进入默认选中一个类型。
 */
const defaultConfigType = computed(() => sys_config_tree_type.value?.[0]?.value);
const dictInited = ref(false);
watch(
  sys_config_tree_type,
  (dicts) => {
    if (dictInited.value || !dicts?.length) return;
    dictInited.value = true;
    resetQuery();
  },
  { immediate: true }
);

onMounted(() => {
  // 未配置任何配置域（字典为空）时兜底拉一次，否则页面一直空着
  if (!dictInited.value) getList();
});
</script>
