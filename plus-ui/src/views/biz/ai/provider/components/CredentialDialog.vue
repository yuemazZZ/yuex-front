<template>
  <el-dialog
    v-model="visible"
    width="min(580px, 95vw)"
    top="10vh"
    append-to-body
    :close-on-click-modal="false"
    :close-on-press-escape="!(submitting || clearing)"
    :show-close="!(submitting || clearing)"
    :before-close="handleBeforeClose"
    class="ai-credential-dialog"
  >
    <template #header>
      <AiDialogHead
        :icon="Key"
        :title="hasCredential ? '轮换访问凭据' : '配置访问凭据'"
        :subtitle="provider ? provider.providerName : '供应商凭据'"
        tone="amber"
      />
    </template>

    <div class="credential-body">
      <div v-if="provider" class="provider-brief">
        <span class="provider-brief__avatar" aria-hidden="true">
          <el-icon :size="18"><Connection /></el-icon>
        </span>
        <div class="provider-brief__text">
          <div class="provider-brief__name">{{ provider.providerName }}</div>
          <div class="provider-brief__meta">
            <span class="status-pill" :class="isEnabled ? 'is-on' : 'is-off'">
              <span class="status-pill__dot"></span>
              {{ statusLabel }}
            </span>
            <span class="meta-sep"></span>
            <span class="credential-hint">
              <template v-if="hasCredential">
                当前凭据 <span class="mono">{{ provider.credentialHint || '已加密保存' }}</span>
              </template>
              <template v-else>尚未配置凭据</template>
            </span>
          </div>
        </div>
      </div>

      <div v-if="isEnabled" class="notice notice--blue">
        <el-icon :size="15"><InfoFilled /></el-icon>
        <span>该供应商当前处于启用状态，保存后新凭据立即生效。请确认 API Key 可用后再保存。</span>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="credential-form" @submit.prevent>
        <el-form-item label="API Key" prop="apiKey">
          <el-input
            v-model="form.apiKey"
            type="password"
            show-password
            autocomplete="new-password"
            name="ai-provider-credential-key"
            maxlength="4096"
            :placeholder="hasCredential ? '请输入新的 API Key（将覆盖现有凭据）' : '请输入 API Key'"
            clearable
            @keyup.enter="handleSubmit"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
          <div class="field-tip">
            <el-icon :size="12"><Lock /></el-icon>
            <span>API Key 仅写入服务端加密存储，保存后不会回显明文，也不写入本地存储或日志。</span>
          </div>
        </el-form-item>
      </el-form>

      <div v-if="canClear" class="clear-zone">
        <div class="clear-zone__text">
          <div class="clear-zone__title">清除已有凭据</div>
          <div class="clear-zone__desc">清除后该供应商将无法启用，直到重新配置 API Key。</div>
        </div>
        <el-button type="danger" plain :icon="Delete" :loading="clearing" :disabled="submitting" @click="handleClear">清除凭据</el-button>
      </div>
      <div v-else-if="hasCredential && isEnabled" class="clear-disabled-tip">
        <el-icon :size="13"><InfoFilled /></el-icon>
        <span>清除凭据仅在供应商停用状态可用；如需清除，请先在列表中停用该供应商。</span>
      </div>
    </div>

    <template #footer>
      <div class="ai-dialog-footer">
        <el-button :disabled="submitting || clearing" @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" :disabled="clearing" @click="handleSubmit">
          {{ hasCredential ? '保存并轮换凭据' : '保存凭据' }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, toRefs, watch } from 'vue';
import { Connection, Delete, InfoFilled, Key, Lock } from '@element-plus/icons-vue';
import { clearProviderCredential, setProviderCredential } from '@/api/biz/ai/provider';
import type { AiProviderVO } from '@/api/biz/ai/provider/types';
import AiDialogHead from '../../components/AiDialogHead.vue';
import { getDictLabel } from '../../shared/format';

const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean;
  /** 当前操作的供应商行（含 hasCredential / credentialHint，不含明文密钥） */
  provider: AiProviderVO | null;
}>();

const emit = defineEmits<{
  /** 更新弹窗显隐 */
  (e: 'update:modelValue', value: boolean): void;
  /** 凭据设置/轮换/清除成功 */
  (e: 'success'): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_status } = toRefs<any>(proxy?.useDict('biz_ai_status'));

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

const hasCredential = computed(() => Boolean(props.provider?.hasCredential));
const isEnabled = computed(() => props.provider?.status === '0');
/** 仅停用且已有凭据时允许清除 */
const canClear = computed(() => hasCredential.value && props.provider?.status === '1');
const statusLabel = computed(() => getDictLabel(biz_ai_status.value, props.provider?.status, isEnabled.value ? '启用' : '停用'));

const formRef = ref<ElFormInstance>();
const submitting = ref(false);
const clearing = ref(false);
/** 打开代次：每次打开/关闭自增；请求完成后必须仍属于当前代次且仍是同一 provider，才允许清空/关闭/通知刷新 */
let openSeq = 0;

/** 当前弹窗对应的供应商ID（用于校验请求完成后仍是同一 provider） */
const currentProviderId = (): string | null => (props.provider ? String(props.provider.providerId) : null);

const form = reactive({
  /** 新输入的 API Key（只存在于组件内存，保存/关闭后清空） */
  apiKey: ''
});

/** 校验 API Key：必填且不能只有空白字符 */
const validateApiKey = (_rule: any, value: string, callback: (error?: Error) => void) => {
  if (!value || !value.trim()) {
    callback(new Error('请输入 API Key'));
    return;
  }
  callback();
};

const rules: ElFormRules = {
  apiKey: [{ required: true, validator: validateApiKey, trigger: 'blur' }]
};

/** 重置输入（任何关闭/成功场景都立即丢弃明文） */
const resetKey = () => {
  form.apiKey = '';
  nextTick(() => formRef.value?.clearValidate());
};

watch(
  () => props.modelValue,
  (open: boolean) => {
    if (open) {
      // 新会话：代次自增并重置请求状态，旧会话的在途响应随即失效
      ++openSeq;
      submitting.value = false;
      clearing.value = false;
      resetKey();
    } else {
      // 关闭即失效：旧响应回来后不得再清空/关闭/emit，也不得影响新打开的供应商
      ++openSeq;
      form.apiKey = '';
    }
  },
  { immediate: true }
);

/** 设置/轮换凭据：PUT /ai/provider/{providerId}/credential */
const handleSubmit = () => {
  if (submitting.value || clearing.value || !props.provider || !visible.value) return;
  const formEl = formRef.value;
  if (!formEl) return;
  // 捕获本次请求的 providerId 与打开代次；同步上锁防止校验回调执行前重复提交
  const providerId = String(props.provider.providerId);
  const token = openSeq;
  const hadCredential = hasCredential.value;
  const isStale = () => token !== openSeq || !visible.value || currentProviderId() !== providerId;
  submitting.value = true;
  formEl.validate(async (valid: boolean) => {
    if (isStale()) return; // 弹窗已关闭/切换供应商：旧校验回调不得写任何状态
    if (!valid) {
      if (token === openSeq) submitting.value = false;
      return;
    }
    const key = form.apiKey.trim();
    if (!key) {
      proxy?.$modal.msgWarning('API Key 不能只包含空白字符');
      if (token === openSeq) submitting.value = false;
      return;
    }
    try {
      await setProviderCredential(providerId, { apiKey: key });
      // 完成后仅当仍是同一 provider、同一打开会话且仍打开时，才清空/关闭/通知刷新
      if (isStale()) return;
      proxy?.$modal.msgSuccess(hadCredential ? '凭据已轮换' : '凭据已配置');
      form.apiKey = '';
      visible.value = false;
      emit('success');
    } catch {
      // 失败提示由 request 拦截器统一展示，保留弹窗便于重试
    } finally {
      // 旧会话结束不得重置新弹窗的状态
      if (token === openSeq) submitting.value = false;
    }
  });
};

/** 清除凭据：DELETE /ai/provider/{providerId}/credential（仅停用状态可清除） */
const handleClear = async () => {
  if (!props.provider || clearing.value || submitting.value || !visible.value) return;
  if (!canClear.value) {
    proxy?.$modal.msgWarning('仅停用状态且已配置凭据的供应商可清除凭据');
    return;
  }
  // 捕获本次请求的 providerId 与打开代次；确认期间同样锁定关闭入口
  const providerId = String(props.provider.providerId);
  const providerName = props.provider.providerName;
  const token = openSeq;
  const isStale = () => token !== openSeq || !visible.value || currentProviderId() !== providerId;
  clearing.value = true;
  try {
    try {
      await proxy?.$modal.confirm(
        `确认清除供应商「${providerName}」的 API Key 凭据吗？清除后该供应商将无法启用，直到重新配置凭据。`
      );
    } catch {
      return; // 取消
    }
    if (isStale()) return;
    await clearProviderCredential(providerId);
    // 完成后仅当仍是同一 provider、同一打开会话且仍打开时，才清空/关闭/通知刷新
    if (isStale()) return;
    proxy?.$modal.msgSuccess('凭据已清除');
    form.apiKey = '';
    visible.value = false;
    emit('success');
  } catch {
    // 失败提示由 request 拦截器统一展示（如状态已变更）
  } finally {
    // 旧会话结束不得重置新弹窗的状态
    if (token === openSeq) clearing.value = false;
  }
};

/** 弹窗关闭前拦截：请求（含清除确认）进行中禁止关闭（X 已隐藏、ESC 已禁用、遮罩点击已禁用、取消按钮已禁用） */
const handleBeforeClose = (done: () => void) => {
  if (submitting.value || clearing.value) {
    proxy?.$modal.msgWarning('正在处理凭据请求，请稍候再关闭');
    return;
  }
  done();
};
</script>

<style lang="scss" scoped>
.credential-body {
  padding: 0 2px;
}

.provider-brief {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  margin-bottom: 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 14px;
  background:
    radial-gradient(120% 160% at 100% 0%, rgba(125, 211, 252, 0.2) 0%, rgba(125, 211, 252, 0) 55%),
    linear-gradient(135deg, #f5faff 0%, #f2fdff 100%);
}

.provider-brief__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  color: #fff;
  border-radius: 12px;
  background: linear-gradient(140deg, #2f86ff 0%, #22b7d6 100%);
  box-shadow: 0 10px 18px -12px rgba(37, 99, 235, 0.7);
}

.provider-brief__text {
  min-width: 0;
}

.provider-brief__name {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.provider-brief__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 20px;
  padding: 0 8px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
  border-radius: 999px;
}

.status-pill__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.status-pill.is-on {
  color: #15803d;
  background: #ecfdf3;
  border: 1px solid #c8f4d8;
}

.status-pill.is-off {
  color: #64748b;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}

.meta-sep {
  width: 1px;
  height: 10px;
  margin: 0 2px;
  background: var(--el-border-color);
}

.credential-hint {
  color: var(--el-text-color-secondary);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  color: var(--el-text-color-regular);
  letter-spacing: 0.03em;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 10px 12px;
  margin-bottom: 14px;
  font-size: 12px;
  line-height: 1.65;
  border-radius: 11px;
}

.notice .el-icon {
  flex: none;
  margin-top: 2px;
}

.notice--blue {
  color: #1f5fa8;
  border: 1px solid rgba(147, 197, 253, 0.6);
  background: rgba(239, 246, 255, 0.9);
}

.credential-form :deep(.el-form-item) {
  margin-bottom: 14px;
}

.credential-form :deep(.el-form-item__label) {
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
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.field-tip .el-icon {
  flex: none;
  margin-top: 2px;
}

.clear-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  margin-top: 6px;
  border: 1px solid rgba(248, 113, 113, 0.35);
  border-radius: 13px;
  background: linear-gradient(135deg, #fff7f7 0%, #fef2f2 100%);
}

.clear-zone__text {
  min-width: 0;
}

.clear-zone__title {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  color: #b91c1c;
}

.clear-zone__desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.6;
  color: #8b5a5a;
}

.clear-disabled-tip {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.clear-disabled-tip .el-icon {
  flex: none;
  margin-top: 2px;
}

.ai-dialog-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

html.dark .provider-brief {
  border-color: var(--el-border-color);
  background:
    radial-gradient(120% 160% at 100% 0%, rgba(37, 99, 235, 0.2) 0%, rgba(37, 99, 235, 0) 55%),
    linear-gradient(135deg, #141c29 0%, #10202a 100%);
}

html.dark .status-pill.is-on {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.26);
  background: rgba(22, 163, 74, 0.16);
}

html.dark .status-pill.is-off {
  color: #94a3b8;
  border-color: rgba(148, 163, 184, 0.22);
  background: rgba(100, 116, 139, 0.16);
}

html.dark .notice--blue {
  color: #9cc9ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(37, 99, 235, 0.12);
}

html.dark .clear-zone {
  border-color: rgba(248, 113, 113, 0.28);
  background: rgba(185, 28, 28, 0.12);
}

html.dark .clear-zone__title {
  color: #fca5a5;
}

html.dark .clear-zone__desc {
  color: #c8a2a2;
}

@media (max-width: 520px) {
  .clear-zone {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
