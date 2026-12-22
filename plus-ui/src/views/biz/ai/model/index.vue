<template>
  <div class="ai-page p-2">
    <!-- 顶部概览 -->
    <AiPageHero
      :icon="Cpu"
      eyebrow="模型目录 · Model"
      badge="能力与边界可配置"
      title="模型管理"
      description="定义可被客户端对话与智能体选用的对话模型，以及供向量化、重排序、图像生成场景使用的非对话模型；配置上游映射、能力标签、上下文边界与默认调用参数，并按场景管理各类模型的可选范围与默认模型。"
      :stats="heroStats"
    >
      <template #actions>
        <el-button v-hasPermi="['ai:model:edit']" class="hero-ghost-btn" :icon="Setting" @click="handleOpenScene">
          场景配置
        </el-button>
        <el-button v-hasPermi="['ai:model:add']" class="hero-primary-btn" type="primary" :icon="Plus" @click="handleAdd">
          新增模型
        </el-button>
      </template>
    </AiPageHero>

    <!-- 查询区 -->
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <section class="ai-panel filter-panel">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="filter-form" @submit.prevent>
            <el-form-item label="模型名称" prop="modelName">
              <el-input
                v-model="queryParams.modelName"
                placeholder="搜索模型名称"
                clearable
                :prefix-icon="Search"
                style="width: 180px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item label="模型编码" prop="modelCode">
              <el-input
                v-model="queryParams.modelCode"
                placeholder="如 deepseek-v3"
                clearable
                style="width: 170px"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
            <el-form-item label="供应商" prop="providerId">
              <el-select
                v-model="queryParams.providerId"
                placeholder="全部供应商"
                clearable
                filterable
                :loading="providersLoading"
                style="width: 190px"
              >
                <el-option
                  v-for="item in providers"
                  :key="item.providerId"
                  :label="item.status === '1' ? `${item.providerName}（未启用）` : item.providerName"
                  :value="item.providerId"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="模型类型" prop="modelType">
              <el-select v-model="queryParams.modelType" placeholder="全部类型" clearable style="width: 140px">
                <el-option v-for="dict in biz_ai_model_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 120px">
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
          <span class="list-title">模型列表</span>
          <span class="list-count">共 {{ total }} 个</span>
          <span v-if="selectedIds.length" class="list-selected">已选 {{ selectedIds.length }} 项</span>
        </div>
        <div class="list-head__right">
          <el-button
            v-hasPermi="['ai:model:remove']"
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
          <right-toolbar v-model:show-search="showSearch" @query-table="refreshAll" />
        </div>
      </div>

      <div v-if="loadError" class="list-error" role="alert">
        <el-icon :size="14"><WarningFilled /></el-icon>
        <span>模型列表加载失败，请检查网络或服务状态后重试。</span>
        <el-button link type="primary" size="small" :loading="loading" @click="getList">重新加载</el-button>
      </div>

      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="modelList"
        class="ai-table"
        row-key="modelId"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="46" align="center" />

        <!-- 模型名称 + 编码 + 上游映射 -->
        <el-table-column label="模型" min-width="270">
          <template #default="{ row }">
            <div class="model-cell">
              <span class="model-avatar" aria-hidden="true">
                <el-icon :size="18"><Cpu /></el-icon>
              </span>
              <div class="model-cell__body">
                <div class="model-cell__top">
                  <span class="model-name">{{ row.modelName }}</span>
                  <span class="type-chip" :class="typeToneClass(row.modelType)">{{ modelTypeLabel(row.modelType) }}</span>
                </div>
                <div class="model-cell__meta">
                  <span class="code-chip">{{ row.modelCode }}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span class="upstream" :title="`上游模型：${row.upstreamModel || '—'}`">上游 {{ row.upstreamModel || '—' }}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span>排序 {{ row.sortOrder ?? 0 }}</span>
                </div>
                <div v-if="row.description" class="model-desc" :title="row.description">{{ row.description }}</div>
              </div>
            </div>
          </template>
        </el-table-column>

        <!-- 供应商 + 供应商启用状态 -->
        <el-table-column label="供应商" min-width="146">
          <template #default="{ row }">
            <div class="provider-info">
              <div class="provider-info__name" :title="row.providerName">{{ row.providerName || '未知供应商' }}</div>
              <span v-if="row.providerStatus === '1'" class="provider-state is-warn">
                <el-icon :size="11"><WarningFilled /></el-icon>
                供应商未启用
              </span>
              <span v-else class="provider-state is-ok">
                <span class="provider-dot" aria-hidden="true"></span>
                供应商启用中
              </span>
            </div>
          </template>
        </el-table-column>

        <!-- 能力标签 -->
        <el-table-column label="能力" min-width="236">
          <template #default="{ row }">
            <span v-if="row.modelType !== 'CHAT'" class="type-chip" :class="typeToneClass(row.modelType)">
              {{ nonChatSceneLabel(row.modelType) }}
            </span>
            <ModelCapabilities v-else :flags="row" size="sm" />
          </template>
        </el-table-column>

        <!-- 参数摘要 -->
        <el-table-column label="参数摘要" min-width="220">
          <template #default="{ row }">
            <div class="param-summary" title="上下文窗口 / 最大输出 Token；温度、top_p、轮数留空时使用供应商默认值">
              <div class="param-tokens">
                <span class="token-chip">
                  <span class="token-label">上下文</span>
                  <span class="token-value">{{ formatInteger(row.contextWindow) }}</span>
                </span>
                <span class="token-chip">
                  <span class="token-label">输出</span>
                  <span class="token-value">{{ formatInteger(row.maxOutputTokens) }}</span>
                </span>
              </div>
              <div v-if="row.modelType === 'CHAT'" class="param-defaults">
                <span class="param-default"><span class="pd-label">温度</span>{{ formatDecimal(row.defaultTemperature, 2, '默认') }}</span>
                <span class="param-default"><span class="pd-label">top_p</span>{{ formatDecimal(row.defaultTopP, 3, '默认') }}</span>
                <span class="param-default"><span class="pd-label">轮数</span>{{ formatRounds(row.defaultContextRounds, '默认') }}</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <!-- 状态：模型自身状态 + 供应商状态共同决定是否可用 -->
        <el-table-column label="状态" width="188">
          <template #default="{ row }">
            <div class="status-block">
              <div class="status-cell">
                <el-switch
                  :model-value="row.status === '0'"
                  :loading="statusLoadingId === row.modelId"
                  :disabled="!!statusLoadingId && statusLoadingId !== row.modelId"
                  :aria-label="`切换模型${row.modelName}状态`"
                  @change="(val) => handleToggleStatus(row, Boolean(val))"
                />
                <span
                  class="status-text"
                  :class="row.status === '1' ? 'is-off' : row.providerStatus === '1' ? 'is-warn' : 'is-on'"
                >
                  {{ row.status === '1' ? statusLabel(row.status) : row.providerStatus === '1' ? '不可用' : '可用' }}
                </span>
              </div>
              <div v-if="row.status === '0' && row.providerStatus === '1'" class="status-hint">
                <el-icon :size="11"><WarningFilled /></el-icon>
                <span>供应商未启用，该模型当前不可用</span>
              </div>
            </div>
          </template>
        </el-table-column>

        <!-- 操作 -->
        <el-table-column label="操作" width="148" fixed="right" align="right">
          <template #default="{ row }">
            <div class="op-cell">
              <el-button v-hasPermi="['ai:model:edit']" link type="primary" :icon="EditPen" @click="handleEdit(row)">编辑</el-button>
              <el-button
                v-hasPermi="['ai:model:remove']"
                link
                type="danger"
                :icon="Delete"
                :loading="deleting && deletingId === row.modelId"
                :disabled="deleting && deletingId === row.modelId"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
            </div>
          </template>
        </el-table-column>

        <template #empty>
          <AiEmptyState
            :icon="Cpu"
            :tone="hasQueryFilter ? 'amber' : 'blue'"
            :title="hasQueryFilter ? '没有找到匹配的模型' : '还没有定义任何模型'"
            :description="
              hasQueryFilter
                ? '试试调整或清空筛选条件，再重新搜索。'
                : '新增一个模型并配置基础边界，然后在「场景配置」中把它加入对应的场景。'
            "
          >
            <el-button v-if="hasQueryFilter" :icon="RefreshRight" @click="resetQuery">清空筛选条件</el-button>
            <el-button v-else v-hasPermi="['ai:model:add']" type="primary" plain :icon="Plus" @click="handleAdd">新增模型</el-button>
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

    <!-- 新增 / 编辑模型 -->
    <model-form-dialog
      v-model="formDialogVisible"
      :model-id="editingModelId"
      :providers="providers"
      :providers-loading="providersLoading"
      @success="getList"
    />
    <!-- 场景配置抽屉 -->
    <scene-config-drawer v-model="sceneVisible" @saved="getList" />
  </div>
</template>

<script setup name="AiModel" lang="ts">
import {
  Cpu,
  Delete,
  EditPen,
  Plus,
  RefreshRight,
  Search,
  Setting,
  WarningFilled
} from '@element-plus/icons-vue';
import { changeModelStatus, delModel, listModel } from '@/api/biz/ai/model';
import type { AiModelProviderOption, AiModelQuery, AiModelVO } from '@/api/biz/ai/model/types';
import { listProvider } from '@/api/biz/ai/provider';
import AiEmptyState from '../components/AiEmptyState.vue';
import AiPageHero from '../components/AiPageHero.vue';
import ModelCapabilities from '../components/ModelCapabilities.vue';
import { formatDecimal, formatInteger, formatRounds, getDictLabel, isModelAvailable } from '../shared/format';
import ModelFormDialog from './components/ModelFormDialog.vue';
import SceneConfigDrawer from './components/SceneConfigDrawer.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_status, biz_ai_model_type, biz_ai_scene_code } = toRefs<any>(
  proxy?.useDict('biz_ai_status', 'biz_ai_model_type', 'biz_ai_scene_code')
);

/** 列表数据 */
const modelList = ref<AiModelVO[]>([]);
const loading = ref(true);
/** 列表加载失败标记：失败时清空列表并展示可重试的提示条 */
const loadError = ref(false);
const showSearch = ref(true);
const total = ref(0);
const tableRef = ref<ElTableInstance>();
const queryFormRef = ref<ElFormInstance>();

/** 查询条件（空串会被 tansParams 自动过滤，不参与请求） */
const queryParams = ref<AiModelQuery>({
  pageNum: 1,
  pageSize: 10,
  modelName: '',
  modelCode: '',
  providerId: '',
  modelType: '',
  status: ''
});

/** 多选选中的模型ID（字符串，禁止 Number） */
const selectedIds = ref<string[]>([]);

/** 行内状态切换 loading 的模型ID */
const statusLoadingId = ref<string | null>(null);

/** 删除 loading 与正在删除的行ID（空串表示批量删除） */
const deleting = ref(false);
const deletingId = ref<string | null>(null);

/** 新增/编辑弹窗 */
const formDialogVisible = ref(false);
const editingModelId = ref<string | null>(null);

/** 场景配置抽屉 */
const sceneVisible = ref(false);

/** 供应商下拉选项（筛选与模型表单共用；通过供应商列表接口分页拉全） */
const providers = ref<AiModelProviderOption[]>([]);
const providersLoading = ref(false);

/** 顶部概览统计：基于 total 与当前页真实数据，不使用虚假数据 */
const heroStats = computed(() => {
  const rows = modelList.value;
  const availableCount = rows.filter((row) => isModelAvailable(row)).length;
  const stoppedCount = rows.filter((row) => row.status === '1').length;
  const providerOffCount = rows.filter((row) => row.status === '0' && row.providerStatus === '1').length;
  const stats: Array<{ label: string; value: number; tone: 'blue' | 'teal' | 'amber' | 'rose' }> = [
    { label: '模型总数', value: total.value, tone: 'blue' },
    { label: '本页可用', value: availableCount, tone: 'teal' },
    { label: '本页已停用', value: stoppedCount, tone: 'amber' }
  ];
  // 仅当本页存在“模型启用但供应商未启用”的不可用模型时展示，避免堆叠无意义统计
  if (providerOffCount > 0) {
    stats.push({ label: '本页供应商未启用', value: providerOffCount, tone: 'rose' });
  }
  return stats;
});

/** 当前是否存在生效的筛选条件（用于空状态文案与操作） */
const hasQueryFilter = computed(() =>
  Boolean(
    (queryParams.value.modelName || '').trim() ||
      (queryParams.value.modelCode || '').trim() ||
      queryParams.value.providerId ||
      queryParams.value.modelType ||
      queryParams.value.status
  )
);

/** 字典翻译：模型类型 */
const modelTypeLabel = (value?: string) => getDictLabel(biz_ai_model_type.value, value, value || '—');

/** 非对话模型类型标签的视觉色系（CHAT 使用默认蓝色） */
const typeToneClass = (value?: string) => {
  if (!value || value === 'CHAT') return '';
  return `is-${value.toLowerCase()}`;
};

/** 非对话模型类型对应的能力场景编码 */
const MODEL_TYPE_SCENE_CODE: Record<string, string> = {
  EMBEDDING: 'embedding',
  RERANK: 'rerank',
  IMAGE: 'image'
};

/** 场景字典尚未加载时的名称兜底 */
const SCENE_LABEL_FALLBACK: Record<string, string> = {
  embedding: '向量化',
  rerank: '重排序',
  image: '图像生成'
};

/** 非对话模型可用于的场景名称（如“向量化场景”），用于列表能力列展示 */
const nonChatSceneLabel = (modelType?: string): string => {
  const sceneCode = modelType ? MODEL_TYPE_SCENE_CODE[modelType] : '';
  if (!sceneCode) return '非对话模型';
  return `${getDictLabel(biz_ai_scene_code.value, sceneCode, SCENE_LABEL_FALLBACK[sceneCode] || sceneCode)}场景`;
};

/** 字典翻译：状态（0启用 1停用） */
const statusLabel = (value?: string) =>
  getDictLabel(biz_ai_status.value, value, value === '0' ? '启用' : value === '1' ? '停用' : '—');

/** 拉取全部供应商作为下拉选项（供应商数量通常较少；循环分页避免被默认分页截断，最多 10 页） */
const loadProviders = async () => {
  if (providersLoading.value) return;
  providersLoading.value = true;
  try {
    const all: AiModelProviderOption[] = [];
    const pageSize = 200;
    for (let pageNum = 1; pageNum <= 10; pageNum += 1) {
      const res = await listProvider({ pageNum, pageSize });
      const rows = res.rows || [];
      all.push(
        ...rows.map((item) => ({
          providerId: String(item.providerId),
          providerName: item.providerName ?? '',
          protocol: item.protocol,
          status: item.status === null || item.status === undefined || item.status === '' ? '0' : String(item.status)
        }))
      );
      const totalCount = Number(res.total) || 0;
      if (all.length >= totalCount || rows.length < pageSize) break;
    }
    providers.value = all;
  } catch {
    // 供应商加载失败：错误提示由 request 拦截器统一展示；下拉选项置空，不影响模型列表展示
    providers.value = [];
  } finally {
    providersLoading.value = false;
  }
};

/** 供应商选项缺失时按需重试加载 */
const ensureProviders = () => {
  if (!providers.value.length && !providersLoading.value) {
    void loadProviders();
  }
};

/** 查询模型列表 */
const getList = async () => {
  loading.value = true;
  loadError.value = false;
  try {
    const res = await listModel(queryParams.value);
    const rows = res.rows || [];
    modelList.value = rows.map((item) => {
      const providerId = item.providerId === null || item.providerId === undefined ? '' : String(item.providerId);
      const provider = providers.value.find((entry) => entry.providerId === providerId);
      // providerStatus 由列表接口直接给出；若缺失则回退到供应商列表中的状态
      const providerStatus =
        item.providerStatus === null || item.providerStatus === undefined || item.providerStatus === ''
          ? provider?.status ?? '1'
          : String(item.providerStatus);
      return {
        ...item,
        modelId: String(item.modelId),
        providerId,
        providerStatus,
        status: item.status === null || item.status === undefined || item.status === '' ? '0' : String(item.status),
        supportsStream: Boolean(item.supportsStream),
        supportsTool: Boolean(item.supportsTool),
        supportsVision: Boolean(item.supportsVision),
        supportsReasoning: Boolean(item.supportsReasoning),
        supportsWebSearch: Boolean(item.supportsWebSearch)
      } as AiModelVO;
    });
    total.value = Number(res.total) || 0;
    // 当前页被删空时自动回退到最后一页，避免停留在空白页
    if (!modelList.value.length && total.value > 0 && queryParams.value.pageNum > 1) {
      queryParams.value.pageNum = Math.max(1, Math.ceil(total.value / queryParams.value.pageSize));
      await getList();
    }
  } catch {
    // 失败提示由 request 拦截器统一展示；清空列表与总数，避免残留上次数据
    loadError.value = true;
    modelList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

/** 刷新（刷新按钮 / 查询区右上角工具栏）：同时刷新模型列表与供应商下拉 */
const refreshAll = () => {
  void loadProviders();
  void getList();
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
  queryParams.value.modelName = '';
  queryParams.value.modelCode = '';
  queryParams.value.providerId = '';
  queryParams.value.modelType = '';
  queryParams.value.status = '';
  getList();
};

/** 多选变化 */
const handleSelectionChange = (selection: AiModelVO[]) => {
  selectedIds.value = selection.map((item) => String(item.modelId));
};

/** 新增模型 */
const handleAdd = () => {
  ensureProviders();
  editingModelId.value = null;
  formDialogVisible.value = true;
};

/** 编辑模型 */
const handleEdit = (row: AiModelVO) => {
  ensureProviders();
  editingModelId.value = String(row.modelId);
  formDialogVisible.value = true;
};

/** 打开场景配置抽屉（GET 接口同样要求 ai:model:edit 权限） */
const handleOpenScene = () => {
  sceneVisible.value = true;
};

/**
 * 启用 / 停用模型
 * 停用场景默认模型会被后端拒绝；模型启用但供应商未启用时仍不可用，前端明确提示
 */
const handleToggleStatus = async (row: AiModelVO, nextEnabled: boolean) => {
  if (statusLoadingId.value) return;
  const nextStatus = nextEnabled ? '0' : '1';
  let confirmText: string;
  if (nextEnabled) {
    confirmText =
      row.providerStatus === '1'
        ? `所属供应商「${row.providerName || '未知供应商'}」当前未启用，启用模型后该模型仍不可用，直到供应商启用。确认继续启用「${row.modelName}」吗？`
        : `确认启用模型「${row.modelName}」吗？启用后该模型可被已配置的场景选用，实际可用性还取决于所属供应商状态。`;
  } else {
    confirmText = `确认停用模型「${row.modelName}」吗？停用后使用该模型的场景将不可用；若其为某场景的默认模型，后端会拒绝停用，请先更换默认模型。`;
  }
  try {
    await proxy?.$modal.confirm(confirmText);
  } catch {
    return; // 用户取消，开关保持原状态
  }
  statusLoadingId.value = row.modelId;
  try {
    await changeModelStatus({ modelId: row.modelId, status: nextStatus });
    if (nextEnabled && row.providerStatus === '1') {
      proxy?.$modal.msgSuccess('模型已启用，但供应商未启用，当前仍不可用');
    } else {
      proxy?.$modal.msgSuccess(nextEnabled ? '模型已启用' : '模型已停用');
    }
    await getList();
  } catch {
    // 失败提示由 request 拦截器统一展示（如停用场景默认模型）；开关保持原状态
  } finally {
    statusLoadingId.value = null;
  }
};

/** 删除模型（单条 / 批量） */
const handleDelete = async (row?: AiModelVO) => {
  if (deleting.value) return;
  const targets = row ? [row] : modelList.value.filter((item) => selectedIds.value.includes(item.modelId));
  if (!targets.length) return;
  const label = row ? `模型「${row.modelName}」` : `选中的 ${targets.length} 个模型`;
  try {
    await proxy?.$modal.confirm(
      `确认删除${label}吗？删除后不可恢复；若模型仍被场景挂载或为场景默认模型，后端会拒绝删除，请先调整场景配置。`
    );
  } catch {
    return;
  }
  deleting.value = true;
  deletingId.value = row ? row.modelId : '';
  try {
    await delModel(targets.map((item) => item.modelId));
    proxy?.$modal.msgSuccess(row ? '删除成功' : `已删除 ${targets.length} 个模型`);
    tableRef.value?.clearSelection();
    selectedIds.value = [];
    // 当前页被删空且不是第一页时回退一页
    if (modelList.value.length === targets.length && queryParams.value.pageNum > 1) {
      queryParams.value.pageNum -= 1;
    }
    await getList();
  } catch {
    // 失败提示由 request 拦截器统一展示（如模型仍被场景引用）
  } finally {
    deleting.value = false;
    deletingId.value = null;
  }
};

onMounted(() => {
  void loadProviders();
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

.hero-ghost-btn {
  height: 42px;
  padding: 0 18px;
  font-weight: 600;
  color: #1d6fe0;
  border: 1px solid rgba(147, 197, 253, 0.8);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: 0 8px 18px -16px rgba(15, 42, 74, 0.45);
  backdrop-filter: blur(6px);
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;
}

.hero-ghost-btn:hover,
.hero-ghost-btn:focus {
  color: #1d6fe0;
  border-color: #93c5fd;
  background: #fff;
  transform: translateY(-1px);
}

.hero-ghost-btn:active {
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
  /* 覆盖全局 inline 表单的 68px 固定标签宽度，避免长标签换行 */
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

/* 模型单元格 */
.model-cell {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 0;
  padding-right: 8px;
}

.model-avatar {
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

.model-cell__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.model-cell__top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.model-name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-primary);
  word-break: break-word;
}

.type-chip {
  display: inline-flex;
  align-items: center;
  height: 21px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  color: #0b6bcb;
  border: 1px solid #d5e8ff;
  border-radius: 999px;
  background: #eaf4ff;
}

.type-chip.is-embedding {
  color: #0c857f;
  border-color: #c9f2ec;
  background: #e6faf7;
}

.type-chip.is-rerank {
  color: #6d4bd8;
  border-color: #e3dcff;
  background: #f2efff;
}

.type-chip.is-image {
  color: #b45309;
  border-color: #fde6b5;
  background: #fff7e6;
}

.model-cell__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.code-chip {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  font-size: 11px;
  line-height: 1;
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-light);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
}

.meta-sep {
  color: var(--el-text-color-placeholder);
}

.upstream {
  display: inline-block;
  max-width: 142px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}

.model-desc {
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 供应商单元格 */
.provider-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.provider-info__name {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.provider-state {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-start;
  height: 21px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: 999px;
}

.provider-state.is-ok {
  color: #15803d;
  border-color: #c8f4d8;
  background: #ecfdf3;
}

.provider-state.is-warn {
  color: #b45309;
  border-color: #fde9bd;
  background: #fffbeb;
}

.provider-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

/* 参数摘要 */
.param-summary {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.param-tokens {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.token-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 23px;
  padding: 0 8px;
  font-size: 11.5px;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.token-label {
  color: var(--el-text-color-secondary);
}

.token-value {
  font-weight: 600;
  color: var(--el-text-color-primary);
  font-variant-numeric: tabular-nums;
}

.param-defaults {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px 9px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--el-text-color-regular);
  font-variant-numeric: tabular-nums;
}

.param-default {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}

.pd-label {
  color: var(--el-text-color-secondary);
}

/* 状态列 */
.status-block {
  min-width: 0;
}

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

.status-text.is-warn {
  color: #b45309;
}

.status-hint {
  display: flex;
  align-items: flex-start;
  gap: 3px;
  margin-top: 4px;
  font-size: 10.5px;
  line-height: 1.5;
  color: #b45309;
}

.status-hint .el-icon {
  flex: none;
  margin-top: 1px;
}

/* 操作列 */
.op-cell {
  display: flex;
  align-items: center;
  justify-content: flex-end;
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

html.dark .hero-ghost-btn {
  color: #9cc9ff;
  border-color: rgba(125, 211, 252, 0.25);
  background: rgba(15, 31, 50, 0.66);
}

html.dark .hero-ghost-btn:hover,
html.dark .hero-ghost-btn:focus {
  color: #bfe0ff;
  border-color: rgba(125, 211, 252, 0.45);
  background: rgba(20, 40, 64, 0.9);
}

html.dark .model-avatar {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: linear-gradient(145deg, rgba(37, 99, 235, 0.18) 0%, rgba(8, 145, 178, 0.14) 100%);
}

html.dark .type-chip {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(56, 132, 255, 0.14);
}

html.dark .provider-state.is-ok {
  color: #86efac;
  border-color: rgba(74, 222, 128, 0.26);
  background: rgba(22, 163, 74, 0.16);
}

html.dark .provider-state.is-warn {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.16);
}

html.dark .status-text.is-on {
  color: #86efac;
}

html.dark .status-text.is-warn {
  color: #fcd34d;
}

html.dark .status-hint {
  color: #fcd34d;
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
