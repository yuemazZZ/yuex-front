<template>
  <el-dialog
    v-model="visible"
    width="min(700px, 95vw)"
    top="6vh"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!submitting"
    :show-close="!submitting"
    :before-close="handleBeforeClose"
    class="ai-form-dialog"
  >
    <template #header>
      <AiDialogHead :icon="isEdit ? EditPen : Plus" :title="dialogTitle" :subtitle="dialogSubtitle" />
    </template>

    <div v-loading="loadingDetail" class="dialog-body">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="ai-form" @submit.prevent>
        <!-- 基础信息 -->
        <AiFormSection index="01" title="基础信息" hint="用于管理端识别供应商与定位上游服务，协议决定请求适配方式。">
          <div class="form-grid">
            <el-form-item label="供应商名称" prop="providerName">
              <el-input v-model="form.providerName" placeholder="例如：DeepSeek 官方" maxlength="100" clearable />
            </el-form-item>
            <el-form-item label="协议类型" prop="protocol">
              <el-select v-model="form.protocol" placeholder="请选择协议类型" style="width: 100%">
                <el-option v-for="dict in biz_ai_provider_protocol" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item class="span-2" label="接口地址" prop="baseUrl">
              <el-input
                v-model="form.baseUrl"
                placeholder="例如：https://api.deepseek.com/v1（不含具体接口路径）"
                maxlength="500"
                clearable
              />
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>填写接口根地址，不要包含 /chat/completions 等具体接口路径；仅支持 http(s) 协议。</span>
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
                <span>数值越小越靠前，默认 0。</span>
              </div>
            </el-form-item>
            <div class="inline-note">
              <span class="inline-note__icon"><el-icon :size="15"><InfoFilled /></el-icon></span>
              <div>
                <div class="inline-note__title">状态由列表开关单独控制</div>
                <div class="inline-note__desc">
                  {{ isEdit ? '保存基础信息不会改变当前启用状态；新建供应商默认停用。' : '新建供应商默认停用；填写 API Key 并创建成功后会自动启用。' }}
                </div>
              </div>
            </div>
          </div>
        </AiFormSection>

        <!-- 访问凭据 -->
        <AiFormSection index="02" title="访问凭据" hint="API Key 只写不读：仅写入服务端加密存储，页面不会回显明文，也不会写入本地存储或日志。">
          <div v-if="isEdit" class="credential-state" :class="hasCredential ? 'is-ok' : 'is-empty'">
            <span class="credential-state__icon">
              <el-icon :size="16">
                <component :is="hasCredential ? CircleCheck : WarningFilled" />
              </el-icon>
            </span>
            <div class="credential-state__text">
              <div class="credential-state__title">{{ hasCredential ? '已配置凭据' : '尚未配置凭据' }}</div>
              <div class="credential-state__desc">
                <template v-if="hasCredential">
                  当前掩码：<span class="mono">{{ credentialHint || '已加密保存' }}</span>，留空下方输入框表示不修改。
                </template>
                <template v-else>在下方填写 API Key，保存基础信息后会一并写入凭据。</template>
              </div>
            </div>
          </div>

          <el-form-item label="API Key（仅写入）">
            <el-input
              v-model="apiKey"
              type="password"
              show-password
              autocomplete="new-password"
              name="ai-provider-api-key"
              maxlength="4096"
              :placeholder="apiKeyPlaceholder"
              clearable
              @keyup.enter="handleSubmit"
            >
              <template #prefix>
                <el-icon><Key /></el-icon>
              </template>
            </el-input>
            <div class="field-tip">
              <el-icon :size="12"><Lock /></el-icon>
              <span>{{ apiKeyTip }}</span>
            </div>
          </el-form-item>
        </AiFormSection>

        <!-- 高级配置（可折叠） -->
        <div class="advanced">
          <button type="button" class="advanced__toggle" :aria-expanded="advancedOpen" @click="advancedOpen = !advancedOpen">
            <span class="advanced__toggle-main">
              <span class="advanced__toggle-icon"><el-icon :size="15"><Setting /></el-icon></span>
              <span class="advanced__toggle-text">
                <span class="advanced__toggle-title">高级配置</span>
                <span class="advanced__toggle-sub">协议扩展参数（configJson）与备注，均为可选项</span>
              </span>
            </span>
            <el-icon class="advanced__arrow" :class="{ 'is-open': advancedOpen }"><ArrowDown /></el-icon>
          </button>
          <div v-show="advancedOpen" class="advanced__body">
            <el-form-item label="扩展配置（configJson）" prop="configJson">
              <el-input
                v-model="form.configJson"
                type="textarea"
                :rows="4"
                resize="vertical"
                class="mono-input"
                placeholder='可选，JSON 对象，例如：{"apiVersion": "2024-06-01", "organization": "org-xxx"}'
              />
              <div class="field-tip">
                <el-icon :size="12"><InfoFilled /></el-icon>
                <span>仅用于非敏感协议扩展参数；禁止填写 API Key、Token 等密钥信息。</span>
              </div>
            </el-form-item>
            <el-form-item label="备注" prop="remark">
              <el-input
                v-model="form.remark"
                type="textarea"
                :rows="2"
                maxlength="500"
                show-word-limit
                resize="vertical"
                placeholder="记录供应商用途、额度或联系人等说明（可选）"
              />
            </el-form-item>
          </div>
        </div>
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
            {{ isEdit ? '保存修改' : '创建供应商' }}
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ArrowDown, CircleCheck, EditPen, InfoFilled, Key, Lock, Plus, Setting, WarningFilled } from '@element-plus/icons-vue';
import {
  addProvider,
  changeProviderStatus,
  getProvider,
  setProviderCredential,
  updateProvider
} from '@/api/biz/ai/provider';
import type { AiProviderForm } from '@/api/biz/ai/provider/types';
import AiDialogHead from '../../components/AiDialogHead.vue';
import AiFormSection from '../../components/AiFormSection.vue';
import { isNonNegativeInteger, toNumberOrNull, trimToEmpty } from '../../shared/format';

const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean;
  /** 编辑的供应商ID；为空表示新增 */
  providerId?: string | null;
}>();

const emit = defineEmits<{
  /** 更新弹窗显隐 */
  (e: 'update:modelValue', value: boolean): void;
  /** 创建/保存成功（或已部分成功需刷新列表） */
  (e: 'success'): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_provider_protocol } = toRefs<any>(proxy?.useDict('biz_ai_provider_protocol'));

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

/** 是否编辑模式 */
const isEdit = computed(() => Boolean(props.providerId));

const formRef = ref<ElFormInstance>();
const loadingDetail = ref(false);
const submitting = ref(false);
/** 打开代次：每次打开/关闭自增；所有 await 之后都要校验代次与编辑对象，旧响应不得回填或误关闭新弹窗 */
let openSeq = 0;
/** 当前弹窗对应的编辑对象ID（null 表示新增）；用于 await 后校验仍是同一编辑对象 */
const activeEditId = ref<string | null>(null);
const advancedOpen = ref(false);
/** 只写不读的 API Key：仅保存在组件内存，关闭弹窗即清空，不落本地、不写日志 */
const apiKey = ref('');
/** 编辑时回显的凭据状态（仅掩码，不含明文） */
const hasCredential = ref(false);
const credentialHint = ref('');

/** 表单初始值（不包含 status 与 API Key） */
const createEmptyForm = (): AiProviderForm => ({
  providerId: undefined,
  providerName: '',
  protocol: '',
  baseUrl: '',
  configJson: '',
  sortOrder: 0,
  remark: ''
});

const form = reactive<AiProviderForm>(createEmptyForm());

/** 表单校验规则 */
const rules: ElFormRules = {
  providerName: [
    { required: true, message: '请输入供应商名称', trigger: 'blur' },
    { max: 100, message: '供应商名称不能超过 100 个字符', trigger: 'blur' }
  ],
  protocol: [{ required: true, message: '请选择协议类型', trigger: 'change' }],
  baseUrl: [
    { required: true, message: '请输入接口地址', trigger: 'blur' },
    { validator: validateBaseUrl, trigger: 'blur' }
  ],
  configJson: [{ validator: validateConfigJson, trigger: 'blur' }],
  remark: [{ max: 500, message: '备注不能超过 500 个字符', trigger: 'blur' }]
};

/** 校验接口地址：必须是合法的 http(s) URL */
function validateBaseUrl(_rule: any, value: string, callback: (error?: Error) => void) {
  const url = (value || '').trim();
  if (!url) {
    callback(new Error('请输入接口地址'));
    return;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      callback(new Error('接口地址仅支持 http:// 或 https:// 协议'));
      return;
    }
    if (!parsed.hostname) {
      callback(new Error('接口地址缺少主机名，请填写完整的 http(s) 地址'));
      return;
    }
    if (parsed.username || parsed.password) {
      callback(new Error('接口地址不能包含用户名或密码等认证信息，请改用下方凭据保存 API Key'));
      return;
    }
    callback();
  } catch {
    callback(new Error('请输入合法的接口地址，例如 https://api.deepseek.com/v1'));
  }
}

/** 校验扩展配置：留空通过；有值时必须为 JSON 对象（禁止数组/基础类型） */
function validateConfigJson(_rule: any, value: string, callback: (error?: Error) => void) {
  const text = (value || '').trim();
  if (!text) {
    callback();
    return;
  }
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      callback(new Error('扩展配置需为 JSON 对象，例如 {"apiVersion": "2024-06-01"}'));
      return;
    }
    callback();
  } catch {
    callback(new Error('扩展配置不是合法的 JSON，请检查格式'));
  }
}

/** 弹窗标题 */
const dialogTitle = computed(() => (isEdit.value ? '编辑供应商' : '新增供应商'));

/** 弹窗副标题 */
const dialogSubtitle = computed(() =>
  isEdit.value ? '修改供应商基础信息；API Key 留空表示保持现有凭据不变' : '接入一个 OpenAI 兼容协议的上游服务，凭据只写不读'
);

/** API Key 输入框占位提示 */
const apiKeyPlaceholder = computed(() => {
  if (!isEdit.value) {
    return '可选：填写后保存将自动启用；留空则创建为停用';
  }
  return hasCredential.value ? '留空表示不修改已有凭据；填写则轮换为新 Key' : '尚未配置凭据，可在此填写';
});

/** API Key 输入框下方说明 */
const apiKeyTip = computed(() => {
  if (isEdit.value) {
    return hasCredential.value
      ? '填写新 Key 并保存将覆盖现有凭据；不会改变供应商启用状态。'
      : '保存基础信息后会一并写入凭据；不会改变供应商启用状态。';
  }
  return '填写后将在创建成功后自动写入凭据并启用供应商；未填写时供应商保持停用，请稍后在列表中配置凭据。';
});

/** 底部提交提示 */
const submitHint = computed(() => {
  const hasNewKey = Boolean(apiKey.value.trim());
  if (isEdit.value) {
    return hasNewKey ? '保存基础信息并覆盖凭据，不改变启用状态' : '仅保存基础信息，不改变启用状态与已有凭据';
  }
  return hasNewKey ? '将创建供应商、写入凭据并自动启用' : '创建后默认停用，需配置凭据后再启用';
});

/** 重置表单与密钥输入（关闭弹窗后不留存任何密钥） */
const resetDialog = () => {
  Object.assign(form, createEmptyForm());
  apiKey.value = '';
  hasCredential.value = false;
  credentialHint.value = '';
  advancedOpen.value = false;
  nextTick(() => formRef.value?.clearValidate());
};

/**
 * 打开弹窗：新增直接展示空表单；编辑先拉取详情回显（不含明文密钥）
 * @param token 本次打开的代次
 * @param editId 本次打开对应的编辑对象ID（null 表示新增）
 */
const initDialog = async (token: number, editId: string | null) => {
  resetDialog();
  if (!editId) return;
  loadingDetail.value = true;
  try {
    const res = await getProvider(editId);
    // 详情返回时弹窗可能已关闭/重开或已切换编辑对象：过期响应直接丢弃，不写表单、不关弹窗
    if (token !== openSeq || !visible.value || activeEditId.value !== editId) return;
    const detail = res.data;
    if (!detail) {
      proxy?.$modal.msgError('未查询到供应商信息，请刷新列表后重试');
      visible.value = false;
      return;
    }
    Object.assign(form, {
      providerId: detail.providerId === null || detail.providerId === undefined ? editId : String(detail.providerId),
      providerName: detail.providerName ?? '',
      protocol: detail.protocol ?? '',
      baseUrl: detail.baseUrl ?? '',
      configJson: detail.configJson ?? '',
      sortOrder: toNumberOrNull(detail.sortOrder) ?? 0,
      remark: detail.remark ?? ''
    });
    hasCredential.value = Boolean(detail.hasCredential);
    credentialHint.value = detail.credentialHint ?? '';
    // 已有扩展配置或备注时自动展开高级配置，方便编辑
    advancedOpen.value = Boolean((detail.configJson ?? '').trim() || (detail.remark ?? '').trim());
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
      const editId = props.providerId ? String(props.providerId) : null;
      activeEditId.value = editId;
      submitting.value = false;
      loadingDetail.value = false;
      void initDialog(token, editId);
    } else {
      // 关闭时使所有在途响应失效，并立即丢弃内存中的明文密钥
      ++openSeq;
      activeEditId.value = null;
      loadingDetail.value = false;
      apiKey.value = '';
    }
  },
  { immediate: true }
);

/** 组装基础信息入参（有意不包含 status 与 API Key） */
const buildBasePayload = (): AiProviderForm => ({
  providerName: trimToEmpty(form.providerName),
  protocol: trimToEmpty(form.protocol),
  baseUrl: trimToEmpty(form.baseUrl),
  configJson: trimToEmpty(form.configJson),
  remark: trimToEmpty(form.remark),
  sortOrder: isNonNegativeInteger(form.sortOrder) ? Math.floor(Number(form.sortOrder)) : 0
});

/** 仅当前打开会话仍有效时才关闭弹窗并通知刷新；过期响应不得误关闭新弹窗 */
const finishSuccess = (token: number, editId: string | null) => {
  if (token !== openSeq || !visible.value || activeEditId.value !== editId) return;
  apiKey.value = '';
  visible.value = false;
  emit('success');
};

/** 弹窗关闭前拦截：提交中禁止关闭（X 已隐藏、ESC 已禁用、遮罩点击已禁用、取消按钮已禁用） */
const handleBeforeClose = (done: () => void) => {
  if (submitting.value) {
    proxy?.$modal.msgWarning('正在保存供应商信息，请稍候再关闭');
    return;
  }
  done();
};

/** 提交表单：新增走「创建 → 写凭据 → 自动启用」，编辑走「保存基础信息 → 需要时写凭据」 */
const handleSubmit = () => {
  if (submitting.value || loadingDetail.value || !visible.value) return;
  const formEl = formRef.value;
  if (!formEl) return;
  // 同步上锁：防止校验回调执行前连续点击/回车导致重复提交（重复创建）
  const token = openSeq;
  const editId = activeEditId.value;
  const isStale = () => token !== openSeq || !visible.value || activeEditId.value !== editId;
  submitting.value = true;
  formEl.validate(async (valid: boolean) => {
    if (isStale()) return; // 弹窗已关闭或已切换会话：旧校验回调不得写任何状态
    if (!valid) {
      if (token === openSeq) submitting.value = false;
      return;
    }
    const rawKey = apiKey.value;
    const key = rawKey.trim();
    if (rawKey && !key) {
      proxy?.$modal.msgWarning('API Key 不能只包含空白字符');
      if (token === openSeq) submitting.value = false;
      return;
    }
    try {
      const base = buildBasePayload();

      if (!editId) {
        // 1) 创建基础信息：不携带密钥与状态，新建后后端强制停用
        let newId = '';
        try {
          const created = await addProvider(base);
          const rawId: unknown = created?.data;
          newId = rawId === null || rawId === undefined ? '' : String(rawId);
        } catch {
          // 创建失败：错误提示由 request 拦截器统一展示，保留弹窗便于修正后重试
          return;
        }
        // 创建返回时若弹窗已关闭/已切换：不再继续写凭据、不改状态、不触碰新弹窗
        if (isStale()) return;
        if (!newId) {
          proxy?.$modal.msgWarning('供应商已创建，但未返回供应商标识，请刷新列表后通过「凭据」完成配置');
          finishSuccess(token, editId);
          return;
        }
        if (!key) {
          // 未填写密钥：保持停用，提示用户后续配置
          proxy?.$modal.msgSuccess('已创建，请配置密钥后启用');
          finishSuccess(token, editId);
          return;
        }
        // 2) 单独写入凭据（只写不读）
        try {
          await setProviderCredential(newId, { apiKey: key });
        } catch {
          if (isStale()) return;
          proxy?.$modal.msgWarning('供应商已创建，但凭据写入失败，请在列表中通过「凭据」重新配置');
          finishSuccess(token, editId);
          return;
        }
        if (isStale()) return;
        // 3) 凭据就绪后自动启用
        try {
          await changeProviderStatus({ providerId: newId, status: '0' });
          if (isStale()) return;
          proxy?.$modal.msgSuccess('供应商已创建并启用');
        } catch {
          if (isStale()) return;
          proxy?.$modal.msgWarning('供应商已创建并写入凭据，但自动启用失败，请在列表中手动启用');
        }
        finishSuccess(token, editId);
        return;
      }

      // 编辑：先保存基础信息（不传密钥，不改变启用状态）
      try {
        await updateProvider({ ...base, providerId: editId });
      } catch {
        // 保存失败：拦截器已提示，保留弹窗便于修正
        return;
      }
      if (isStale()) return;
      if (key) {
        try {
          await setProviderCredential(editId, { apiKey: key });
        } catch {
          if (isStale()) return;
          proxy?.$modal.msgWarning('基础信息已保存，但凭据更新失败，请在列表中通过「凭据」重试');
          finishSuccess(token, editId);
          return;
        }
        if (isStale()) return;
        proxy?.$modal.msgSuccess('基础信息与凭据已保存');
      } else {
        proxy?.$modal.msgSuccess('保存成功');
      }
      finishSuccess(token, editId);
    } finally {
      // 仅当前会话才释放提交锁；旧会话结束不得重置新弹窗的状态
      if (token === openSeq && activeEditId.value === editId) submitting.value = false;
    }
  });
};
</script>

<style lang="scss" scoped>
.dialog-body {
  max-height: calc(100vh - 200px);
  overflow-y: auto;
  padding: 2px 4px 2px 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.span-2 {
  grid-column: 1 / -1;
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

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  letter-spacing: 0.02em;
}

.mono-input :deep(.el-textarea__inner) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 12.5px;
  line-height: 1.7;
}

.inline-note {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  align-self: start;
  padding: 11px 13px;
  margin-bottom: 16px;
  border: 1px dashed rgba(147, 197, 253, 0.65);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(239, 246, 255, 0.9) 0%, rgba(236, 254, 255, 0.7) 100%);
}

.inline-note__icon {
  flex: none;
  display: inline-flex;
  margin-top: 1px;
  color: #2f86ff;
}

.inline-note__title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  color: #1f4f8f;
}

.inline-note__desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.65;
  color: #557191;
}

.credential-state {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 13px;
  margin-bottom: 16px;
  border: 1px solid #c8f4d8;
  border-radius: 12px;
  background: linear-gradient(135deg, #f0fdf6 0%, #ecfdf5 100%);
}

.credential-state.is-empty {
  border-color: #fde9bd;
  background: linear-gradient(135deg, #fffbf0 0%, #fff7e6 100%);
}

.credential-state__icon {
  flex: none;
  display: inline-flex;
  margin-top: 1px;
  color: #16a34a;
}

.credential-state.is-empty .credential-state__icon {
  color: #d97706;
}

.credential-state__title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  color: #166534;
}

.credential-state.is-empty .credential-state__title {
  color: #92400e;
}

.credential-state__desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.65;
  color: #557191;
  word-break: break-word;
}

html.dark .credential-state {
  border-color: rgba(34, 197, 94, 0.25);
  background: rgba(22, 163, 74, 0.1);
}

html.dark .credential-state__title {
  color: #86efac;
}

html.dark .credential-state__desc {
  color: #9fb6ce;
}

html.dark .credential-state.is-empty {
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.12);
}

html.dark .credential-state.is-empty .credential-state__title {
  color: #fcd34d;
}

html.dark .inline-note {
  border-color: rgba(56, 132, 255, 0.3);
  background: rgba(37, 99, 235, 0.1);
}

html.dark .inline-note__title {
  color: #9cc9ff;
}

html.dark .inline-note__desc {
  color: #94aecb;
}

.advanced {
  margin-top: 4px;
}

.advanced__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  font-family: inherit;
  text-align: left;
  color: var(--el-text-color-primary);
  cursor: pointer;
  border: 1px dashed var(--el-border-color);
  border-radius: 13px;
  background: var(--el-fill-color-lighter);
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.advanced__toggle:hover {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}

.advanced__toggle-main {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.advanced__toggle-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: #2f86ff;
  border-radius: 9px;
  background: rgba(47, 134, 255, 0.12);
}

.advanced__toggle-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.advanced__toggle-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}

.advanced__toggle-sub {
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.advanced__arrow {
  flex: none;
  color: var(--el-text-color-secondary);
  transition: transform 0.2s ease;
}

.advanced__arrow.is-open {
  transform: rotate(180deg);
}

.advanced__body {
  padding: 16px 2px 0;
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

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .dialog-body {
    max-height: calc(100vh - 230px);
  }

  .footer-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
