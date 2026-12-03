<template>
  <el-dialog v-model="visible" :title="title" width="680px" append-to-body>
    <el-form ref="entryFormRef" :model="form" :rules="rules" label-width="100px">
      <el-row>
        <el-col :span="12">
          <el-form-item label="条目名称" prop="entryName">
            <el-input v-model="form.entryName" placeholder="请输入条目名称" maxlength="20" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="显示顺序" prop="orderNum">
            <el-input-number v-model="form.orderNum" :min="0" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="跳转类型" prop="linkType">
            <el-select v-model="form.linkType" placeholder="请选择跳转类型" style="width: 100%">
              <el-option v-for="dict in sys_quick_entry_link_type" :key="dict.value" :label="dict.label" :value="dict.value" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="默认展示" prop="isDefault">
            <el-radio-group v-model="form.isDefault">
              <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <!-- 提示语随跳转类型切换：站内要的是路由路径，外链要的是完整 URL，写错会直接跳到 404 -->
          <el-form-item label="跳转地址" prop="path">
            <el-input v-model="form.path" :placeholder="pathPlaceholder" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <!-- 移动端路由与 PC 的 path 分开存：App 内的路径格式和 PC 路由不一致，选填 -->
          <el-form-item label="移动端路由" prop="appPath">
            <el-input v-model="form.appPath" placeholder="选填，App 内跳转路径" maxlength="255" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="图标" prop="icon">
            <image-upload v-model="form.icon" :limit="1" :file-size="2" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="所需权限" prop="perms">
            <el-input v-model="form.perms" placeholder="如 system:user:list；留空则不做权限判断" maxlength="100" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" maxlength="200" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" :loading="submitting" @click="submitForm">确 定</el-button>
        <el-button @click="closeDialog">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="QuickEntryForm" lang="ts">
import { addQuickEntry, getQuickEntry, updateQuickEntry } from '@/api/system/quickEntry';
import { QuickEntryForm, QuickEntryVO } from '@/api/system/quickEntry/types';
import useDialog from '@/hooks/useDialog';

/** 跳转类型：站内路由 */
const LINK_TYPE_ROUTE = '0';
/** 跳转类型：外链 */
const LINK_TYPE_EXTERNAL = '1';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_quick_entry_link_type, sys_yes_no, sys_normal_disable } = toRefs<any>(
  proxy?.useDict('sys_quick_entry_link_type', 'sys_yes_no', 'sys_normal_disable')
);

const emit = defineEmits<{ (e: 'success'): void }>();

const { title, visible, closeDialog } = useDialog();

const entryFormRef = ref<ElFormInstance>();
const submitting = ref(false);

const initFormData: QuickEntryForm = {
  entryId: undefined,
  entryName: '',
  icon: undefined,
  path: '',
  appPath: '',
  linkType: LINK_TYPE_ROUTE,
  perms: '',
  isDefault: 'Y',
  orderNum: 0,
  status: '0',
  remark: ''
};

const form = ref<QuickEntryForm>({ ...initFormData });

/** 跳转地址的提示语，随跳转类型变化 */
const pathPlaceholder = computed(() =>
  form.value.linkType === LINK_TYPE_EXTERNAL ? '请输入完整外链地址，如 https://example.com' : '请输入站内路由路径，如 /system/user'
);

const rules = {
  entryName: [{ required: true, message: '条目名称不能为空', trigger: 'blur' }],
  linkType: [{ required: true, message: '跳转类型不能为空', trigger: 'change' }],
  isDefault: [{ required: true, message: '请选择是否默认展示', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  orderNum: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }],
  path: [
    { required: true, message: '跳转地址不能为空', trigger: 'blur' },
    {
      // 站内路由必须是 / 开头的绝对路径，否则 router.push 会按相对路径拼接而落到意外路由
      validator: (rule: any, value: string, callback: any) => {
        if (form.value.linkType === LINK_TYPE_ROUTE && value && !value.startsWith('/')) {
          callback(new Error('站内路由路径必须以 / 开头'));
          return;
        }
        if (form.value.linkType === LINK_TYPE_EXTERNAL && value && !/^https?:\/\//i.test(value)) {
          callback(new Error('外链地址必须以 http:// 或 https:// 开头'));
          return;
        }
        callback();
      },
      trigger: 'blur'
    }
  ]
};

/**
 * 打开弹窗
 *
 * @param row 待修改的条目；不传则为新增
 */
const open = async (row?: QuickEntryVO) => {
  form.value = { ...initFormData };
  entryFormRef.value?.resetFields();
  if (row?.entryId) {
    // 回显走详情接口而非表格行数据：表格未返回 remark 等字段，且 icon 需要原始 ossId
    const res = await getQuickEntry(row.entryId);
    // icon 统一转成字符串：后端小 ossId 会序列化成数字，而 ImageUpload 只认 ossId 字符串
    const { icon, ...rest } = res.data;
    Object.assign(form.value, rest, { icon: icon == null ? undefined : String(icon) });
    title.value = '修改常用功能';
  } else {
    title.value = '新增常用功能';
  }
  visible.value = true;
};

/** 提交表单 */
const submitForm = () => {
  entryFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    submitting.value = true;
    try {
      form.value.entryId ? await updateQuickEntry(form.value) : await addQuickEntry(form.value);
      proxy?.$modal.msgSuccess('操作成功');
      closeDialog();
      emit('success');
    } finally {
      submitting.value = false;
    }
  });
};

defineExpose({ open });
</script>
