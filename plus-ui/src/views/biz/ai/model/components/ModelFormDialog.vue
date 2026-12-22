<template>
  <el-dialog
    v-model="visible"
    width="min(860px, 96vw)"
    top="4vh"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    :show-close="!submitting"
    :before-close="handleBeforeClose"
    class="ai-model-dialog"
  >
    <template #header>
      <AiDialogHead :icon="isEdit ? EditPen : Cpu" :title="dialogTitle" :subtitle="dialogSubtitle" />
    </template>

    <div v-loading="loadingDetail" class="dialog-body">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="ai-form" scroll-to-error @submit.prevent>
        <!-- 01 基础信息 -->
        <AiFormSection index="01" title="基础信息" hint="模型编码是客户端与智能体引用的稳定标识；上游模型标识才是真正发给供应商的模型名。">
          <div class="form-grid">
            <el-form-item label="模型名称" prop="modelName">
              <el-input v-model="form.modelName" placeholder="例如：DeepSeek-V3" maxlength="100" clearable />
            </el-form-item>
            <el-form-item label="模型编码" prop="modelCode">
              <el-input v-model="form.modelCode" :disabled="isEdit" placeholder="例如：deepseek-v3" maxlength="64" autocomplete="off" />
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>
                  {{ isEdit ? '模型编码创建后不可修改，用于客户端与 Agent 的稳定引用。' : '小写字母、数字、- 或 _，2~64 位且以字母或数字开头；创建后不可修改，请谨慎填写。' }}
                </span>
              </div>
            </el-form-item>

            <el-form-item label="所属供应商" prop="providerId">
              <el-select
                v-model="form.providerId"
                filterable
                :loading="providersLoading"
                placeholder="请选择所属供应商"
                no-data-text="暂无供应商，请先创建供应商"
                style="width: 100%"
              >
                <el-option v-for="p in providerOptions" :key="p.providerId" :label="p.providerName" :value="p.providerId">
                  <div class="provider-option">
                    <span class="provider-option__name">{{ p.providerName }}</span>
                    <span class="provider-option__state" :class="p.status === '0' ? 'is-on' : 'is-off'">
                      {{ p.status === '0' ? '启用中' : '未启用' }}
                    </span>
                  </div>
                </el-option>
              </el-select>
              <div v-if="providerDisabled" class="provider-warning">
                <el-icon :size="13"><WarningFilled /></el-icon>
                <span>供应商「{{ selectedProvider?.providerName }}」未启用，该模型当前不可用；启用供应商后模型才可被使用。</span>
              </div>
              <div v-else-if="!providersLoading && !providers.length" class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>还没有可选的供应商，请先在「模型供应商」中完成接入与启用。</span>
              </div>
            </el-form-item>

            <el-form-item label="上游模型标识" prop="upstreamModel">
              <el-input v-model="form.upstreamModel" placeholder="例如：deepseek-chat" maxlength="255" clearable />
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>供应商侧实际模型名 / 部署名，可能随供应商升级调整。</span>
              </div>
            </el-form-item>

            <el-form-item label="模型类型" prop="modelType">
              <el-select v-model="form.modelType" placeholder="请选择模型类型" style="width: 100%">
                <el-option v-for="dict in biz_ai_model_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>CHAT 用于客户端对话与智能体；EMBEDDING / RERANK / IMAGE 分别用于向量化、重排序、图像生成场景。</span>
              </div>
            </el-form-item>

            <el-form-item label="显示顺序" prop="sortOrder">
              <el-input-number
                v-model="form.sortOrder"
                :min="0"
                :max="99999"
                :precision="0"
                :step="1"
                controls-position="right"
                style="width: 100%"
              />
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>管理列表与场景可选模型的排序依据，数值越小越靠前。</span>
              </div>
            </el-form-item>

            <el-form-item class="span-2" label="模型说明" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="2"
                maxlength="500"
                show-word-limit
                resize="vertical"
                placeholder="面向使用者的模型说明（客户端选择器可见），例如擅长任务、适用场景等（可选）"
              />
            </el-form-item>
          </div>
        </AiFormSection>

        <!-- 02 模型能力（仅对话模型需要配置；非对话模型不参与对话） -->
        <AiFormSection
          v-if="isChatModel"
          index="02"
          title="模型能力"
          hint="能力只表示模型“支持什么”；本轮是否开启由会话/请求控制，请按上游模型实际能力如实勾选。"
        >
          <div class="cap-grid" role="group" aria-label="模型能力">
            <button
              v-for="cap in MODEL_CAPABILITIES"
              :key="cap.key"
              type="button"
              class="cap-card"
              :class="[`is-${cap.tone}`, { 'is-active': form[cap.key] }]"
              role="checkbox"
              :aria-checked="form[cap.key]"
              :aria-label="`${cap.label}：${cap.description}`"
              @click="toggleCapability(cap.key)"
            >
              <span class="cap-card__icon" aria-hidden="true">
                <el-icon :size="18"><component :is="cap.icon" /></el-icon>
              </span>
              <span class="cap-card__body">
                <span class="cap-card__title">{{ cap.label }}</span>
                <span class="cap-card__desc">{{ cap.description }}</span>
              </span>
              <span class="cap-card__check" aria-hidden="true">
                <el-icon v-if="form[cap.key]" :size="12"><Check /></el-icon>
              </span>
            </button>
          </div>
          <div class="cap-note">
            <el-icon :size="13"><InfoFilled /></el-icon>
            <span>流式输出建议保持开启；工具调用、图片输入、深度思考、联网搜索请确认上游模型确实支持后再开启。</span>
          </div>
        </AiFormSection>

        <!-- 03 边界与默认参数 -->
        <AiFormSection
          :index="isChatModel ? '03' : '02'"
          title="边界与默认参数"
          :hint="isChatModel
            ? '上下文窗口与最大输出为硬边界；默认参数留空表示不下发该参数，使用供应商默认值。'
            : '上下文窗口与最大输出为硬边界；向量化、重排序、图像生成等专有参数待后续接入。'"
        >
          <div class="form-grid">
            <el-form-item label="上下文窗口" prop="contextWindow">
              <div class="unit-field">
                <el-input-number
                  v-model="form.contextWindow"
                  :min="1"
                  :step="1024"
                  :precision="0"
                  controls-position="right"
                  placeholder="例如 128000"
                />
                <span class="unit-tag">tokens</span>
              </div>
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>必填正整数；单次请求输入与输出合计不能超过该值。</span>
              </div>
            </el-form-item>
            <el-form-item label="最大输出 Token" prop="maxOutputTokens">
              <div class="unit-field">
                <el-input-number
                  v-model="form.maxOutputTokens"
                  :min="1"
                  :step="256"
                  :precision="0"
                  controls-position="right"
                  placeholder="例如 4096"
                />
                <span class="unit-tag">tokens</span>
              </div>
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>必填正整数且不能超过上下文窗口；同时作为默认 max_tokens。</span>
              </div>
            </el-form-item>
          </div>

          <div v-if="isChatModel" class="param-divider">
            <span class="param-divider__title">默认调用参数</span>
            <span class="param-divider__note">均可留空，留空 = 使用供应商默认值</span>
          </div>

          <div v-if="isChatModel" class="param-grid">
            <el-form-item prop="defaultTemperature" class="param-item">
              <template #label>
                <span class="param-label">
                  <span class="param-label__main">默认温度 <span class="param-range">0 ~ 2 · 两位小数</span></span>
                  <el-button
                    v-if="hasNumberValue(form.defaultTemperature)"
                    link
                    type="primary"
                    size="small"
                    class="param-clear"
                    @click="setDefaultParam('defaultTemperature')"
                  >
                    使用默认
                  </el-button>
                </span>
              </template>
              <el-input-number
                v-model="form.defaultTemperature"
                :min="0"
                :max="2"
                :step="0.05"
                :precision="2"
                controls-position="right"
                placeholder="供应商默认"
                style="width: 100%"
              />
              <div class="field-tip">
                <span>控制输出随机性，值越高越发散；留空不下发该参数。</span>
              </div>
            </el-form-item>

            <el-form-item prop="defaultTopP" class="param-item">
              <template #label>
                <span class="param-label">
                  <span class="param-label__main">默认 top_p <span class="param-range">0 ~ 1 · 三位小数</span></span>
                  <el-button
                    v-if="hasNumberValue(form.defaultTopP)"
                    link
                    type="primary"
                    size="small"
                    class="param-clear"
                    @click="setDefaultParam('defaultTopP')"
                  >
                    使用默认
                  </el-button>
                </span>
              </template>
              <el-input-number
                v-model="form.defaultTopP"
                :min="0"
                :max="1"
                :step="0.05"
                :precision="3"
                controls-position="right"
                placeholder="供应商默认"
                style="width: 100%"
              />
              <div class="field-tip">
                <span>核采样阈值，常与温度配合使用；留空不下发该参数。</span>
              </div>
            </el-form-item>

            <el-form-item prop="defaultContextRounds" class="param-item">
              <template #label>
                <span class="param-label">
                  <span class="param-label__main">历史轮数 <span class="param-range">正整数</span></span>
                  <el-button
                    v-if="hasNumberValue(form.defaultContextRounds)"
                    link
                    type="primary"
                    size="small"
                    class="param-clear"
                    @click="setDefaultParam('defaultContextRounds')"
                  >
                    使用默认
                  </el-button>
                </span>
              </template>
              <div class="unit-field">
                <el-input-number
                  v-model="form.defaultContextRounds"
                  :min="1"
                  :step="1"
                  :precision="0"
                  controls-position="right"
                  placeholder="供应商默认"
                />
                <span class="unit-tag">轮</span>
              </div>
              <div class="field-tip">
                <span>默认携带的历史对话轮数（一问一答算一轮）；留空仅按上下文窗口控制。</span>
              </div>
            </el-form-item>
          </div>
        </AiFormSection>
      </el-form>
    </div>

    <template #footer>
      <div class="ai-dialog-footer">
        <span class="footer-hint">
          <el-icon :size="13"><InfoFilled /></el-icon>
          {{ submitHint }}
        </span>
        <div class="footer-actions">
          <el-button :disabled="submitting" @click="visible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" :disabled="loadingDetail || submitting" @click="handleSubmit">
            {{ isEdit ? '保存修改' : '创建模型' }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import {
  Check,
  Cpu,
  EditPen,
  InfoFilled,
  WarningFilled
} from '@element-plus/icons-vue';
import { addModel, getModel, updateModel } from '@/api/biz/ai/model';
import type { AiModelForm, AiModelProviderOption } from '@/api/biz/ai/model/types';
import AiDialogHead from '../../components/AiDialogHead.vue';
import AiFormSection from '../../components/AiFormSection.vue';
import { MODEL_CAPABILITIES } from '../../shared/capabilities';
import type { CapabilityKey } from '../../shared/capabilities';
import {
  getDictLabel,
  hasNumberValue,
  isEmptyValue,
  isNonNegativeInteger,
  isPositiveInteger,
  toNumberOrNull,
  trimToEmpty
} from '../../shared/format';

const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean;
  /** 编辑的模型ID；为空表示新增 */
  modelId?: string | null;
  /** 供应商下拉选项（来自模型页统一加载） */
  providers: AiModelProviderOption[];
  /** 供应商下拉是否加载中 */
  providersLoading?: boolean;
}>();

const emit = defineEmits<{
  /** 更新弹窗显隐 */
  (e: 'update:modelValue', value: boolean): void;
  /** 新增/保存成功 */
  (e: 'success'): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_model_type } = toRefs<any>(proxy?.useDict('biz_ai_model_type'));

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const isEdit = computed(() => Boolean(props.modelId));

const formRef = ref<ElFormInstance>();
const loadingDetail = ref(false);
const submitting = ref(false);
/** 打开代次：每次打开/关闭自增；所有 await 之后都要校验代次与编辑对象，旧响应不得回填或误关闭新弹窗 */
let openSeq = 0;
/** 当前弹窗对应的编辑对象ID（null 表示新增）；用于 await 后校验仍是同一编辑对象 */
const activeEditId = ref<string | null>(null);
/** 编辑时由详情兜底出的供应商选项（供应商下拉尚未加载或加载失败时仍能正确回显名称） */
const detailProvider = ref<AiModelProviderOption | null>(null);

/** 表单初始值：新增默认值按契约建议（上下文 128000、输出 4096、流式开启、其余能力关闭、默认参数留空） */
const createEmptyForm = (): AiModelForm => ({
  modelId: undefined,
  modelCode: '',
  modelName: '',
  providerId: '',
  upstreamModel: '',
  modelType: 'CHAT',
  supportsStream: true,
  supportsTool: false,
  supportsVision: false,
  supportsReasoning: false,
  supportsWebSearch: false,
  contextWindow: 128000,
  maxOutputTokens: 4096,
  defaultTemperature: null,
  defaultTopP: null,
  defaultContextRounds: null,
  description: '',
  sortOrder: 0
});

const form = reactive<AiModelForm>(createEmptyForm());

/** 是否为对话模型：只有 CHAT 需要展示对话能力与采样参数，向量/排序/图像模型隐藏无意义字段 */
const isChatModel = computed(() => form.modelType === 'CHAT');
/** 当前模型类型展示名（来自字典，未知值回退为类型编码） */
const currentModelTypeLabel = computed(() => getDictLabel(biz_ai_model_type.value, form.modelType, form.modelType || '非对话模型'));

/** 模型类型默认值：优先取字典中的 CHAT，其次第一个字典项（仅作为新增时的初始选中值，选项仍来自字典） */
const defaultModelType = (): string => {
  const options: DictDataOption[] = biz_ai_model_type.value || [];
  const preferred = options.find((item) => item.value === 'CHAT') || options[0];
  return preferred?.value || 'CHAT';
};

/** 供应商下拉选项：页面统一加载的列表 + 编辑详情兜底项（去重） */
const providerOptions = computed<AiModelProviderOption[]>(() => {
  const list = [...props.providers];
  if (detailProvider.value && !list.some((item) => item.providerId === detailProvider.value?.providerId)) {
    list.unshift(detailProvider.value);
  }
  return list;
});

/** 当前选中的供应商（用于展示供应商启用状态提示） */
const selectedProvider = computed(() => providerOptions.value.find((item) => item.providerId === form.providerId));
const providerDisabled = computed(() => selectedProvider.value?.status === '1');

/** 上下文窗口校验：必填正整数 */
const validateContextWindow = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback(new Error('请输入上下文窗口（正整数）'));
    return;
  }
  if (!isPositiveInteger(value)) {
    callback(new Error('上下文窗口必须为正整数'));
    return;
  }
  callback();
};

/** 最大输出校验：必填正整数，且不超过上下文窗口 */
const validateMaxOutputTokens = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback(new Error('请输入最大输出 Token（正整数）'));
    return;
  }
  if (!isPositiveInteger(value)) {
    callback(new Error('最大输出 Token 必须为正整数'));
    return;
  }
  const contextWindow = toNumberOrNull(form.contextWindow);
  if (contextWindow !== null && Number(value) > contextWindow) {
    callback(new Error(`最大输出 Token 不能超过上下文窗口（${contextWindow.toLocaleString('zh-CN')}）`));
    return;
  }
  callback();
};

/** 默认温度校验：可空；0~2，最多两位小数 */
const validateTemperature = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback();
    return;
  }
  const num = toNumberOrNull(value);
  if (num === null) {
    callback(new Error('默认温度必须为数字'));
    return;
  }
  if (num < 0 || num > 2) {
    callback(new Error('默认温度需在 0 ~ 2 之间'));
    return;
  }
  if (Math.abs(num * 100 - Math.round(num * 100)) > 1e-8) {
    callback(new Error('默认温度最多保留两位小数'));
    return;
  }
  callback();
};

/** 默认 top_p 校验：可空；0~1，最多三位小数 */
const validateTopP = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback();
    return;
  }
  const num = toNumberOrNull(value);
  if (num === null) {
    callback(new Error('默认 top_p 必须为数字'));
    return;
  }
  if (num < 0 || num > 1) {
    callback(new Error('默认 top_p 需在 0 ~ 1 之间'));
    return;
  }
  if (Math.abs(num * 1000 - Math.round(num * 1000)) > 1e-8) {
    callback(new Error('默认 top_p 最多保留三位小数'));
    return;
  }
  callback();
};

/** 历史轮数校验：可空；正整数 */
const validateContextRounds = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback();
    return;
  }
  if (!isPositiveInteger(value)) {
    callback(new Error('历史轮数必须为正整数'));
    return;
  }
  callback();
};

/** 显示顺序校验：非负整数（空按 0 处理） */
const validateSortOrder = (_rule: any, value: unknown, callback: (error?: Error) => void) => {
  if (isEmptyValue(value)) {
    callback();
    return;
  }
  if (!isNonNegativeInteger(value)) {
    callback(new Error('显示顺序需为非负整数'));
    return;
  }
  callback();
};

/** 表单校验规则 */
const rules: ElFormRules = {
  modelName: [
    { required: true, message: '请输入模型名称', trigger: 'blur' },
    { max: 100, message: '模型名称不能超过 100 个字符', trigger: 'blur' }
  ],
  modelCode: [
    { required: true, message: '请输入模型编码', trigger: 'blur' },
    {
      pattern: /^[a-z0-9][a-z0-9_-]{1,63}$/,
      message: '模型编码需为 2~64 位小写字母、数字、- 或 _，且以字母或数字开头',
      trigger: 'blur'
    }
  ],
  providerId: [{ required: true, message: '请选择所属供应商', trigger: 'change' }],
  upstreamModel: [
    { required: true, message: '请输入上游模型标识', trigger: 'blur' },
    { max: 255, message: '上游模型标识不能超过 255 个字符', trigger: 'blur' }
  ],
  modelType: [{ required: true, message: '请选择模型类型', trigger: 'change' }],
  description: [{ max: 500, message: '模型说明不能超过 500 个字符', trigger: 'blur' }],
  contextWindow: [{ validator: validateContextWindow, trigger: ['blur', 'change'] }],
  maxOutputTokens: [{ validator: validateMaxOutputTokens, trigger: ['blur', 'change'] }],
  defaultTemperature: [{ validator: validateTemperature, trigger: ['blur', 'change'] }],
  defaultTopP: [{ validator: validateTopP, trigger: ['blur', 'change'] }],
  defaultContextRounds: [{ validator: validateContextRounds, trigger: ['blur', 'change'] }],
  sortOrder: [{ validator: validateSortOrder, trigger: ['blur', 'change'] }]
};

/** 弹窗标题与副标题 */
const dialogTitle = computed(() => (isEdit.value ? '编辑模型' : '新增模型'));
const dialogSubtitle = computed(() => {
  if (!isChatModel.value) {
    return isEdit.value
      ? `修改${currentModelTypeLabel.value}的边界信息；用于对应能力场景，专有参数待后续接入`
      : `定义一个${currentModelTypeLabel.value}；用于对应的能力场景`;
  }
  return isEdit.value
    ? '修改模型能力、边界与默认调用参数；模型编码创建后不可修改'
    : '定义一个可被对话与智能体选用的模型，配置能力、上下文边界与默认调用参数';
});

/** 底部提交提示 */
const submitHint = computed(() => {
  if (isEdit.value) {
    return !isChatModel.value
      ? '保存不会改变启用状态；可在对应能力场景中配置使用'
      : '保存不会改变模型启用状态；启停由列表开关单独控制';
  }
  if (providerDisabled.value) {
    return '新增模型默认启用；所属供应商未启用，该模型当前不可用';
  }
  return !isChatModel.value
    ? `新增${currentModelTypeLabel.value}默认启用；可在对应能力场景中配置使用`
    : '新增模型默认启用；启停状态由列表开关单独控制';
});

/** 重置表单 */
const resetDialog = () => {
  Object.assign(form, createEmptyForm());
  detailProvider.value = null;
  nextTick(() => formRef.value?.clearValidate());
};

/**
 * 打开弹窗：新增使用初始值；编辑先拉取详情回显（BigDecimal 字符串安全转 number，空保持 null）
 * @param token 本次打开的代次
 * @param editId 本次打开对应的编辑对象ID（null 表示新增）
 */
const initDialog = async (token: number, editId: string | null) => {
  resetDialog();
  if (!editId) {
    form.modelType = defaultModelType();
    return;
  }
  loadingDetail.value = true;
  try {
    const res = await getModel(editId);
    // 详情返回时弹窗可能已关闭/重开或已切换编辑对象：过期响应直接丢弃，不写表单、不关弹窗
    if (token !== openSeq || !visible.value || activeEditId.value !== editId) return;
    const detail = res.data;
    if (!detail) {
      proxy?.$modal.msgError('未查询到模型信息，请刷新列表后重试');
      visible.value = false;
      return;
    }
    Object.assign(form, {
      modelId: detail.modelId === null || detail.modelId === undefined ? editId : String(detail.modelId),
      modelCode: detail.modelCode ?? '',
      modelName: detail.modelName ?? '',
      providerId: detail.providerId === null || detail.providerId === undefined ? '' : String(detail.providerId),
      upstreamModel: detail.upstreamModel ?? '',
      modelType: detail.modelType || defaultModelType(),
      supportsStream: Boolean(detail.supportsStream),
      supportsTool: Boolean(detail.supportsTool),
      supportsVision: Boolean(detail.supportsVision),
      supportsReasoning: Boolean(detail.supportsReasoning),
      supportsWebSearch: Boolean(detail.supportsWebSearch),
      contextWindow: toNumberOrNull(detail.contextWindow),
      maxOutputTokens: toNumberOrNull(detail.maxOutputTokens),
      defaultTemperature: toNumberOrNull(detail.defaultTemperature),
      defaultTopP: toNumberOrNull(detail.defaultTopP),
      defaultContextRounds: toNumberOrNull(detail.defaultContextRounds),
      description: detail.description ?? '',
      sortOrder: toNumberOrNull(detail.sortOrder) ?? 0
    });
    if (form.providerId) {
      detailProvider.value = {
        providerId: form.providerId,
        providerName: detail.providerName || '未知供应商',
        status:
          detail.providerStatus === null || detail.providerStatus === undefined || detail.providerStatus === ''
            ? '1'
            : String(detail.providerStatus)
      };
    }
  } catch {
    // 仅当前会话的详情失败才关闭弹窗；过期响应不得误关闭新弹窗（错误提示由 request 拦截器统一展示）
    if (token !== openSeq || !visible.value || activeEditId.value !== editId) return;
    visible.value = false;
  } finally {
    // 旧会话结束不得重置新会话的加载态
    if (token === openSeq) loadingDetail.value = false;
  }
};

watch(
  () => props.modelValue,
  (open: boolean) => {
    if (open) {
      // 每次打开都是新会话：代次自增、重置提交/加载状态，旧会话的在途响应随即失效
      const token = ++openSeq;
      const editId = props.modelId ? String(props.modelId) : null;
      activeEditId.value = editId;
      submitting.value = false;
      loadingDetail.value = false;
      void initDialog(token, editId);
    } else {
      // 关闭时使所有在途响应失效
      ++openSeq;
      activeEditId.value = null;
      loadingDetail.value = false;
    }
  },
  { immediate: true }
);

// 上下文窗口变化时，联动校验最大输出 Token（若已填写）
watch(
  () => form.contextWindow,
  () => {
    if (!visible.value || loadingDetail.value || !formRef.value) return;
    if (!hasNumberValue(form.maxOutputTokens)) return;
    formRef.value.validateField('maxOutputTokens').catch(() => undefined);
  }
);

/** 切换能力卡片 */
const toggleCapability = (key: CapabilityKey) => {
  form[key] = !form[key];
};

/** 将可选默认参数恢复为“留空”（使用供应商默认） */
const setDefaultParam = (key: 'defaultTemperature' | 'defaultTopP' | 'defaultContextRounds') => {
  form[key] = null;
  nextTick(() => formRef.value?.clearValidate(key));
};

/** 组装提交入参：不含 status；新增强制不传 modelId，编辑带 modelId */
const buildPayload = (): AiModelForm => {
  const sortOrder = toNumberOrNull(form.sortOrder);
  // 非对话模型不参与对话，对话能力与采样参数强制清空，避免保存无意义的配置
  const nonChat = !isChatModel.value;
  return {
    modelCode: trimToEmpty(form.modelCode),
    modelName: trimToEmpty(form.modelName),
    providerId: form.providerId,
    upstreamModel: trimToEmpty(form.upstreamModel),
    modelType: form.modelType,
    supportsStream: nonChat ? false : Boolean(form.supportsStream),
    supportsTool: nonChat ? false : Boolean(form.supportsTool),
    supportsVision: nonChat ? false : Boolean(form.supportsVision),
    supportsReasoning: nonChat ? false : Boolean(form.supportsReasoning),
    supportsWebSearch: nonChat ? false : Boolean(form.supportsWebSearch),
    contextWindow: toNumberOrNull(form.contextWindow),
    maxOutputTokens: toNumberOrNull(form.maxOutputTokens),
    // 可空参数显式传 null，表示“使用供应商默认”并支持编辑时清空
    defaultTemperature: nonChat ? null : toNumberOrNull(form.defaultTemperature),
    defaultTopP: nonChat ? null : toNumberOrNull(form.defaultTopP),
    defaultContextRounds: nonChat ? null : toNumberOrNull(form.defaultContextRounds),
    description: trimToEmpty(form.description),
    sortOrder: sortOrder === null ? 0 : Math.floor(sortOrder)
  };
};

/** 仅当前打开会话仍有效时才关闭弹窗并通知刷新；过期响应不得误关闭新弹窗 */
const finishSuccess = (token: number, editId: string | null) => {
  if (token !== openSeq || !visible.value || activeEditId.value !== editId) return;
  visible.value = false;
  emit('success');
};

/** 弹窗关闭前拦截：提交中禁止关闭（X 已隐藏、ESC 已禁用、遮罩点击已禁用、取消按钮已禁用） */
const handleBeforeClose = (done: () => void) => {
  if (submitting.value) {
    proxy?.$modal.msgWarning('正在保存模型信息，请稍候再关闭');
    return;
  }
  done();
};

/** 提交表单：新增 POST /ai/model，编辑 PUT /ai/model（带 modelId） */
const handleSubmit = () => {
  if (submitting.value || loadingDetail.value || !visible.value) return;
  const formEl = formRef.value;
  if (!formEl) return;
  // 同步上锁：防止校验回调执行前连续点击导致重复提交（重复创建）
  const token = openSeq;
  const editId = activeEditId.value;
  const isStale = () => token !== openSeq || !visible.value || activeEditId.value !== editId;
  submitting.value = true;
  formEl.validate(async (valid: boolean) => {
    if (isStale()) return; // 弹窗已关闭或已切换会话：旧校验回调不得写任何状态
    if (!valid) {
      if (token === openSeq) submitting.value = false;
      proxy?.$modal.msgWarning('请先修正表单中标红的字段');
      return;
    }
    try {
      const payload = buildPayload();
      if (editId) {
        await updateModel({ ...payload, modelId: editId });
        if (isStale()) return;
        proxy?.$modal.msgSuccess('模型已保存');
      } else {
        await addModel(payload);
        if (isStale()) return;
        if (providerDisabled.value) {
          proxy?.$modal.msgSuccess('模型已创建；所属供应商未启用，该模型当前不可用');
        } else {
          proxy?.$modal.msgSuccess('模型已创建');
        }
      }
      finishSuccess(token, editId);
    } catch {
      // 失败提示由 request 拦截器统一展示（如模型编码重复、数值越界）；仅当前会话保留弹窗便于修正后重试
    } finally {
      // 仅当前会话才释放提交锁；旧会话结束不得重置新弹窗的状态
      if (token === openSeq && activeEditId.value === editId) submitting.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.dialog-body {
  max-height: calc(100vh - 198px);
  overflow-y: auto;
  padding: 2px 4px 2px 0;
}

.ai-form :deep(.el-form-item) {
  margin-bottom: 16px;
}

.ai-form :deep(.el-form-item__label) {
  padding-bottom: 5px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.span-2 {
  grid-column: 1 / -1;
}

.field-tip {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  width: 100%;
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.field-tip .el-icon {
  flex: none;
  margin-top: 2px;
}

.unit-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.unit-field :deep(.el-input-number) {
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
}

.unit-tag {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  min-width: 44px;
  padding: 0 9px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-light);
}

.provider-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.provider-option__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.provider-option__state {
  flex: none;
  padding: 1px 7px;
  font-size: 11px;
  line-height: 1.6;
  border-radius: 999px;
}

.provider-option__state.is-on {
  color: #15803d;
  background: #ecfdf3;
}

.provider-option__state.is-off {
  color: #b45309;
  background: #fffbeb;
}

.provider-warning {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  width: 100%;
  padding: 7px 10px;
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: #92400e;
  border: 1px solid #fde9bd;
  border-radius: 9px;
  background: #fffbeb;
}

.provider-warning .el-icon {
  flex: none;
  margin-top: 2px;
  color: #d97706;
}

/* 能力卡片 */
.cap-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.cap-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 11px 10px;
  font-family: inherit;
  text-align: left;
  color: var(--el-text-color-regular);
  cursor: pointer;
  border: 1px solid var(--el-border-color);
  border-radius: 12px;
  background: var(--el-bg-color);
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.cap-card:hover {
  border-color: var(--cap-accent, var(--el-color-primary-light-5));
  transform: translateY(-1px);
}

.cap-card:focus-visible {
  outline: 2px solid var(--cap-accent, var(--el-color-primary));
  outline-offset: 1px;
}

.cap-card.is-sky {
  --cap-accent: #2f86ff;
  --cap-soft: #eaf4ff;
}

.cap-card.is-violet {
  --cap-accent: #7c5cff;
  --cap-soft: #f2efff;
}

.cap-card.is-teal {
  --cap-accent: #0ea5a5;
  --cap-soft: #e6faf7;
}

.cap-card.is-amber {
  --cap-accent: #d99a1f;
  --cap-soft: #fff7e6;
}

.cap-card.is-emerald {
  --cap-accent: #16a34a;
  --cap-soft: #ecfdf3;
}

.cap-card.is-active {
  border-color: var(--cap-accent);
  background: linear-gradient(150deg, var(--cap-soft) 0%, var(--el-bg-color) 85%);
  box-shadow: 0 10px 22px -18px var(--cap-accent);
}

.cap-card__icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--el-text-color-secondary);
  border-radius: 10px;
  background: var(--el-fill-color-light);
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.cap-card.is-active .cap-card__icon {
  color: #fff;
  background: var(--cap-accent);
}

.cap-card__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-right: 14px;
}

.cap-card__title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.cap-card__desc {
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
}

.cap-card__check {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 17px;
  height: 17px;
  color: transparent;
  border: 1px solid var(--el-border-color);
  border-radius: 50%;
  background: var(--el-bg-color);
  transition:
    color 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.cap-card.is-active .cap-card__check {
  color: #fff;
  border-color: var(--cap-accent);
  background: var(--cap-accent);
}

.cap-note {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 11px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.cap-note .el-icon {
  flex: none;
  margin-top: 2px;
}

/* 默认参数 */
.param-divider {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 2px 0 12px;
  padding-top: 4px;
}

.param-divider__title {
  position: relative;
  padding-left: 9px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.param-divider__title::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 11px;
  border-radius: 2px;
  background: linear-gradient(180deg, #2f86ff 0%, #22c7a9 100%);
  transform: translateY(-50%);
}

.param-divider__note {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}

.param-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 14px;
}

.param-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

.param-label__main {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
}

.param-range {
  font-size: 11px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

.param-item :deep(.el-form-item__label) {
  display: flex;
  align-items: center;
  width: 100%;
}

.param-clear {
  flex: none;
  padding: 0 !important;
  height: auto !important;
  font-size: 11.5px !important;
  font-weight: 500 !important;
  line-height: 1.5;
}

.param-clear :deep(span) {
  margin-left: 0;
}

.ai-dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
}

.footer-hint {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

html.dark .cap-card.is-active {
  background: linear-gradient(150deg, rgba(30, 58, 94, 0.5) 0%, var(--el-bg-color) 90%);
}

html.dark .provider-warning {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.14);
}

html.dark .provider-option__state.is-on {
  color: #86efac;
  background: rgba(22, 163, 74, 0.16);
}

html.dark .provider-option__state.is-off {
  color: #fcd34d;
  background: rgba(180, 83, 9, 0.16);
}

@media (max-width: 760px) {
  .cap-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .param-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .dialog-body {
    max-height: calc(100vh - 230px);
  }

  .cap-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .footer-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
