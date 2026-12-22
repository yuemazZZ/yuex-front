<template>
  <div class="p-2 ai-agent-page">
    <AiPageHero
      :icon="Clock"
      eyebrow="调用审计 · Runs"
      badge="默认保留 30 天"
      title="智能体运行记录"
      description="SERVICE / HTTP / ADMIN_DEBUG 三种来源的调用记录。后端服务与外部调用只保存元数据，管理端调试保留截断的输入输出，便于定位提示词与 Schema 问题。"
      :stats="heroStats"
    />

    <section class="ai-panel filter-panel">
      <el-form :model="queryParams" :inline="true" @submit.prevent>
        <el-form-item label="智能体编码">
          <el-input v-model="queryParams.agentCode" placeholder="如 contract_risk_review" clearable style="width: 200px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="来源">
          <el-select v-model="queryParams.callerType" placeholder="全部" clearable style="width: 150px">
            <el-option label="后端服务 SERVICE" value="SERVICE" />
            <el-option label="外部系统 HTTP" value="HTTP" />
            <el-option label="管理端调试 ADMIN_DEBUG" value="ADMIN_DEBUG" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="成功" value="SUCCESS" />
            <el-option label="失败" value="FAILED" />
            <el-option label="执行中" value="RUNNING" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="timeRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 340px"
          />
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
          <span class="list-title">运行记录</span>
          <span class="list-count">共 {{ total }} 条</span>
        </div>
      </div>
      <el-table v-loading="loading" :data="runList" row-key="runId" class="ai-modern-table">
        <template #empty>
          <AiEmptyState :icon="Clock" title="还没有运行记录" description="在智能体页面点击「调试」，或让后端服务 / 外部系统调用一次后，这里会出现运行记录。" />
        </template>
        <el-table-column label="运行ID / 时间" min-width="205">
          <template #default="{ row }">
            <div class="mono nowrap">{{ row.runId }}</div>
            <div class="hint nowrap">{{ row.createTime || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="智能体 / 版本" min-width="190">
          <template #default="{ row }">
            <span class="code-chip" :title="row.agentCode">{{ row.agentCode }}</span>
            <div class="hint nowrap" style="margin-top: 4px">版本 v{{ row.versionNo }}</div>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="150">
          <template #default="{ row }">
            <el-tag :type="row.callerType === 'HTTP' ? 'warning' : row.callerType === 'ADMIN_DEBUG' ? 'info' : 'primary'" size="small" effect="light" round class="nowrap">
              {{ row.callerType }}
            </el-tag>
            <div v-if="row.callerName" class="hint nowrap" :title="row.callerName">{{ row.callerName }}</div>
          </template>
        </el-table-column>
        <el-table-column label="模型" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="nowrap">{{ row.modelCode || '—' }}</div>
            <div v-if="row.modelName && row.modelName !== row.modelCode" class="hint">{{ row.modelName }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="190">
          <template #default="{ row }">
            <el-tag :type="row.status === 'SUCCESS' ? 'success' : row.status === 'FAILED' ? 'danger' : 'info'" effect="light" round class="nowrap">{{ row.status }}</el-tag>
            <div v-if="row.errorCode" class="hint nowrap">{{ row.errorCode }}</div>
          </template>
        </el-table-column>
        <el-table-column label="耗时 / tokens" width="150">
          <template #default="{ row }">
            <div class="nowrap">{{ row.durationMs != null ? row.durationMs + ' ms' : '—' }}</div>
            <div class="hint nowrap">{{ row.totalTokens != null ? 'tokens ' + row.totalTokens : '' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="业务标识" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="ellipsis">{{ row.bizKey || '—' }}</div>
            <div v-if="row.requestId" class="hint mono ellipsis">{{ row.requestId }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="84" fixed="right">
          <template #default="{ row }">
            <el-button v-hasPermi="['ai:agent:query']" link type="primary" class="nowrap" @click="openDetail(row.runId)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </section>

    <el-dialog v-model="detailVisible" title="运行记录详情" width="820px" destroy-on-close>
      <div v-if="detail" v-loading="detailLoading">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="运行ID">{{ detail.runId }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="detail.status === 'SUCCESS' ? 'success' : 'danger'">{{ detail.status }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="智能体">{{ detail.agentCode }}</el-descriptions-item>
          <el-descriptions-item label="版本">v{{ detail.versionNo }}</el-descriptions-item>
          <el-descriptions-item label="来源">{{ detail.callerType }} / {{ detail.callerName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="模型">{{ detail.modelCode || '—' }} / {{ detail.upstreamModel || '—' }}</el-descriptions-item>
          <el-descriptions-item label="耗时">{{ detail.durationMs != null ? detail.durationMs + ' ms' : '—' }}</el-descriptions-item>
          <el-descriptions-item label="tokens">输入 {{ detail.promptTokens ?? '—' }} / 输出 {{ detail.completionTokens ?? '—' }} / 合计 {{ detail.totalTokens ?? '—' }}</el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ detail.startTime || '—' }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ detail.finishTime || '—' }}</el-descriptions-item>
          <el-descriptions-item label="业务标识">{{ detail.bizKey || '—' }}</el-descriptions-item>
          <el-descriptions-item label="requestId">{{ detail.requestId || '—' }}</el-descriptions-item>
          <el-descriptions-item label="traceId" :span="2">{{ detail.traceId || '—' }}</el-descriptions-item>
          <el-descriptions-item v-if="detail.errorCode" label="错误" :span="2">{{ detail.errorCode }}：{{ detail.errorMsg }}</el-descriptions-item>
          <el-descriptions-item label="请求参数快照" :span="2">
            <pre class="json-box" style="margin: 0">{{ detail.requestParamsJson || '—' }}</pre>
          </el-descriptions-item>
        </el-descriptions>
        <template v-if="detail.inputText || detail.outputText">
          <el-divider content-position="left">调试输入（truncated）</el-divider>
          <pre class="json-box">{{ detail.inputText || '—' }}</pre>
          <el-divider content-position="left">调试输出（truncated）</el-divider>
          <pre class="json-box">{{ detail.outputText || '—' }}</pre>
        </template>
        <el-alert
          v-else
          type="info"
          :closable="false"
          show-icon
          title="无内容快照：内部服务与外部 HTTP 调用只存元数据；调试内容需要 ai:agent:run:content 权限。"
          style="margin-top: 12px"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup name="AiAgentRun" lang="ts">
import { Clock, RefreshRight, Search } from '@element-plus/icons-vue';
import { getAgentRun, listAgentRun } from '@/api/biz/ai/agent';
import type { AiAgentRunQuery, AiAgentRunVO } from '@/api/biz/ai/agent/types';
import AiEmptyState from '@/views/biz/ai/components/AiEmptyState.vue';
import AiPageHero from '@/views/biz/ai/components/AiPageHero.vue';

const route = useRoute();
const loading = ref(false);
const runList = ref<AiAgentRunVO[]>([]);
const total = ref(0);
const timeRange = ref<string[] | null>(null);
const queryParams = ref<AiAgentRunQuery>({
  pageNum: 1,
  pageSize: 10,
  agentCode: '',
  callerType: '',
  status: ''
});

/** 顶部概览：仅基于当前页真实数据统计，不使用虚假数据 */
const heroStats = computed(() => {
  const rows = runList.value;
  return [
    { label: '运行记录', value: total.value, tone: 'blue' as const },
    { label: '本页成功', value: rows.filter((r) => r.status === 'SUCCESS').length, tone: 'teal' as const },
    { label: '本页失败', value: rows.filter((r) => r.status === 'FAILED').length, tone: 'rose' as const },
    { label: '本页执行中', value: rows.filter((r) => r.status === 'RUNNING').length, tone: 'amber' as const }
  ];
});

const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref<AiAgentRunVO | null>(null);

async function getList() {
  loading.value = true;
  try {
    const params: AiAgentRunQuery = { ...queryParams.value };
    if (timeRange.value && timeRange.value.length === 2) {
      params.beginTime = timeRange.value[0];
      params.endTime = timeRange.value[1];
    }
    const res: any = await listAgentRun(params);
    runList.value = res.rows || [];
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
  queryParams.value.agentCode = '';
  queryParams.value.callerType = '';
  queryParams.value.status = '';
  timeRange.value = null;
  handleQuery();
}

async function openDetail(runId: string) {
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = null;
  try {
    const res: any = await getAgentRun(runId);
    detail.value = res.data;
  } finally {
    detailLoading.value = false;
  }
}

onMounted(() => {
  const agentId = route.query.agentId;
  const callerId = route.query.callerId;
  if (typeof agentId === 'string' && agentId) queryParams.value.agentId = agentId;
  if (typeof callerId === 'string' && callerId) queryParams.value.callerId = callerId;
  const agentCode = route.query.agentCode;
  if (typeof agentCode === 'string' && agentCode) queryParams.value.agentCode = agentCode;
  getList();
});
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
.nowrap { white-space: nowrap; }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.code-chip { display: inline-block; max-width: 100%; padding: 1px 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; border-radius: 4px; color: var(--el-text-color-regular); background: var(--el-fill-color-light); }
.hint { font-size: 12px; color: var(--el-text-color-secondary); line-height: 1.5; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.json-box { max-height: 240px; overflow: auto; padding: 10px 12px; margin: 6px 0; font-size: 12px; line-height: 1.5; white-space: pre-wrap; word-break: break-all; border-radius: 6px; background: var(--el-fill-color-light); }
</style>
