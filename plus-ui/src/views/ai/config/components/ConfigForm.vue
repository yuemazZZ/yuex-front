<template>
  <el-dialog v-model="visible" :title="title" width="760px" append-to-body>
    <el-form ref="configFormRef" :model="form" :rules="rules" label-width="110px">
      <el-row>
        <el-col :span="12">
          <el-form-item label="配置名称" prop="configName">
            <el-input v-model="form.configName" placeholder="如：默认配置 / 散户客服" maxlength="100" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="使用场景" prop="scene">
            <el-input v-model="form.scene" placeholder="如 default / customer_service" maxlength="50" :disabled="sceneLocked" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="服务地址" prop="baseUrl">
            <el-input v-model="form.baseUrl" placeholder="OpenAI 兼容地址，不带尾部斜杠，如 https://api.deepseek.com" maxlength="200" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="模型" prop="model">
            <el-input v-model="form.model" placeholder="如 deepseek-chat / qwen-plus" maxlength="100" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="密钥" prop="apiKey">
            <el-input
              v-model="form.apiKey"
              type="password"
              show-password
              :placeholder="apiKeyPlaceholder"
              maxlength="500"
            />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="系统提示词" prop="systemPrompt">
            <el-input v-model="form.systemPrompt" type="textarea" :rows="5" placeholder="留空则使用内置客服人设（优先依据知识库、不编造功能）" />
          </el-form-item>
        </el-col>

        <el-col :span="8">
          <el-form-item label="采样温度" prop="temperature">
            <el-input-number v-model="form.temperature" :min="0" :max="2" :step="0.1" :precision="2" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="最大 token" prop="maxTokens">
            <el-input-number v-model="form.maxTokens" :min="16" :max="32768" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="历史轮数" prop="historyRounds">
            <el-input-number v-model="form.historyRounds" :min="0" :max="50" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="调用超时(秒)" prop="requestTimeout">
            <el-input-number v-model="form.requestTimeout" :min="10" :max="600" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="召回条数" prop="ragTopK">
            <el-input-number v-model="form.ragTopK" :min="0" :max="20" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="召回阈值" prop="ragMinScore">
            <el-input-number v-model="form.ragMinScore" :min="0" :max="1" :step="0.05" :precision="2" controls-position="right" style="width: 100%" />
          </el-form-item>
        </el-col>

        <el-col :span="12">
          <el-form-item label="知识库检索" prop="ragEnabled">
            <el-radio-group v-model="form.ragEnabled">
              <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="默认配置" prop="isDefault">
            <el-radio-group v-model="form.isDefault">
              <el-radio v-for="dict in sys_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="form.status">
              <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" maxlength="500" />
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

<script setup name="AiConfigForm" lang="ts">
import { addAiConfig, getAiConfig, updateAiConfig } from '@/api/ai/config';
import { AiConfigForm, AiConfigVO } from '@/api/ai/config/types';
import useDialog from '@/hooks/useDialog';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_yes_no, sys_normal_disable } = toRefs<any>(proxy?.useDict('sys_yes_no', 'sys_normal_disable'));

const emit = defineEmits<{ (e: 'success'): void }>();

const { title, visible, closeDialog } = useDialog();

const configFormRef = ref<ElFormInstance>();
const submitting = ref(false);
/** 当前是否已配置密钥（编辑时给出提示，避免误以为密钥丢了） */
const apiKeyConfigured = ref(false);
/** 场景是配置的匹配键，编辑时不让改，避免已有会话/前端传的 scene 失去对应配置 */
const sceneLocked = ref(false);

const apiKeyPlaceholder = computed(() => (apiKeyConfigured.value ? '已配置，留空表示不修改' : '请输入 API Key（Bearer Token）'));

const initFormData: AiConfigForm = {
  configId: undefined,
  configName: '',
  scene: 'default',
  baseUrl: 'https://api.deepseek.com',
  apiKey: '',
  model: 'deepseek-chat',
  systemPrompt: '',
  temperature: 0.7,
  maxTokens: 1024,
  historyRounds: 10,
  requestTimeout: 120,
  ragEnabled: 'Y',
  ragTopK: 4,
  ragMinScore: 0.25,
  isDefault: 'N',
  status: '0',
  remark: ''
};

const form = ref<AiConfigForm>({ ...initFormData });

const rules = {
  configName: [{ required: true, message: '配置名称不能为空', trigger: 'blur' }],
  scene: [
    { required: true, message: '使用场景不能为空', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_-]{1,50}$/, message: '只能由英文字母、数字、下划线、中划线组成，长度不超过 50', trigger: 'blur' }
  ],
  baseUrl: [
    { required: true, message: '服务地址不能为空', trigger: 'blur' },
    { pattern: /^https?:\/\/\S+$/, message: '必须是以 http:// 或 https:// 开头的地址', trigger: 'blur' }
  ],
  model: [{ required: true, message: '模型不能为空', trigger: 'blur' }],
  temperature: [{ required: true, message: '采样温度不能为空', trigger: 'change' }],
  maxTokens: [{ required: true, message: '最大 token 不能为空', trigger: 'change' }],
  historyRounds: [{ required: true, message: '历史轮数不能为空', trigger: 'change' }],
  requestTimeout: [{ required: true, message: '调用超时不能为空', trigger: 'change' }],
  ragEnabled: [{ required: true, message: '请选择是否启用知识库检索', trigger: 'change' }],
  ragTopK: [{ required: true, message: '召回条数不能为空', trigger: 'change' }],
  ragMinScore: [{ required: true, message: '召回阈值不能为空', trigger: 'change' }],
  isDefault: [{ required: true, message: '请选择是否默认配置', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
};

/**
 * 打开弹窗
 *
 * @param row 待修改的配置；不传则为新增
 */
const open = async (row?: AiConfigVO) => {
  form.value = { ...initFormData };
  apiKeyConfigured.value = false;
  configFormRef.value?.resetFields();
  if (row?.configId) {
    const res = await getAiConfig(row.configId);
    const detail = res.data;
    Object.assign(form.value, {
      ...detail,
      // 后端 BigDecimal 序列化为字符串，input-number 需要数字
      temperature: detail.temperature == null ? initFormData.temperature : Number(detail.temperature),
      ragMinScore: detail.ragMinScore == null ? initFormData.ragMinScore : Number(detail.ragMinScore),
      // 不在表单回显密钥，留空即不修改
      apiKey: ''
    });
    apiKeyConfigured.value = !!detail.apiKey;
    sceneLocked.value = true;
    title.value = '修改 AI 配置';
  } else {
    sceneLocked.value = false;
    title.value = '新增 AI 配置';
  }
  visible.value = true;
};

/** 提交表单 */
const submitForm = () => {
  configFormRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    submitting.value = true;
    try {
      form.value.configId ? await updateAiConfig(form.value) : await addAiConfig(form.value);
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
