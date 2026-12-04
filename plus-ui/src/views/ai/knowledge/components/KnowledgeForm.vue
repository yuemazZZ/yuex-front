<template>
  <el-dialog v-model="visible" :title="title" width="760px" append-to-body>
    <el-form ref="knowledgeFormRef" :model="form" :rules="rules" label-width="90px">
      <el-row>
        <el-col :span="16">
          <el-form-item label="标题" prop="title">
            <el-input v-model="form.title" placeholder="如：忘记密码怎么重置" maxlength="200" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="分类" prop="category">
            <el-input v-model="form.category" placeholder="如 登录认证" maxlength="50" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="关键词" prop="keywords">
            <el-input v-model="form.keywords" placeholder="补充同义词，逗号或空格分隔，如：改密码,重置密码,忘记密码" maxlength="500" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="正文" prop="content">
            <el-input
              v-model="form.content"
              type="textarea"
              :rows="12"
              placeholder="写清楚操作步骤。建议一段讲一件事（一个步骤/一个常见问题），保存后会按段落自动切片，检索效果更好。"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="form.remark" placeholder="选填" maxlength="500" />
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

<script setup name="AiKnowledgeForm" lang="ts">
import { addAiKnowledge, getAiKnowledge, updateAiKnowledge } from '@/api/ai/knowledge';
import { AiKnowledgeForm, AiKnowledgeVO } from '@/api/ai/knowledge/types';
import useDialog from '@/hooks/useDialog';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_normal_disable'));

const emit = defineEmits<{ (e: 'success'): void }>();

const { title, visible, closeDialog } = useDialog();

const knowledgeFormRef = ref<ElFormInstance>();
const submitting = ref(false);

const initFormData: AiKnowledgeForm = {
  knowledgeId: undefined,
  title: '',
  category: '',
  content: '',
  keywords: '',
  status: '0',
  remark: ''
};

const form = ref<AiKnowledgeForm>({ ...initFormData });

const rules = {
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '正文不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
};

/**
 * 打开弹窗
 *
 * @param row 待修改的知识文档；不传则为新增
 */
const open = async (row?: AiKnowledgeVO) => {
  form.value = { ...initFormData };
  knowledgeFormRef.value?.resetFields();
  if (row?.knowledgeId) {
    // 回显走详情接口：列表可能不返回完整正文
    const res = await getAiKnowledge(row.knowledgeId);
    Object.assign(form.value, res.data);
    title.value = '修改知识文档';
  } else {
    title.value = '新增知识文档';
  }
  visible.value = true;
};

/** 提交表单 */
const submitForm = () => {
  knowledgeFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    submitting.value = true;
    try {
      form.value.knowledgeId ? await updateAiKnowledge(form.value) : await addAiKnowledge(form.value);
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
