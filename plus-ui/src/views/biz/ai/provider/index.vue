<template>
  <div class="ai-page p-2">
    <!-- 顶部概览 -->
    <AiPageHero
      :icon="Connection"
      eyebrow="模型接入 · Provider"
      badge="凭据只写不读"
      title="模型供应商"
      description="接入 OpenAI 兼容协议的上游模型服务，集中管理接口端点、访问凭据与启停状态，为对话与智能体提供稳定的模型来源。"
      :stats="heroStats"
    >
      <template #actions>
        <el-button v-hasPermi="['ai:provider:add']" class="hero-primary-btn" type="primary" :icon="Plus" @click="handleAdd">
          新增供应商
        </el-button>
      </template>
    </AiPageHero>

    <!-- 查询区 -->
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <section class="ai-panel filter-panel">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="filter-form" @submit.prevent>
            <el-form-item label="供应商名称" prop="providerName">
              <el-input
                v-model="queryParams.providerName"
                placeholder="搜索供应商名称"
                clearable
                :prefix-icon="Search"
                style="width: 220px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item label="协议类型" prop="protocol">
              <el-select v-model="queryParams.protocol" placeholder="全部协议" clearable style="width: 200px">
                <el-option v-for="dict in biz_ai_provider_protocol" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 130px">
                <el-option v-for="dict in biz_ai_status" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item class="filter-actions">
              <el-button type="primary" :icon="Search" @click="handleQuery">搜索</el-button>
              <el-button :icon="RefreshRight" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </section>
      </div>
    </transition>

    <!-- 列表区 -->
    <section class="ai-panel list-panel">
      <div class="list-head">
        <div class="list-head__left">
          <span class="list-title">供应商列表</span>
          <span class="list-count">共 {{ total }} 个</span>
          <span v-if="selectedIds.length" class="list-selected">已选 {{ selectedIds.length }} 项</span>
        </div>
        <div class="list-head__right">
          <el-button
            v-hasPermi="['ai:provider:remove']"
            type="danger"
            plain
            size="small"
            :icon="Delete"
            :disabled="!selectedIds.length || deleting"
            :loading="deleting && !deletingId"
            @click="handleDelete()"
          >
            批量删除
          </el-button>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList" />
        </div>
      </div>

      <div v-if="loadError" class="list-error" role="alert">
        <el-icon :size="14"><WarningFilled /></el-icon>
        <span>供应商列表加载失败，请检查网络或服务状态后重试。</span>
        <el-button link type="primary" size="small" :loading="loading" @click="getList">重新加载</el-button>
      </div>

      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="providerList"
        class="ai-table"
        row-key="providerId"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="46" align="center" />
        <el-table-column label="供应商" min-width="330">
          <template #default="{ row }">
            <div class="provider-cell">
              <span class="provider-avatar" aria-hidden="true">
                <el-icon :size="18"><Connection /></el-icon>
              </span>
              <div class="provider-cell__body">
                <div class="provider-cell__title">
                  <span class="provider-name">{{ row.providerName }}</span>
                  <span class="soft-chip protocol-chip">{{ protocolLabel(row.protocol) }}</span>
                  <el-tooltip v-if="row.configJson" content="已配置协议扩展参数（configJson）" placement="top">
                    <span class="soft-chip config-chip">
                      <el-icon :size="11"><Setting /></el-icon>
                      扩展配置
                    </span>
                  </el-tooltip>
                </div>
                <div class="provider-cell__url" :title="row.baseUrl">
                  <span class="url-dot" aria-hidden="true"></span>
                  <span class="url-text">{{ row.baseUrl }}</span>
                </div>
                <div v-if="row.remark" class="provider-cell__remark" :title="row.remark">
                  <el-icon :size="12"><ChatLineSquare /></el-icon>
                  <span class="remark-text">{{ row.remark }}</span>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="凭据状态" min-width="200">
          <template #default="{ row }">
            <div class="cred-cell">
              <span class="cred-pill" :class="row.hasCredential ? 'is-ok' : 'is-empty'">
                <el-icon :size="12">
                  <component :is="row.hasCredential ? CircleCheck : WarningFilled" />
                </el-icon>
                {{ row.hasCredential ? '已配置凭据' : '未配置凭据' }}
              </span>
              <div class="cred-hint">
                <template v-if="row.hasCredential">
                  <el-icon :size="12"><Lock /></el-icon>
                  <span class="mono">{{ row.credentialHint || '已加密保存' }}</span>
                </template>
                <template v-else>
                  <span>需配置 API Key 后方可启用</span>
                </template>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="排序" width="78" align="center">
          <template #default="{ row }">
            <span class="sort-badge">{{ row.sortOrder ?? 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="122">
          <template #default="{ row }">
            <div class="status-cell">
              <el-switch
                :model-value="row.status === '0'"
                :loading="statusLoadingId === row.providerId"
                :disabled="!!statusLoadingId && statusLoadingId !== row.providerId"
                :aria-label="`切换供应商${row.providerName}状态`"
                @change="(val) => handleToggleStatus(row, Boolean(val))"
              />
              <span class="status-text" :class="row.status === '0' ? 'is-on' : 'is-off'">{{ statusLabel(row.status) }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="更新时间" width="146">
          <template #default="{ row }">
            <span class="time-text">{{ formatDateTime(row.updateTime || row.createTime) }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="228" fixed="right" align="right">
          <template #default="{ row }">
            <div class="op-cell">
              <el-button v-hasPermi="['ai:provider:edit']" link type="primary" :icon="EditPen" @click="handleEdit(row)">编辑</el-button>
              <el-button v-hasPermi="['ai:provider:credential']" link type="primary" :icon="Key" @click="handleCredential(row)">
                {{ row.hasCredential ? '轮换凭据' : '配置凭据' }}
              </el-button>
              <el-button
                v-hasPermi="['ai:provider:remove']"
                link
                type="danger"
                :icon="Delete"
                :disabled="deleting && deletingId === row.providerId"
                :loading="deleting && deletingId === row.providerId"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <AiEmptyState
            :icon="Connection"
            :tone="hasQueryFilter ? 'amber' : 'blue'"
            :title="hasQueryFilter ? '没有找到匹配的供应商' : '还没有接入任何供应商'"
            :description="
              hasQueryFilter
                ? '试试调整或清空筛选条件，再重新搜索。'
                : '新增一个供应商并配置 API Key，即可为对话与智能体提供上游模型服务。'
            "
          >
            <el-button v-if="hasQueryFilter" :icon="RefreshRight" @click="resetQuery">清空筛选条件</el-button>
            <el-button v-else v-hasPermi="['ai:provider:add']" type="primary" plain :icon="Plus" @click="handleAdd">
              新增供应商
            </el-button>
          </AiEmptyState>
        </template>
      </el-table>

      <div class="table-foot">
        <pagination
          v-show="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </div>
    </section>

    <!-- 新增 / 编辑供应商 -->
    <provider-form-dialog v-model="formDialogVisible" :provider-id="editingProviderId" @success="getList" />
    <!-- 配置 / 轮换 / 清除凭据 -->
    <credential-dialog v-model="credentialVisible" :provider="credentialTarget" @success="getList" />
  </div>
</template>

<script setup name="AiProvider" lang="ts">
import {
  ChatLineSquare,
  CircleCheck,
  Connection,
  Delete,
  EditPen,
  Key,
  Lock,
  Plus,
  RefreshRight,
  Search,
  Setting,
  WarningFilled
} from '@element-plus/icons-vue';
import { changeProviderStatus, delProvider, listProvider } from '@/api/biz/ai/provider';
import type { AiProviderQuery, AiProviderVO } from '@/api/biz/ai/provider/types';
import AiEmptyState from '../components/AiEmptyState.vue';
import AiPageHero from '../components/AiPageHero.vue';
import { formatDateTime, getDictLabel } from '../shared/format';
import CredentialDialog from './components/CredentialDialog.vue';
import ProviderFormDialog from './components/ProviderFormDialog.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_status, biz_ai_provider_protocol } = toRefs<any>(proxy?.useDict('biz_ai_status', 'biz_ai_provider_protocol'));

/** 列表数据 */
const providerList = ref<AiProviderVO[]>([]);
const loading = ref(true);
/** 列表加载失败标记：失败时清空列表并展示可重试的提示条 */
const loadError = ref(false);
const showSearch = ref(true);
const total = ref(0);
const tableRef = ref<ElTableInstance>();
const queryFormRef = ref<ElFormInstance>();

/** 查询条件（空串会被 tansParams 自动过滤，不参与请求） */
const queryParams = ref<AiProviderQuery>({
  pageNum: 1,
  pageSize: 10,
  providerName: '',
  protocol: '',
  status: ''
});

/** 多选选中的供应商ID（字符串，禁止 Number） */
const selectedIds = ref<string[]>([]);

/** 行内状态切换 loading 的供应商ID */
const statusLoadingId = ref<string | null>(null);

/** 删除 loading 与正在删除的行ID（空串表示批量删除） */
const deleting = ref(false);
const deletingId = ref<string | null>(null);

/** 新增/编辑弹窗 */
const formDialogVisible = ref(false);
const editingProviderId = ref<string | null>(null);

/** 凭据弹窗 */
const credentialVisible = ref(false);
const credentialTarget = ref<AiProviderVO | null>(null);

/** 顶部概览统计：基于 total 与当前页真实数据，不使用虚假数据 */
const heroStats = computed(() => {
  const enabledCount = providerList.value.filter((row) => row.status === '0').length;
  const credentialedCount = providerList.value.filter((row) => row.hasCredential).length;
  return [
    { label: '供应商总数', value: total.value, tone: 'blue' as const },
    { label: '本页启用中', value: enabledCount, tone: 'teal' as const },
    { label: '本页已配凭据', value: credentialedCount, tone: 'amber' as const }
  ];
});

/** 当前是否存在生效的筛选条件（用于空状态文案与操作） */
const hasQueryFilter = computed(() =>
  Boolean((queryParams.value.providerName || '').trim() || queryParams.value.protocol || queryParams.value.status)
);

/** 字典翻译：协议类型 */
const protocolLabel = (value?: string) => getDictLabel(biz_ai_provider_protocol.value, value, value || '—');

/** 字典翻译：状态 */
const statusLabel = (value?: string) =>
  getDictLabel(biz_ai_status.value, value, value === '0' ? '启用' : value === '1' ? '停用' : '—');

/** 查询供应商列表 */
const getList = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await listProvider(queryParams.value);
    const rows = res.rows || [];
    providerList.value = rows.map((item) => ({ ...item, providerId: String(item.providerId) }));
    total.value = Number(res.total) || 0;
    // 当前页被删空时自动回退到最后一页，避免停留在空白页
    if (!providerList.value.length && total.value > 0 && queryParams.value.pageNum > 1) {
      queryParams.value.pageNum = Math.max(1, Math.ceil(total.value / queryParams.value.pageSize));
      await getList();
    }
  } catch {
    // 失败提示由 request 拦截器统一展示；清空列表与总数，避免残留上次数据
    loadError.value = true;
    providerList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 搜索 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置查询条件 */
const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.value.pageNum = 1;
  queryParams.value.providerName = '';
  queryParams.value.protocol = '';
  queryParams.value.status = '';
  getList();
};

/** 多选变化 */
const handleSelectionChange = (selection: AiProviderVO[]) => {
  selectedIds.value = selection.map((item) => String(item.providerId));
};

/** 新增按钮 */
const handleAdd = () => {
  editingProviderId.value = null;
  formDialogVisible.value = true;
};

/** 编辑按钮 */
const handleEdit = (row: AiProviderVO) => {
  editingProviderId.value = String(row.providerId);
  formDialogVisible.value = true;
};

/** 凭据按钮：配置 / 轮换 / 清除 */
const handleCredential = (row: AiProviderVO) => {
  credentialTarget.value = row;
  credentialVisible.value = true;
};

/**
 * 启用 / 停用供应商
 * 启用前校验已配置凭据（后端仍会校验）；停用前确认，若存在默认模型由后端拒绝并提示
 */
const handleToggleStatus = async (row: AiProviderVO, nextEnabled: boolean) => {
  if (statusLoadingId.value) return;
  if (nextEnabled && !row.hasCredential) {
    proxy?.$modal.msgWarning('请先配置 API Key 凭据后再启用该供应商');
    return;
  }
  const nextStatus = nextEnabled ? '0' : '1';
  const confirmText = nextEnabled
    ? `确认启用供应商「${row.providerName}」吗？启用后，其下已启用的模型将可被使用。`
    : `确认停用供应商「${row.providerName}」吗？停用后其下模型将不可用；若存在场景默认模型，请先更换默认模型。`;
  try {
    await proxy?.$modal.confirm(confirmText);
  } catch {
    return; // 用户取消，开关保持原状态
  }
  statusLoadingId.value = row.providerId;
  try {
    await changeProviderStatus({ providerId: row.providerId, status: nextStatus });
    proxy?.$modal.msgSuccess(nextEnabled ? '供应商已启用' : '供应商已停用');
    await getList();
  } catch {
    // 失败提示由 request 拦截器统一展示（如未配置凭据、存在默认模型）；开关保持原状态
  } finally {
    statusLoadingId.value = null;
  }
};

/** 删除供应商（单条 / 批量） */
const handleDelete = async (row?: AiProviderVO) => {
  if (deleting.value) return;
  const targets = row ? [row] : providerList.value.filter((item) => selectedIds.value.includes(item.providerId));
  if (!targets.length) return;
  const label = row ? `供应商「${row.providerName}」` : `选中的 ${targets.length} 个供应商`;
  try {
    await proxy?.$modal.confirm(
      `确认删除${label}吗？删除后不可恢复；若仍有模型引用该供应商，后端会拒绝删除，请先移除关联模型。`
    );
  } catch {
    return;
  }
  deleting.value = true;
  deletingId.value = row ? row.providerId : '';
  try {
    await delProvider(targets.map((item) => item.providerId));
    proxy?.$modal.msgSuccess(row ? '删除成功' : `已删除 ${targets.length} 个供应商`);
    tableRef.value?.clearSelection();
    selectedIds.value = [];
    // 当前页被删空且不是第一页时回退一页
    if (providerList.value.length === targets.length && queryParams.value.pageNum > 1) {
      queryParams.value.pageNum -= 1;
    }
    await getList();
  } catch {
    // 失败提示由 request 拦截器统一展示（如供应商仍被模型引用）
  } finally {
    deleting.value = false;
    deletingId.value = null;
  }
};

onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.ai-panel {
  border: 1px solid var(--app-surface-border);
  border-radius: 18px;
  background: var(--app-surface-bg);
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.03),
    0 14px 30px -26px rgba(15, 23, 42, 0.28);
}

/* 顶部按钮 */
.hero-primary-btn {
  height: 42px;
  padding: 0 20px;
  font-weight: 600;
  border: none;
  border-radius: 12px;
  background: linear-gradient(120deg, #2f86ff 0%, #19b6d3 100%);
  box-shadow: 0 12px 24px -12px rgba(37, 99, 235, 0.65);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background 0.18s ease;
}

.hero-primary-btn:hover,
.hero-primary-btn:focus {
  color: #fff;
  background: linear-gradient(120deg, #4b97ff 0%, #2ec4df 100%);
  box-shadow: 0 14px 26px -12px rgba(37, 99, 235, 0.75);
  transform: translateY(-1px);
}

.hero-primary-btn:active {
  transform: translateY(0);
}

/* 查询区 */
.filter-panel {
  padding: 16px 18px 4px;
}

.filter-form :deep(.el-form-item) {
  margin-right: 16px;
  margin-bottom: 12px;
}

.filter-form :deep(.el-form-item__label) {
  /* 覆盖全局 inline 表单的 68px 固定标签宽度，避免“供应商名称”等长标签被挤成两行 */
  flex: none;
  width: auto !important;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}

.filter-form :deep(.el-input__wrapper),
.filter-form :deep(.el-select__wrapper) {
  border-radius: 10px;
}

.filter-form :deep(.filter-actions) {
  margin-right: 0;
}

/* 列表区 */
.list-panel {
  padding: 16px 18px 4px;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.list-error {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 8px;
  padding: 9px 12px;
  margin-bottom: 10px;
  font-size: 12px;
  line-height: 1.6;
  color: #92400e;
  border: 1px solid #fde9bd;
  border-radius: 10px;
  background: #fffbeb;
}

.list-error .el-icon {
  flex: none;
  color: #d97706;
}

.list-error .el-button {
  margin-left: auto;
  padding: 0 !important;
  font-size: 12px;
  font-weight: 500;
}

.list-head__left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
}

.list-head__right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.list-title {
  position: relative;
  padding-left: 12px;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.list-title::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  width: 4px;
  height: 15px;
  border-radius: 2px;
  background: linear-gradient(180deg, #2f86ff 0%, #22c7a9 100%);
  transform: translateY(-50%);
}

.list-count {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.list-selected {
  padding: 2px 9px;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.5;
  color: #1d6fe0;
  border: 1px solid #d5e8ff;
  border-radius: 999px;
  background: #eef6ff;
}

.list-head__right :deep(.top-right-btn) {
  margin-right: 0 !important;
}

.list-head__right :deep(.top-right-btn .el-button) {
  width: 30px;
  height: 30px;
}

/* 表格 */
.ai-table {
  --el-table-bg-color: var(--app-surface-bg);
  --el-table-tr-bg-color: var(--app-surface-bg);
  --el-table-header-bg-color: #f4f8ff;
  --el-table-header-text-color: #51657f;
  --el-table-row-hover-bg-color: #f7fbff;
  --el-table-border-color: var(--el-border-color-extra-light);
  width: 100%;
}

.ai-table :deep(.el-table__inner-wrapper::before) {
  display: none;
}

.ai-table :deep(.el-table__header-wrapper th.el-table__cell) {
  height: 44px;
  padding: 7px 0;
  font-size: 12.5px;
  font-weight: 600;
}

.ai-table :deep(.el-table__body td.el-table__cell) {
  padding: 12px 0;
  border-bottom: 1px solid var(--el-border-color-extra-light);
}

.ai-table :deep(.el-table__body tr:last-child td.el-table__cell) {
  border-bottom: none;
}

.ai-table :deep(.el-table__empty-block) {
  min-height: 280px;
}

.ai-table :deep(.el-table__empty-text) {
  width: 100%;
  line-height: normal;
}

/* 供应商单元格 */
.provider-cell {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0;
  padding-right: 8px;
}

.provider-avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  margin-top: 1px;
  color: #2f86ff;
  border: 1px solid rgba(147, 197, 253, 0.5);
  border-radius: 12px;
  background: linear-gradient(145deg, #eef6ff 0%, #e8fbff 100%);
}

.provider-cell__body {
  min-width: 0;
  flex: 1;
}

.provider-cell__title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.provider-name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
  word-break: break-all;
}

.soft-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 21px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: 999px;
}

.protocol-chip {
  color: #0b6bcb;
  border-color: #d5e8ff;
  background: #eaf4ff;
}

.config-chip {
  color: #6d4bd8;
  border-color: #e3dcff;
  background: #f2efff;
}

.provider-cell__url {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
}

.url-dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #22c7a9;
}

.url-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.provider-cell__remark {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.remark-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 凭据单元格 */
.cred-cell {
  min-width: 0;
}

.cred-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: 999px;
}

.cred-pill.is-ok {
  color: #15803d;
  border-color: #c8f4d8;
  background: #ecfdf3;
}

.cred-pill.is-empty {
  color: #b45309;
  border-color: #fde9bd;
  background: #fffbeb;
}

.cred-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 5px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  letter-spacing: 0.03em;
}

/* 排序 */
.sort-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  padding: 2px 8px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  border-radius: 8px;
  background: var(--el-fill-color-light);
  font-variant-numeric: tabular-nums;
}

/* 状态 */
.status-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-text {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.status-text.is-on {
  color: #15803d;
}

.status-text.is-off {
  color: var(--el-text-color-secondary);
}

.time-text {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* 操作列 */
.op-cell {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
}

.op-cell :deep(.el-button) {
  padding: 4px 0;
  font-size: 12.5px;
  font-weight: 500;
}

.op-cell :deep(.el-button + .el-button) {
  margin-left: 10px;
}

/* 分页 */
.table-foot {
  display: flex;
  justify-content: flex-end;
  padding: 14px 2px 10px;
}

.table-foot :deep(.pagination-container) {
  width: 100%;
}

.table-foot :deep(.el-pagination) {
  float: none !important;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  row-gap: 8px;
}

html.dark .ai-table {
  --el-table-header-bg-color: #1a2434;
  --el-table-header-text-color: #a9bdd8;
  --el-table-row-hover-bg-color: #182231;
}

html.dark .list-error {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.14);
}

html.dark .list-error .el-icon {
  color: #fcd34d;
}

html.dark .provider-avatar {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: linear-gradient(145deg, rgba(37, 99, 235, 0.18) 0%, rgba(8, 145, 178, 0.14) 100%);
}

html.dark .protocol-chip {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(56, 132, 255, 0.14);
}

html.dark .config-chip {
  color: #c4b5fd;
  border-color: rgba(139, 92, 246, 0.3);
  background: rgba(124, 58, 237, 0.16);
}

html.dark .cred-pill.is-ok {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.26);
  background: rgba(22, 163, 74, 0.16);
}

html.dark .cred-pill.is-empty {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.16);
}

html.dark .status-text.is-on {
  color: #86efac;
}

html.dark .list-selected {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(56, 132, 255, 0.14);
}

@media (max-width: 900px) {
  .list-head {
    align-items: flex-start;
  }
}

@media (max-width: 640px) {
  .filter-panel,
  .list-panel {
    padding: 14px 12px 4px;
    border-radius: 16px;
  }

  .filter-form :deep(.el-form-item) {
    display: flex;
    width: 100%;
    margin-right: 0;
  }

  .filter-form :deep(.el-form-item__content) {
    flex: 1;
    min-width: 0;
  }

  .filter-form :deep(.el-input),
  .filter-form :deep(.el-select) {
    width: 100% !important;
  }

  .list-head__right {
    width: 100%;
    justify-content: space-between;
  }

  .op-cell :deep(.el-button + .el-button) {
    margin-left: 8px;
  }
}
</style>
