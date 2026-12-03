<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="600px" append-to-body destroy-on-close>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="上级配置" prop="parentId">
        <el-tree-select
          v-model="form.parentId"
          :data="parentOptions"
          :props="{ value: 'id', label: 'name', children: 'children' } as any"
          value-key="id"
          placeholder="选择上级配置"
          check-strictly
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="配置类型" prop="configType">
        <el-select v-model="form.configType" placeholder="请选择配置类型" style="width: 100%" @change="handleTypeChange">
          <el-option v-for="dict in typeOptions" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="配置名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入配置名称" maxlength="100" />
      </el-form-item>
      <el-form-item label="配置键" prop="configKey">
        <el-input v-model="form.configKey" placeholder="可为空；全局唯一，业务按配置键引用该节点" maxlength="100" clearable />
      </el-form-item>
      <el-form-item label="配置值" prop="configValue">
        <el-input v-model="form.configValue" placeholder="请输入配置值" maxlength="500" />
      </el-form-item>
      <el-form-item label="显示排序" prop="orderNum">
        <el-input-number v-model="form.orderNum" controls-position="right" :min="0" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="visible = false">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="ConfigTreeForm" lang="ts">
import { addConfigTree, getConfigTree, treeConfigTree, updateConfigTree } from '@/api/system/configTree';
import { ConfigTreeForm } from '@/api/system/configTree/types';

/** 上级配置下拉节点：虚拟顶级节点 id 用 0，与后端顶层 parent_id 一致 */
interface ParentOption {
  id: number | string;
  name: string;
  children?: ParentOption[];
}

/** 顶层虚拟节点（id 0 为后端约定的顶层 parent_id，不是真实节点，全程不做数值转换） */
const TOP_OPTION: ParentOption = { id: 0, name: '顶级' };

defineProps<{ typeOptions: DictDataOption[] }>();
const emit = defineEmits<{ (e: 'success'): void }>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;

const visible = ref(false);
const dialogTitle = ref('');
const formRef = ref<ElFormInstance>();
const parentOptions = ref<ParentOption[]>([TOP_OPTION]);

const initForm: ConfigTreeForm = {
  id: undefined,
  parentId: 0,
  name: undefined,
  configType: undefined,
  configKey: undefined,
  configValue: undefined,
  orderNum: 0,
  remark: undefined
};
const form = ref<ConfigTreeForm>({ ...initForm });

const rules = {
  configType: [{ required: true, message: '配置类型不能为空', trigger: 'change' }],
  name: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  orderNum: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }]
};

/** 加载上级配置下拉（只取同一配置域的树，避免把节点挂到别的域上） */
const loadParentOptions = async () => {
  if (!form.value.configType) {
    parentOptions.value = [TOP_OPTION];
    return;
  }
  const res = await treeConfigTree({ configType: form.value.configType });
  parentOptions.value = [TOP_OPTION, ...(proxy?.handleTree<ParentOption>(res.data, 'id') || [])];
};

/**
 * 打开弹窗
 * @param payload 有 id 为修改；否则为新增，parentId / configType 由调用方带入
 */
const open = async (payload: { id?: number | string; parentId?: number | string; configType?: string } = {}) => {
  form.value = { ...initForm, ...payload };
  if (payload.id) {
    const res = await getConfigTree(payload.id);
    form.value = { ...initForm, ...res.data };
  }
  await loadParentOptions();
  visible.value = true;
  dialogTitle.value = payload.id ? '修改配置' : '新增配置';
};

/** 换配置域 = 换一棵树：上级配置必须清回顶级，并按新域重新加载下拉 */
const handleTypeChange = async () => {
  form.value.parentId = 0;
  await loadParentOptions();
};

const submitForm = () => {
  formRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    form.value.id ? await updateConfigTree(form.value) : await addConfigTree(form.value);
    proxy?.$modal.msgSuccess('操作成功');
    visible.value = false;
    emit('success');
  });
};

defineExpose({ open });
</script>
