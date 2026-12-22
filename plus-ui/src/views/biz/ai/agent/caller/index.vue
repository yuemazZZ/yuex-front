<template>
  <div class="p-2 ai-agent-page">
    <AiPageHero
      :icon="Key"
      eyebrow="接入凭据 · Callers"
      badge="HMAC-SHA256 签名 · 按智能体授权"
      title="智能体调用方"
      description="外部系统使用 appKey + appSecret 对请求签名，调用 /open/ai/agent/{agentCode}/invoke。只有被授权的智能体可调用；appSecret 只在创建或重置时显示一次。"
      :stats="heroStats"
    >
      <template #actions>
        <el-button v-hasPermi="['ai:agent:caller:add']" type="primary" :icon="Plus" @click="handleAdd">新建调用方</el-button>
      </template>
    </AiPageHero>

    <section class="ai-panel filter-panel">
      <el-form :model="queryParams" :inline="true" @submit.prevent>
        <el-form-item label="名称">
          <el-input v-model="queryParams.callerName" placeholder="搜索调用方名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="编码">
          <el-input v-model="queryParams.callerCode" placeholder="调用方编码" clearable style="width: 180px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="dict in biz_ai_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
          <el-button :icon="RefreshRight" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </section>

    <section class="ai-panel list-panel">
      <div class="list-head">
        <div class="list-head__left">
          <span class="list-title">调用方列表</span>
          <span class="list-count">共 {{ total }} 个</span>
        </div>
      </div>
      <el-table v-loading="loading" :data="callerList" row-key="callerId" class="ai-modern-table">
        <template #empty>
          <AiEmptyState :icon="Key" title="还没有外部调用方" description="点击右上角「新建调用方」，生成 appKey / appSecret 并授权可调用的智能体。" />
        </template>
        <el-table-column label="调用方" min-width="200">
          <template #default="{ row }">
            <div class="caller-cell">
              <span class="caller-avatar" aria-hidden="true">{{ (row.callerName || '?').slice(0, 1) }}</span>
              <div class="caller-cell__body">
                <span class="name-main">{{ row.callerName }}</span>
                <code class="code-chip">{{ row.callerCode }}</code>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="AppKey / 密钥" min-width="250">
          <template #default="{ row }">
            <code class="key-chip" :title="row.appKey">{{ row.appKey }}</code>
            <div class="hint">密钥 {{ row.secretHint || '****' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="92" align="center">
          <template #default="{ row }">
            <el-switch
              v-hasPermi="['ai:agent:caller:edit']"
              :model-value="row.status === '0'"
              @change="(v: boolean) => handleToggleStatus(row, v)"
            />
          </template>
        </el-table-column>
        <el-table-column label="限流" width="128">
          <template #default="{ row }">
            <div class="limit-cell">
              <span class="mini-chip">{{ row.rateLimitQps ?? '默认' }} QPS</span>
              <span class="mini-chip">并发 {{ row.concurrencyLimit ?? '默认' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="已授权智能体" min-width="210">
          <template #default="{ row }">
            <template v-if="row.agentNames && row.agentNames.length">
              <div class="agent-tags">
                <el-tag v-for="(name, i) in row.agentNames" :key="i" size="small" effect="light" round class="nowrap">{{ name }}</el-tag>
              </div>
            </template>
            <span v-else class="mini-chip is-muted">未授权</span>
          </template>
        </el-table-column>
        <el-table-column label="IP 白名单" min-width="130" show-overflow-tooltip>
          <template #default="{ row }"><span class="nowrap">{{ row.allowedIps || '不限制' }}</span></template>
        </el-table-column>
        <el-table-column label="创建时间" width="170">
          <template #default="{ row }"><span class="nowrap">{{ row.createTime || '—' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="340" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button v-hasPermi="['ai:agent:caller:edit']" link type="primary" @click="handleEdit(row)">编辑</el-button>
              <el-button v-hasPermi="['ai:agent:caller:edit']" link type="primary" @click="openGrant(row)">授权智能体</el-button>
              <el-button v-hasPermi="['ai:agent:caller:reset']" link type="warning" @click="handleReset(row)">重置密钥</el-button>
              <el-button v-hasPermi="['ai:agent:caller:remove']" link type="danger" @click="handleDelete(row)">删除</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </section>

    <!-- 新建 / 编辑 -->
    <el-dialog v-model="formVisible" :title="form.callerId ? '编辑调用方' : '新建调用方'" width="620px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="调用方编码" prop="callerCode">
          <el-input v-model="form.callerCode" :disabled="!!form.callerId" maxlength="64" placeholder="如 crm-prod" />
          <div class="hint">小写字母开头，仅小写字母、数字、下划线、中划线；创建后不可改。</div>
        </el-form-item>
        <el-form-item label="调用方名称" prop="callerName">
          <el-input v-model="form.callerName" maxlength="100" placeholder="如：CRM 生产环境" />
        </el-form-item>
        <el-form-item label="IP 白名单">
          <el-input v-model="form.allowedIps" maxlength="1000" placeholder="可选，逗号分隔，如 10.0.0.8,10.0.0.9；留空不限制" />
        </el-form-item>
        <el-form-item label="每秒请求上限">
          <el-input-number v-model="form.rateLimitQps" :min="1" :max="10000" :controls="false" style="width: 160px" />
          <span class="hint" style="margin-left: 8px">留空用系统默认</span>
        </el-form-item>
        <el-form-item label="并发上限">
          <el-input-number v-model="form.concurrencyLimit" :min="1" :max="1000" :controls="false" style="width: 160px" />
          <span class="hint" style="margin-left: 8px">留空用系统默认</span>
        </el-form-item>
        <el-form-item v-if="form.callerId" label="状态">
          <el-radio-group v-model="form.status">
            <el-radio value="0">启用</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 一次性密钥 -->
    <el-dialog v-model="secretVisible" title="请立即保存调用凭据（仅显示一次）" width="620px" :close-on-click-modal="false">
      <el-alert type="warning" :closable="false" show-icon title="关闭本窗口后将无法再次查看 appSecret，只能重置密钥。请通过安全通道交付给调用方。" style="margin-bottom: 12px" />
      <el-descriptions :column="1" border>
        <el-descriptions-item label="调用方">{{ secret.callerName }}（{{ secret.callerCode }}）</el-descriptions-item>
        <el-descriptions-item label="AppKey">
          <code class="secret-text">{{ secret.appKey }}</code>
          <el-button link type="primary" @click="copyText(secret.appKey, 'AppKey')">复制</el-button>
        </el-descriptions-item>
        <el-descriptions-item label="AppSecret">
          <code class="secret-text">{{ secret.appSecret }}</code>
          <el-button link type="primary" @click="copyText(secret.appSecret, 'AppSecret')">复制</el-button>
        </el-descriptions-item>
      </el-descriptions>
      <div class="hint" style="margin-top: 10px">签名串：appKey + "\n" + timestamp + "\n" + nonce + "\n" + "POST" + "\n" + path + "\n" + sha256Hex(rawBody)，再计算 hex(HMAC-SHA256(appSecret, 签名串))；请求头 X-App-Key / X-Timestamp / X-Nonce / X-Signature / X-Request-Id。</div>
    </el-dialog>

    <!-- 授权智能体 -->
    <el-dialog v-model="grantVisible" :title="`授权智能体：${grantCallerName}`" width="720px" destroy-on-close>
      <el-transfer v-model="grantSelected" :data="grantOptions" filterable filter-placeholder="搜索智能体" :titles="['可授权', '已授权']" />
      <template #footer>
        <el-button @click="grantVisible = false">取消</el-button>
        <el-button type="primary" :loading="grantSaving" @click="saveGrant">保存授权</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="AiAgentCaller" lang="ts">
import { Key, Plus, RefreshRight, Search } from '@element-plus/icons-vue';
import {
  addCaller,
  delCaller,
  listAgent,
  listCaller,
  resetCallerSecret,
  updateCaller,
  updateCallerAgents
} from '@/api/biz/ai/agent';
import type {
  AiAgentCallerForm,
  AiAgentCallerQuery,
  AiAgentCallerSecretVO,
  AiAgentCallerVO
} from '@/api/biz/ai/agent/types';
import AiEmptyState from '@/views/biz/ai/components/AiEmptyState.vue';
import AiPageHero from '@/views/biz/ai/components/AiPageHero.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_status } = toRefs<any>(proxy?.useDict('biz_ai_status'));

const loading = ref(false);
const callerList = ref<AiAgentCallerVO[]>([]);
const total = ref(0);
const queryParams = ref<AiAgentCallerQuery>({ pageNum: 1, pageSize: 10, callerName: '', callerCode: '', status: '' });

/** 顶部概览：仅基于当前页真实数据统计，不使用虚假数据 */
const heroStats = computed(() => {
  const rows = callerList.value;
  return [
    { label: '调用方总数', value: total.value, tone: 'blue' as const },
    { label: '本页启用', value: rows.filter((r) => r.status === '0').length, tone: 'teal' as const },
    { label: '本页停用', value: rows.filter((r) => r.status === '1').length, tone: 'rose' as const },
    { label: '本页授权关系', value: rows.reduce((n, r) => n + (r.agentIds?.length || 0), 0), tone: 'amber' as const }
  ];
});

const formVisible = ref(false);
const formRef = ref<ElFormInstance>();
const saving = ref(false);
const form = ref<AiAgentCallerForm>({ callerName: '' });
const rules = {
  callerCode: [
    { required: true, message: '请输入调用方编码', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_-]{2,63}$/, message: '小写字母开头，仅小写字母、数字、下划线、中划线，3~64 位', trigger: 'blur' }
  ],
  callerName: [{ required: true, message: '请输入调用方名称', trigger: 'blur' }]
};

const secretVisible = ref(false);
const secret = ref<AiAgentCallerSecretVO>({
  callerId: '', callerCode: '', callerName: '', appKey: '', appSecret: '', secretHint: ''
});

const grantVisible = ref(false);
const grantCallerId = ref('');
const grantCallerName = ref('');
const grantSelected = ref<string[]>([]);
const grantOptions = ref<Array<{ key: string; label: string }>>([]);
const grantSaving = ref(false);

async function getList() {
  loading.value = true;
  try {
    const res: any = await listCaller(queryParams.value);
    callerList.value = res.rows || [];
    total.value = res.total || 0;
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}

function resetQuery() {
  queryParams.value.callerName = '';
  queryParams.value.callerCode = '';
  queryParams.value.status = '';
  handleQuery();
}

function handleAdd() {
  form.value = { callerName: '', callerCode: '', allowedIps: '', rateLimitQps: null, concurrencyLimit: null, remark: '' };
  formVisible.value = true;
}

function handleEdit(row: AiAgentCallerVO) {
  form.value = {
    callerId: row.callerId,
    callerCode: row.callerCode,
    callerName: row.callerName,
    allowedIps: row.allowedIps || '',
    rateLimitQps: row.rateLimitQps ?? null,
    concurrencyLimit: row.concurrencyLimit ?? null,
    status: row.status,
    remark: row.remark || ''
  };
  formVisible.value = true;
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  saving.value = true;
  try {
    if (form.value.callerId) {
      await updateCaller(form.value);
      proxy?.$modal.msgSuccess('已保存');
    } else {
      const res: any = await addCaller(form.value);
      secret.value = res.data;
      secretVisible.value = true;
      proxy?.$modal.msgSuccess('调用方已创建');
    }
    formVisible.value = false;
    await getList();
  } finally {
    saving.value = false;
  }
}

async function handleToggleStatus(row: AiAgentCallerVO, enabled: boolean) {
  try {
    await updateCaller({
      callerId: row.callerId,
      callerCode: row.callerCode,
      callerName: row.callerName,
      allowedIps: row.allowedIps,
      rateLimitQps: row.rateLimitQps ?? null,
      concurrencyLimit: row.concurrencyLimit ?? null,
      remark: row.remark,
      status: enabled ? '0' : '1'
    });
    proxy?.$modal.msgSuccess(enabled ? '已启用' : '已停用');
  } finally {
    await getList();
  }
}

async function handleReset(row: AiAgentCallerVO) {
  try {
    await proxy?.$modal.confirm(`确认重置「${row.callerName}」的签名密钥？旧密钥会立即失效。`);
  } catch (e) {
    return;
  }
  const res: any = await resetCallerSecret(row.callerId);
  secret.value = res.data;
  secretVisible.value = true;
  proxy?.$modal.msgSuccess('密钥已重置，请保存新密钥');
}

async function handleDelete(row: AiAgentCallerVO) {
  try {
    await proxy?.$modal.confirm(`确认删除调用方「${row.callerName}」？已产生调用记录的调用方只能停用。`);
  } catch (e) {
    return;
  }
  await delCaller(row.callerId);
  proxy?.$modal.msgSuccess('已删除');
  await getList();
}

async function openGrant(row: AiAgentCallerVO) {
  grantCallerId.value = row.callerId;
  grantCallerName.value = row.callerName;
  grantSelected.value = [...(row.agentIds || [])].map(String);
  try {
    const res: any = await listAgent({ pageNum: 1, pageSize: 200 } as any);
    grantOptions.value = (res.rows || []).map((a: any) => ({
      key: String(a.agentId),
      label: `${a.agentName}（${a.agentCode}）`
    }));
  } catch (e) {
    grantOptions.value = [];
  }
  grantVisible.value = true;
}

async function saveGrant() {
  grantSaving.value = true;
  try {
    await updateCallerAgents(grantCallerId.value, grantSelected.value.map(String));
    proxy?.$modal.msgSuccess('授权已保存');
    grantVisible.value = false;
    await getList();
  } finally {
    grantSaving.value = false;
  }
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    proxy?.$modal.msgSuccess(`${label} 已复制`);
  } catch (e) {
    proxy?.$modal.msgWarning('复制失败，请手动选择文本复制');
  }
}

onMounted(getList);
</script>

<style scoped>
.ai-agent-page { width: 100%; }
.ai-panel { margin-top: 14px; padding: 16px 18px; border: 1px solid var(--el-border-color-lighter); border-radius: 14px; background: var(--el-bg-color); box-shadow: 0 6px 20px rgba(15, 23, 42, 0.035); }
.filter-panel { padding-bottom: 2px; background: linear-gradient(180deg, var(--el-color-primary-light-9) 0%, var(--el-bg-color) 70px); }
.filter-panel :deep(.el-form-item) { margin-bottom: 14px; }
.filter-panel :deep(.el-form-item__label) { white-space: nowrap; }
.list-panel { padding-top: 12px; }
.list-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.list-title { font-size: 15px; font-weight: 700; color: var(--el-text-color-primary); }
.list-count { margin-left: 8px; padding: 1px 8px; font-size: 12px; color: var(--el-text-color-secondary); border-radius: 999px; background: var(--el-fill-color-light); }
.ai-modern-table { border-radius: 10px; overflow: hidden; }
.ai-modern-table :deep(th.el-table__cell) { background: var(--el-fill-color-light); color: var(--el-text-color-secondary); font-weight: 600; }
.ai-modern-table :deep(.el-table__inner-wrapper::before) { display: none; }
.ai-modern-table :deep(.el-table__row:hover > td.el-table__cell) { background: var(--el-color-primary-light-9); }
.row-actions { display: flex; flex-wrap: nowrap; align-items: center; gap: 2px; white-space: nowrap; }
.row-actions :deep(.el-button + .el-button) { margin-left: 0; }
.row-actions :deep(.el-button) { padding: 4px 6px; white-space: nowrap; }
.nowrap { white-space: nowrap; }
.caller-cell { display: flex; align-items: center; gap: 10px; }
.caller-avatar { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; font-size: 14px; font-weight: 700; color: var(--el-color-primary); border-radius: 10px; background: linear-gradient(140deg, var(--el-color-primary-light-9), var(--el-color-primary-light-8)); }
.caller-cell__body { min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.name-main { font-weight: 600; color: var(--el-text-color-primary); }
.hint { font-size: 12px; color: var(--el-text-color-secondary); line-height: 1.5; }
.code-chip { max-width: 220px; padding: 1px 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; border-radius: 4px; color: var(--el-text-color-regular); background: var(--el-fill-color-light); }
.key-chip { display: block; max-width: 100%; padding: 2px 7px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; border-radius: 5px; color: var(--el-color-primary); background: var(--el-color-primary-light-9); }
.limit-cell { display: flex; flex-wrap: wrap; gap: 4px; }
.mini-chip { display: inline-flex; align-items: center; padding: 1px 7px; font-size: 12px; line-height: 20px; white-space: nowrap; border-radius: 5px; color: var(--el-text-color-secondary); background: var(--el-fill-color-light); }
.mini-chip.is-muted { color: var(--el-text-color-placeholder); }
.agent-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.secret-text { word-break: break-all; font-size: 12px; }
</style>
