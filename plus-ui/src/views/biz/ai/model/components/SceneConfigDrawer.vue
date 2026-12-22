<template>
  <el-drawer
    v-model="visible"
    size="min(790px, 96vw)"
    append-to-body
    :close-on-click-modal="false"
    :before-close="handleBeforeClose"
    class="scene-drawer"
  >
    <template #header>
      <AiDialogHead :icon="Setting" title="场景配置" subtitle="按使用场景选择可用模型范围与默认模型，保存后立即生效" tone="teal" />
    </template>

    <div class="scene-body">
      <!-- 场景切换 tabs -->
      <div class="scene-tabs" role="tablist" aria-label="场景切换">
        <button
          v-for="code in SCENE_CODES"
          :key="code"
          type="button"
          role="tab"
          class="scene-tab"
          :class="{ 'is-active': activeScene === code }"
          :aria-selected="activeScene === code"
          :aria-controls="`scene-panel-${code}`"
          @click="handleTabClick(code)"
        >
          <span class="scene-tab__icon" aria-hidden="true">
            <el-icon :size="16"><component :is="SCENE_META[code].icon" /></el-icon>
          </span>
          <span class="scene-tab__label">{{ sceneLabel(code) }}</span>
          <span class="scene-tab__count" :class="{ 'is-pending': !sceneStates[code].loaded }">
            {{ sceneStates[code].loaded ? sceneStates[code].items.length : '·' }}
          </span>
          <span v-if="isDirty(code)" class="scene-tab__dot" title="有未保存的更改" aria-label="有未保存的更改"></span>
        </button>
      </div>

      <div :id="`scene-panel-${activeScene}`" class="scene-panel" role="tabpanel" :aria-label="sceneLabel(activeScene)">
        <!-- 首次加载失败 -->
        <div v-if="!currentState.loaded" class="scene-placeholder">
          <div v-if="currentState.loadError" class="scene-error">
            <AiEmptyState
              :icon="WarningFilled"
              tone="amber"
              title="场景配置加载失败"
              description="网络异常或服务暂不可用，请检查后重试。"
            >
              <el-button type="primary" plain :icon="RefreshRight" :loading="currentState.loading" @click="handleRetry">重新加载</el-button>
            </AiEmptyState>
          </div>
          <div v-else v-loading="true" element-loading-text="正在加载场景配置..." class="scene-skeleton"></div>
        </div>

        <template v-else>
          <div class="scene-desc">
            <el-icon :size="14"><InfoFilled /></el-icon>
            <span>{{ currentMeta.description }}</span>
          </div>

          <!-- 保存后刷新失败：保留当前内容并允许重试 -->
          <div v-if="currentState.loadError" class="scene-inline-warn">
            <el-icon :size="13"><WarningFilled /></el-icon>
            <span>刷新场景配置失败，当前展示的是上次保存的内容。</span>
            <el-button
              link
              type="primary"
              size="small"
              :loading="currentState.loading"
              :disabled="currentState.saving || currentState.loading"
              @click="handleRetry"
            >
              重试
            </el-button>
          </div>

          <!-- 默认模型无效提示 -->
          <div v-if="defaultWarning" class="scene-alert" role="alert">
            <el-icon :size="15"><WarningFilled /></el-icon>
            <div>
              <div class="scene-alert__title">默认模型需要调整</div>
              <div class="scene-alert__desc">{{ defaultWarning }}。保存前请选择一个可用的默认模型，或将不可用模型移出场景。</div>
            </div>
          </div>

          <!-- 添加可用模型 -->
          <div class="scene-add">
            <div class="scene-add__head">
              <h4 class="scene-block-title">添加可用模型</h4>
              <p class="scene-block-hint">仅展示已启用且供应商已启用的{{ currentSceneTypeLabel }}；已选模型不会重复出现。</p>
            </div>
            <div class="scene-add__controls">
              <div class="scene-add__select">
                <el-select
                  v-model="currentState.pendingAddId"
                  filterable
                  clearable
                  :disabled="currentState.saving || currentState.loading || !addableModels.length"
                  :placeholder="addableModels.length ? '搜索并选择要加入当前场景的模型' : '暂无可添加的可用模型'"
                  style="width: 100%"
                >
                  <el-option
                    v-for="model in addableModels"
                    :key="model.modelId"
                    :label="`${model.modelName}（${model.modelCode}）`"
                    :value="model.modelId"
                  >
                    <div class="add-option">
                      <span class="add-option__name">{{ model.modelName }}</span>
                      <span class="add-option__code">{{ model.modelCode }}</span>
                      <span class="add-option__provider">{{ model.providerName }}</span>
                    </div>
                  </el-option>
                </el-select>
              </div>
              <el-button
                class="scene-add__btn"
                type="primary"
                :icon="Plus"
                :disabled="currentState.saving || currentState.loading || !currentState.pendingAddId"
                @click="handleAddModel"
              >
                添加到场景
              </el-button>
            </div>
            <div v-if="!addableModels.length" class="scene-add__none">
              <el-icon :size="13"><InfoFilled /></el-icon>
              <span>{{ addableEmptyText }}</span>
            </div>
          </div>

          <!-- 已选模型 -->
          <div class="scene-list-head">
            <div>
              <h4 class="scene-block-title">
                已选模型
                <span class="count-badge">{{ currentState.items.length }}</span>
              </h4>
              <p class="scene-block-hint">列表顺序即展示顺序；单选标记默认模型，默认模型必须处于可用状态。</p>
            </div>
            <span v-if="currentState.items.length" class="order-hint">
              <el-icon :size="12"><InfoFilled /></el-icon>
              可用上下箭头调整顺序
            </span>
          </div>

          <!-- 空状态 -->
          <div v-if="!currentState.items.length" class="scene-empty">
            <AiEmptyState
              :icon="currentMeta.icon"
              :tone="currentMeta.tone"
              :title="`还没有为「${sceneLabel(activeScene)}」配置模型`"
              description="从上方选择可用模型并点击「添加到场景」。首个加入的模型会自动设为默认，保存后生效。"
            ></AiEmptyState>
          </div>

          <!-- 已选模型列表 -->
          <div v-else class="scene-list">
            <div
              v-for="(item, index) in currentState.items"
              :key="item.modelId"
              class="scene-item"
              :class="{
                'is-unavailable': !isModelAvailable(item),
                'is-default': currentState.defaultModelId === item.modelId
              }"
            >
              <div class="scene-item__index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</div>

              <div class="scene-item__main">
                <div class="scene-item__top">
                  <span class="scene-item__name">{{ item.modelName }}</span>
                  <span class="scene-item__code">{{ item.modelCode }}</span>
                  <span v-if="currentState.defaultModelId === item.modelId" class="scene-badge scene-badge--default">
                    <el-icon :size="11"><StarFilled /></el-icon>
                    默认
                  </span>
                  <span v-if="!isModelAvailable(item)" class="scene-badge scene-badge--warn">
                    <el-icon :size="11"><WarningFilled /></el-icon>
                    不可用
                  </span>
                </div>

                <div class="scene-item__meta">
                  <span class="meta-item">
                    <el-icon :size="12"><Connection /></el-icon>
                    {{ item.providerName || '未知供应商' }}
                  </span>
                  <span class="meta-dot" aria-hidden="true"></span>
                  <span class="meta-item">上下文 {{ formatInteger(item.contextWindow) }}</span>
                  <span class="meta-dot" aria-hidden="true"></span>
                  <span class="meta-item">输出 {{ formatInteger(item.maxOutputTokens) }}</span>
                </div>

                <span v-if="item.modelType !== 'CHAT'" class="scene-badge scene-badge--type">
                  {{ modelTypeLabel(item.modelType) }}
                </span>
                <ModelCapabilities v-else :flags="item" size="sm" />

                <div v-if="!isModelAvailable(item)" class="scene-item__reason">
                  <el-icon :size="12"><WarningFilled /></el-icon>
                  <span>{{ item.status === '1' ? '模型已停用' : '供应商未启用' }}，不可设为默认模型；可保留在场景中或移出。</span>
                </div>
              </div>

              <div class="scene-item__side">
                <el-radio
                  :model-value="currentState.defaultModelId"
                  :value="item.modelId"
                  :disabled="currentState.saving || currentState.loading || !isModelAvailable(item)"
                  name="scene-default-model"
                  class="scene-radio"
                  @change="handleSetDefault(item.modelId)"
                >
                  {{ currentState.defaultModelId === item.modelId ? '默认模型' : '设为默认' }}
                </el-radio>
              </div>

              <div class="scene-item__ops">
                <el-tooltip content="上移" placement="top" :disabled="index === 0">
                  <span class="op-wrap">
                    <el-button
                      circle
                      size="small"
                      :icon="ArrowUp"
                      :disabled="currentState.saving || currentState.loading || index === 0"
                      :aria-label="`上移 ${item.modelName}`"
                      @click="moveItem(index, -1)"
                    />
                  </span>
                </el-tooltip>
                <el-tooltip content="下移" placement="top" :disabled="index === currentState.items.length - 1">
                  <span class="op-wrap">
                    <el-button
                      circle
                      size="small"
                      :icon="ArrowDown"
                      :disabled="currentState.saving || currentState.loading || index === currentState.items.length - 1"
                      :aria-label="`下移 ${item.modelName}`"
                      @click="moveItem(index, 1)"
                    />
                  </span>
                </el-tooltip>
                <el-tooltip content="移出场景" placement="top">
                  <span class="op-wrap">
                    <el-button
                      circle
                      size="small"
                      type="danger"
                      plain
                      :icon="Delete"
                      :disabled="currentState.saving || currentState.loading"
                      :aria-label="`移出 ${item.modelName}`"
                      @click="handleRemove(index)"
                    />
                  </span>
                </el-tooltip>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <template #footer>
      <div class="scene-footer">
        <div class="scene-footer__hint">
          <template v-if="currentState.saving">
            <el-icon class="is-loading" :size="13"><Loading /></el-icon>
            <span>正在保存当前场景配置…</span>
          </template>
          <template v-else-if="isDirty(activeScene)">
            <span class="dirty-dot" aria-hidden="true"></span>
            <span>当前场景有未保存的更改</span>
          </template>
          <template v-else>
            <el-icon :size="13"><InfoFilled /></el-icon>
            <span>调整顺序与默认模型后保存；保存将整体替换当前场景配置。</span>
          </template>
        </div>
        <div class="scene-footer__actions">
          <el-button
            :icon="RefreshLeft"
            :disabled="!isDirty(activeScene) || currentState.saving || currentState.loading || !currentState.loaded"
            @click="handleResetCurrent"
          >
            重置当前场景
          </el-button>
          <el-button :disabled="currentState.saving" @click="requestClose()">取消</el-button>
          <el-button
            type="primary"
            :icon="Check"
            :loading="currentState.saving"
            :disabled="currentState.loading || !currentState.loaded"
            @click="handleSave"
          >
            保存当前场景
          </el-button>
        </div>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import {
  ArrowDown,
  ArrowUp,
  ChatDotRound,
  Check,
  Collection,
  Connection,
  Delete,
  InfoFilled,
  Loading,
  MagicStick,
  Picture,
  Plus,
  RefreshLeft,
  RefreshRight,
  Setting,
  Sort,
  StarFilled,
  WarningFilled
} from '@element-plus/icons-vue';
import { getModelScene, updateModelScene } from '@/api/biz/ai/model';
import type { AiSceneCode, AiSceneModelVO, AiSceneSaveForm } from '@/api/biz/ai/model/types';
import AiDialogHead from '../../components/AiDialogHead.vue';
import AiEmptyState from '../../components/AiEmptyState.vue';
import ModelCapabilities from '../../components/ModelCapabilities.vue';
import { formatInteger, getDictLabel, isModelAvailable } from '../../shared/format';

const props = defineProps<{
  /** 抽屉显隐 */
  modelValue: boolean;
}>();

const emit = defineEmits<{
  /** 更新抽屉显隐 */
  (e: 'update:modelValue', value: boolean): void;
  /** 场景配置保存成功（父页面刷新模型列表） */
  (e: 'saved'): void;
}>();

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { biz_ai_scene_code, biz_ai_model_type } = toRefs<any>(proxy?.useDict('biz_ai_scene_code', 'biz_ai_model_type'));

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
});

/** 场景编码：与后端 AiSceneCode 枚举保持一致，顺序即 tab 顺序 */
const SCENE_CODES: AiSceneCode[] = ['client_chat', 'agent', 'embedding', 'rerank', 'image'];

/** 字典缺失时的兜底名称（仅用于展示，不用于选项） */
const SCENE_FALLBACK_LABEL: Record<AiSceneCode, string> = {
  client_chat: '客户端对话',
  agent: '智能体',
  embedding: '向量化',
  rerank: '重排序',
  image: '图像生成'
};

/** 模型类型字典缺失时的兜底名称 */
const MODEL_TYPE_FALLBACK_LABEL: Record<string, string> = {
  CHAT: '对话模型',
  EMBEDDING: '向量模型',
  RERANK: '排序模型',
  IMAGE: '图像模型'
};

/** 场景视觉元信息与允许挂载的模型类型 */
const SCENE_META: Record<
  AiSceneCode,
  { icon: Component; description: string; tone: 'blue' | 'teal' | 'amber'; modelType: string }
> = {
  client_chat: {
    icon: ChatDotRound,
    tone: 'blue',
    modelType: 'CHAT',
    description: '客户端对话框可选的模型范围与默认模型；未配置模型时，客户端对话框将无法选择模型。'
  },
  agent: {
    icon: MagicStick,
    tone: 'teal',
    modelType: 'CHAT',
    description: '智能体可引用的模型范围与默认模型；智能体未单独指定模型时，会回退到该场景的默认模型。'
  },
  embedding: {
    icon: Collection,
    tone: 'teal',
    modelType: 'EMBEDDING',
    description: '知识库 / RAG 向量化使用的模型范围与默认模型；仅接受已启用且供应商已启用的向量模型（EMBEDDING）。'
  },
  rerank: {
    icon: Sort,
    tone: 'amber',
    modelType: 'RERANK',
    description: '检索结果重排序使用的模型范围与默认模型；仅接受已启用且供应商已启用的排序模型（RERANK）。'
  },
  image: {
    icon: Picture,
    tone: 'amber',
    modelType: 'IMAGE',
    description: '图像生成 / 图像编辑使用的模型范围与默认模型；仅接受已启用且供应商已启用的图像模型（IMAGE）。'
  }
};

/** 单个场景在前端的编辑状态（切换 tab 时各自保留，互不影响） */
interface SceneState {
  /** 是否已成功加载过 */
  loaded: boolean;
  /** 是否正在加载/刷新 */
  loading: boolean;
  /** 是否正在保存 */
  saving: boolean;
  /** 最近一次加载/刷新是否失败 */
  loadError: boolean;
  /** 当前默认模型ID */
  defaultModelId: string | null;
  /** 当前已选模型（数组顺序即展示顺序） */
  items: AiSceneModelVO[];
  /** 后端返回的可添加模型（未挂载该场景的可用模型） */
  availableModels: AiSceneModelVO[];
  /** 下拉框中待添加的模型ID */
  pendingAddId: string;
  /** 最近一次加载/保存时的配置快照，用于判断未保存更改 */
  snapshot: string;
}

const createSceneState = (): SceneState => ({
  loaded: false,
  loading: false,
  saving: false,
  loadError: false,
  defaultModelId: null,
  items: [],
  availableModels: [],
  pendingAddId: '',
  snapshot: ''
});

/** 为全部场景创建初始编辑状态 */
const createSceneStates = (): Record<AiSceneCode, SceneState> => {
  const states = {} as Record<AiSceneCode, SceneState>;
  SCENE_CODES.forEach((code) => {
    states[code] = createSceneState();
  });
  return states;
};

/** 为全部场景创建加载请求序号 */
const createLoadTokens = (): Record<AiSceneCode, number> => {
  const tokens = {} as Record<AiSceneCode, number>;
  SCENE_CODES.forEach((code) => {
    tokens[code] = 0;
  });
  return tokens;
};

/** 全部场景的本地编辑状态（切换 tab 时各自保留） */
const sceneStates = reactive<Record<AiSceneCode, SceneState>>(createSceneStates());

/** 加载请求序号：用于丢弃关闭/重开弹窗或切换 tab 后返回的过期响应 */
const loadTokens: Record<AiSceneCode, number> = createLoadTokens();

const activeScene = ref<AiSceneCode>('client_chat');

/** 当前场景的编辑状态 */
const currentState = computed<SceneState>(() => sceneStates[activeScene.value]);

/** 当前场景的视觉元信息 */
const currentMeta = computed(() => SCENE_META[activeScene.value]);

/** 场景名称：优先使用字典 biz_ai_scene_code */
const sceneLabel = (code: AiSceneCode): string => getDictLabel(biz_ai_scene_code.value, code, SCENE_FALLBACK_LABEL[code]);

/** 模型类型名称：优先使用字典 biz_ai_model_type */
const modelTypeLabel = (code?: string): string =>
  getDictLabel(biz_ai_model_type.value, code, (code && MODEL_TYPE_FALLBACK_LABEL[code]) || code || '—');

/** 当前场景允许挂载的模型类型名称（如 对话模型 / 向量模型） */
const currentSceneTypeLabel = computed(() => modelTypeLabel(currentMeta.value.modelType));

/** 按模型ID顺序生成配置快照（仅顺序、成员与默认项影响是否 dirty） */
const buildSnapshotFromIds = (modelIds: string[], defaultModelId: string | null): string =>
  JSON.stringify({ defaultModelId: defaultModelId || null, modelIds });

/** 由当前已选模型生成配置快照 */
const buildSnapshot = (items: AiSceneModelVO[], defaultModelId: string | null): string =>
  buildSnapshotFromIds(
    items.map((item) => item.modelId),
    defaultModelId
  );

/** 某个场景是否存在未保存更改 */
const isDirty = (code: AiSceneCode): boolean => {
  const state = sceneStates[code];
  return state.loaded && buildSnapshot(state.items, state.defaultModelId) !== state.snapshot;
};

/** 是否存在任一场景的未保存更改 */
const anyDirty = computed(() => SCENE_CODES.some((code) => isDirty(code)));

/** 规范化场景模型项：ID 一律字符串，能力/状态字段做布尔与字符串兜底 */
const normalizeSceneItem = (item: AiSceneModelVO): AiSceneModelVO => ({
  ...item,
  modelId: String(item.modelId),
  providerId: item.providerId === null || item.providerId === undefined ? '' : String(item.providerId),
  providerName: item.providerName ?? '',
  status: item.status === null || item.status === undefined || item.status === '' ? '0' : String(item.status),
  providerStatus:
    item.providerStatus === null || item.providerStatus === undefined || item.providerStatus === ''
      ? '1'
      : String(item.providerStatus),
  supportsStream: Boolean(item.supportsStream),
  supportsTool: Boolean(item.supportsTool),
  supportsVision: Boolean(item.supportsVision),
  supportsReasoning: Boolean(item.supportsReasoning),
  supportsWebSearch: Boolean(item.supportsWebSearch),
  isDefault: Boolean(item.isDefault)
});

/** 当前场景可添加的模型：排除已选与重复项（后端 availableModels 已排除已选，这里再兜底一次） */
const addableModels = computed<AiSceneModelVO[]>(() => {
  const state = currentState.value;
  const selected = new Set(state.items.map((item) => item.modelId));
  const seen = new Set<string>();
  return state.availableModels.filter((model) => {
    if (selected.has(model.modelId) || seen.has(model.modelId)) return false;
    seen.add(model.modelId);
    return true;
  });
});

/** 可添加下拉为空时的说明：区分“没有可用模型”与“都已加入当前场景” */
const addableEmptyText = computed(() => {
  const state = currentState.value;
  const typeLabel = currentSceneTypeLabel.value;
  if (!state.availableModels.length) {
    return `暂无可添加的可用${typeLabel}：请确认已有启用的${typeLabel}，且其所属供应商已启用`;
  }
  return `所有可用的${typeLabel}都已加入当前场景`;
});

/** 当前默认模型项 */
const defaultItem = computed<AiSceneModelVO | null>(() => {
  const state = currentState.value;
  if (!state.defaultModelId) return null;
  return state.items.find((item) => item.modelId === state.defaultModelId) || null;
});

/** 默认模型是否需要调整（未选 / 不在列表 / 已不可用）——保存前会校验并阻止 */
const defaultWarning = computed(() => {
  const state = currentState.value;
  if (!state.loaded || !state.items.length) return '';
  if (!state.defaultModelId) return '尚未选择默认模型';
  const item = defaultItem.value;
  if (!item) return '默认模型不在当前已选列表中，请重新选择';
  if (!isModelAvailable(item)) return '当前默认模型不可用（模型已停用或供应商未启用），请重新选择默认模型或将其移出场景';
  return '';
});

/** 重新加载指定场景配置（GET /ai/model/scene/{sceneCode}） */
const loadScene = async (code: AiSceneCode) => {
  const state = sceneStates[code];
  const token = ++loadTokens[code];
  state.loading = true;
  state.loadError = false;
  try {
    const res = await getModelScene(code);
    if (token !== loadTokens[code]) return; // 已被更新的请求/关闭操作取代
    const data = res.data;
    const items = (data?.items || []).map(normalizeSceneItem);
    const availableModels = (data?.availableModels || []).map(normalizeSceneItem);
    let defaultId: string | null =
      data?.defaultModelId === null || data?.defaultModelId === undefined || data?.defaultModelId === ''
        ? null
        : String(data.defaultModelId);
    // 兜底：defaultModelId 缺失时从 items 的 isDefault 标记回填
    if (!defaultId) {
      const flagged = items.find((item) => item.isDefault);
      if (flagged) defaultId = flagged.modelId;
    }
    // 默认模型必须在已选列表中；若后端数据不一致则置空，让用户重新选择
    if (defaultId && !items.some((item) => item.modelId === defaultId)) {
      defaultId = null;
    }
    state.items = items;
    state.availableModels = availableModels;
    state.defaultModelId = defaultId;
    state.pendingAddId = '';
    state.snapshot = buildSnapshot(items, defaultId);
    state.loaded = true;
  } catch {
    if (token !== loadTokens[code]) return;
    // 首次加载失败：loaded 保持 false 以展示错误态；保存后刷新失败：保留现有内容并展示轻提示
    state.loadError = true;
  } finally {
    if (token === loadTokens[code]) state.loading = false;
  }
};

/** 重置全部场景的本地状态，并让在途请求失效（关闭后重新打开应拉取最新配置） */
const resetAllStates = () => {
  SCENE_CODES.forEach((code) => {
    loadTokens[code] += 1;
    sceneStates[code] = createSceneState();
  });
};

watch(
  () => props.modelValue,
  (open: boolean) => {
    if (!open) return;
    resetAllStates();
    activeScene.value = 'client_chat';
    void loadScene('client_chat');
  },
  { immediate: true }
);

/** 切换场景 tab：首次进入某个场景时按需加载，已加载的场景保留本地编辑状态 */
const handleTabClick = (code: AiSceneCode) => {
  if (code === activeScene.value || currentState.value.saving) return;
  activeScene.value = code;
  if (!sceneStates[code].loaded && !sceneStates[code].loading) {
    void loadScene(code);
  }
};

/** 重试加载当前场景；已有未保存编辑时先确认，避免重新加载静默覆盖 */
const handleRetry = async () => {
  const code = activeScene.value;
  const state = sceneStates[code];
  if (state.loading || state.saving) return;
  if (isDirty(code)) {
    try {
      await proxy?.$modal.confirm(`重新加载将放弃「${sceneLabel(code)}」的未保存更改，是否继续？`);
    } catch {
      return; // 取消
    }
  }
  await loadScene(code);
};

/** 添加模型到当前场景（首个模型自动设为默认） */
const handleAddModel = () => {
  const state = currentState.value;
  // 保存中或加载中禁止改动：提交内容已冻结、加载结果会覆盖本地状态，界面必须保持一致
  if (state.saving || state.loading) return;
  const modelId = state.pendingAddId;
  if (!modelId) {
    proxy?.$modal.msgWarning('请先选择要添加的模型');
    return;
  }
  const model = state.availableModels.find((item) => item.modelId === modelId);
  if (!model) {
    state.pendingAddId = '';
    return;
  }
  if (state.items.some((item) => item.modelId === modelId)) {
    state.pendingAddId = '';
    return;
  }
  state.items.push({ ...model, isDefault: false });
  // 首个模型自动设为默认，避免非空列表缺少默认模型
  if (state.items.length === 1) {
    state.defaultModelId = model.modelId;
  }
  state.pendingAddId = '';
};

/**
 * 从当前场景移出模型
 * - 保存中禁止操作
 * - 若移出的是默认模型则清空默认选择，保存前需重新指定
 * - 后端 availableModels 只返回尚未挂载的可用模型，因此“仍可用”的已移除模型要放回候选池，
 *   否则不关闭抽屉就无法重新加入；已停用 / 供应商未启用的模型不放回（不可再添加）
 */
const handleRemove = (index: number) => {
  const state = currentState.value;
  if (state.saving || state.loading) return;
  const removed = state.items.splice(index, 1)[0];
  if (!removed) return;
  if (state.defaultModelId === removed.modelId) {
    state.defaultModelId = null;
  }
  if (isModelAvailable(removed) && !state.availableModels.some((item) => item.modelId === removed.modelId)) {
    // 放回可添加候选池（去重）；使用副本并清除默认标记，等待用户重新添加
    state.availableModels = [...state.availableModels, { ...removed, isDefault: false }];
  }
};

/** 上移 / 下移模型（delta: -1 上移，1 下移） */
const moveItem = (index: number, delta: -1 | 1) => {
  const state = currentState.value;
  if (state.saving || state.loading) return;
  const list = state.items;
  const target = index + delta;
  if (target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
};

/** 设为默认模型：禁用 / 供应商未启用的模型不可设为默认 */
const handleSetDefault = (modelId: string) => {
  const state = currentState.value;
  if (state.saving || state.loading) return;
  const item = state.items.find((entry) => entry.modelId === modelId);
  if (!item || !isModelAvailable(item)) return;
  state.defaultModelId = modelId;
};

/** 重置当前场景：放弃未保存更改并重新拉取配置 */
const handleResetCurrent = async () => {
  const code = activeScene.value;
  const state = sceneStates[code];
  if (state.loading || state.saving || !isDirty(code)) return;
  try {
    await proxy?.$modal.confirm(`确认放弃「${sceneLabel(code)}」的未保存更改，并恢复为上次保存的配置吗？`);
  } catch {
    return; // 取消
  }
  await loadScene(code);
};

/** 保存当前场景：PUT /ai/model/scene/{sceneCode}，成功后按契约重新 GET 刷新配置 */
const handleSave = async () => {
  const code = activeScene.value;
  const state = sceneStates[code];
  if (state.loading || state.saving || !state.loaded) return;

  // 冻结本次提交内容：PUT 期间界面操作已禁用；校验、payload 与“已保存”快照都基于这份冻结值
  const payloadModelIds = state.items.map((item) => item.modelId);
  if (payloadModelIds.length) {
    if (!state.defaultModelId) {
      proxy?.$modal.msgWarning('请先为当前场景选择一个默认模型');
      return;
    }
    const currentDefault = state.items.find((item) => item.modelId === state.defaultModelId);
    if (!currentDefault) {
      proxy?.$modal.msgWarning('默认模型不在当前已选列表中，请重新选择默认模型');
      return;
    }
    if (!isModelAvailable(currentDefault)) {
      proxy?.$modal.msgWarning('默认模型当前不可用，请选择其他可用模型作为默认');
      return;
    }
  }

  const payloadDefaultModelId = payloadModelIds.length ? state.defaultModelId : null;
  const payload: AiSceneSaveForm = {
    defaultModelId: payloadDefaultModelId,
    modelIds: payloadModelIds
  };
  // 以冻结 payload 计算“已保存”快照，不使用保存完成时的实时状态
  const payloadSnapshot = buildSnapshotFromIds(payload.modelIds, payload.defaultModelId);

  state.saving = true;
  try {
    await updateModelScene(code, payload);
    // 记录本次保存的是 payload 对应的配置；即便后续刷新失败，也不把已保存内容误判为未保存更改
    state.snapshot = payloadSnapshot;
    emit('saved');
    // 防御：正常 UI 已在保存中禁用操作；若保存期间本地状态仍发生变化，保持 dirty，不静默覆盖新改动
    if (buildSnapshot(state.items, state.defaultModelId) !== payloadSnapshot) {
      proxy?.$modal.msgWarning('保存期间当前场景有新的更改，已保存的是提交时的配置，请再次保存以保留最新调整');
      return;
    }
    proxy?.$modal.msgSuccess(`「${sceneLabel(code)}」场景配置已保存`);
    // 保存成功刷新配置（服务端可能重排或返回最新可用模型列表）
    await loadScene(code);
  } catch {
    // 失败提示由 request 拦截器统一展示（如默认模型不可用、场景项不合法）；保留当前编辑状态便于修正后重试
  } finally {
    state.saving = false;
  }
};

/** 请求关闭：存在未保存更改时二次确认；保存中不允许关闭 */
const requestClose = async (done?: () => void) => {
  if (currentState.value.saving) {
    proxy?.$modal.msgWarning('正在保存当前场景配置，请稍候再关闭');
    return;
  }
  if (anyDirty.value) {
    try {
      await proxy?.$modal.confirm('场景配置有尚未保存的更改，确定放弃并关闭吗？');
    } catch {
      return; // 取消关闭
    }
  }
  if (done) {
    done();
  } else {
    visible.value = false;
  }
};

/** 抽屉关闭前拦截（点击 X / 遮罩 / Esc 时触发） */
const handleBeforeClose = (done: () => void) => {
  void requestClose(done);
};
</script>

<style lang="scss" scoped>
.scene-body {
  padding-bottom: 6px;
}

/* 场景 tabs */
.scene-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 5px;
  margin-bottom: 12px;
  border: 1px solid var(--el-border-color-extra-light);
  border-radius: 14px;
  background: var(--el-fill-color-light);
}

.scene-tab {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 42px;
  padding: 0 12px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-regular);
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 11px;
  background: transparent;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.scene-tab:hover {
  color: #1d6fe0;
}

.scene-tab:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 1px;
}

.scene-tab.is-active {
  color: #1d6fe0;
  border-color: rgba(147, 197, 253, 0.55);
  background: var(--el-bg-color);
  box-shadow: 0 8px 18px -16px rgba(37, 99, 235, 0.5);
}

.scene-tab:nth-child(2).is-active {
  color: #6d4bd8;
  border-color: rgba(196, 181, 253, 0.65);
}

.scene-tab:nth-child(3).is-active {
  color: #0c857f;
  border-color: rgba(94, 234, 212, 0.65);
}

.scene-tab:nth-child(4).is-active {
  color: #b45309;
  border-color: rgba(253, 230, 138, 0.85);
}

.scene-tab:nth-child(5).is-active {
  color: #be123c;
  border-color: rgba(251, 113, 133, 0.55);
}

.scene-tab__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  color: #2f86ff;
  border-radius: 8px;
  background: rgba(47, 134, 255, 0.1);
  transition:
    color 0.18s ease,
    background 0.18s ease;
}

.scene-tab:nth-child(2) .scene-tab__icon {
  color: #7c5cff;
  background: rgba(124, 92, 255, 0.1);
}

.scene-tab:nth-child(3) .scene-tab__icon {
  color: #0d9488;
  background: rgba(20, 184, 166, 0.12);
}

.scene-tab:nth-child(4) .scene-tab__icon {
  color: #d97706;
  background: rgba(245, 158, 11, 0.14);
}

.scene-tab:nth-child(5) .scene-tab__icon {
  color: #e11d48;
  background: rgba(244, 63, 94, 0.12);
}

.scene-tab.is-active .scene-tab__icon {
  color: #fff;
  background: linear-gradient(140deg, #2f86ff 0%, #22b7d6 100%);
}

.scene-tab:nth-child(2).is-active .scene-tab__icon {
  background: linear-gradient(140deg, #7c5cff 0%, #a78bfa 100%);
}

.scene-tab:nth-child(3).is-active .scene-tab__icon {
  background: linear-gradient(140deg, #0d9488 0%, #22b7d6 100%);
}

.scene-tab:nth-child(4).is-active .scene-tab__icon {
  background: linear-gradient(140deg, #f59e0b 0%, #fbbf24 100%);
}

.scene-tab:nth-child(5).is-active .scene-tab__icon {
  background: linear-gradient(140deg, #f43f5e 0%, #fb7185 100%);
}

.scene-tab__label {
  white-space: nowrap;
}

.scene-tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 19px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: #1d6fe0;
  border-radius: 999px;
  background: rgba(47, 134, 255, 0.12);
  font-variant-numeric: tabular-nums;
}

.scene-tab__count.is-pending {
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color);
}

.scene-tab:nth-child(3) .scene-tab__count:not(.is-pending) {
  color: #0c857f;
  background: rgba(20, 184, 166, 0.12);
}

.scene-tab:nth-child(4) .scene-tab__count:not(.is-pending) {
  color: #b45309;
  background: rgba(245, 158, 11, 0.14);
}

.scene-tab:nth-child(5) .scene-tab__count:not(.is-pending) {
  color: #be123c;
  background: rgba(244, 63, 94, 0.12);
}

.scene-tab__dot {
  width: 6px;
  height: 6px;
  margin-left: 1px;
  border-radius: 50%;
  background: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.16);
}

/* 场景说明 */
.scene-desc {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--el-text-color-secondary);
}

.scene-desc .el-icon {
  flex: none;
  margin-top: 2px;
  color: #5b8fd9;
}

/* 加载占位 / 错误 */
.scene-placeholder {
  min-height: 320px;
}

.scene-skeleton {
  min-height: 320px;
  border: 1px solid var(--el-border-color-extra-light);
  border-radius: 14px;
  background: var(--el-fill-color-lighter);
}

.scene-error {
  padding: 6px 0;
  border: 1px dashed var(--el-border-color);
  border-radius: 14px;
  background: var(--el-fill-color-lighter);
}

.scene-inline-warn {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  padding: 8px 11px;
  margin-bottom: 10px;
  font-size: 12px;
  line-height: 1.6;
  color: #92400e;
  border: 1px solid #fde9bd;
  border-radius: 10px;
  background: #fffbeb;
}

/* 默认模型警告 */
.scene-alert {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
  color: #92400e;
  border: 1px solid #fde9bd;
  border-radius: 12px;
  background: linear-gradient(135deg, #fffbf0 0%, #fff7e6 100%);
}

.scene-alert > .el-icon {
  flex: none;
  margin-top: 2px;
  color: #d97706;
}

.scene-alert__title {
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.5;
}

.scene-alert__desc {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.65;
  color: #8a5a17;
}

/* 添加可用模型 */
.scene-add {
  padding: 13px 14px;
  margin-bottom: 16px;
  border: 1px dashed rgba(147, 197, 253, 0.8);
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(239, 246, 255, 0.9) 0%, rgba(236, 254, 255, 0.55) 100%);
}

.scene-add__head {
  margin-bottom: 9px;
}

.scene-block-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--el-text-color-primary);
}

.scene-block-hint {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.scene-add__controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.scene-add__select {
  flex: 1 1 260px;
  min-width: 0;
}

.scene-add__btn {
  flex: none;
  height: 34px;
  font-weight: 600;
  border: none;
  border-radius: 10px;
  background: linear-gradient(120deg, #2f86ff 0%, #19b6d3 100%);
  box-shadow: 0 10px 20px -14px rgba(37, 99, 235, 0.65);
}

.scene-add__btn:hover,
.scene-add__btn:focus {
  color: #fff;
  background: linear-gradient(120deg, #4b97ff 0%, #2ec4df 100%);
}

.scene-add__btn.is-disabled {
  background: var(--el-button-disabled-bg-color, var(--el-fill-color-light));
  box-shadow: none;
}

.scene-add__none {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 8px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #15803d;
}

/* 已选列表标题 */
.scene-list-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-bottom: 9px;
}

.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  color: #1d6fe0;
  border-radius: 999px;
  background: #eaf4ff;
  font-variant-numeric: tabular-nums;
}

.order-hint {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

/* 空状态 */
.scene-empty {
  border: 1px dashed var(--el-border-color);
  border-radius: 14px;
  background: var(--el-fill-color-lighter);
}

/* 已选模型列表 */
.scene-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.scene-item {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding: 12px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 14px;
  background: var(--el-bg-color);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.scene-item:hover {
  border-color: var(--el-border-color);
  box-shadow: 0 10px 24px -22px rgba(15, 23, 42, 0.45);
}

.scene-item.is-default {
  border-color: rgba(47, 134, 255, 0.45);
  box-shadow: 0 10px 24px -22px rgba(47, 134, 255, 0.6);
}

.scene-item.is-unavailable {
  border-color: #fde9bd;
  background: linear-gradient(135deg, #fffdf7 0%, var(--el-bg-color) 72%);
}

.scene-item.is-unavailable.is-default {
  border-color: #f5c26b;
}

.scene-item__index {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin-top: 1px;
  font-size: 11px;
  font-weight: 700;
  color: #1d6fe0;
  border-radius: 9px;
  background: #eaf4ff;
  font-variant-numeric: tabular-nums;
}

.scene-item__main {
  flex: 1 1 280px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.scene-item__top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.scene-item__name {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--el-text-color-primary);
  word-break: break-word;
}

.scene-item__code {
  padding: 1px 7px;
  font-size: 11px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-light);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
}

.scene-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 20px;
  padding: 0 7px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: 999px;
}

.scene-badge--default {
  color: #1d6fe0;
  border-color: #cfe4ff;
  background: #eaf4ff;
}

.scene-badge--warn {
  color: #b45309;
  border-color: #fde9bd;
  background: #fffbeb;
}

.scene-badge--type {
  color: #0c857f;
  border-color: #c9f2ec;
  background: #e6faf7;
}

.scene-item__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
}

.meta-dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--el-border-color);
}

.scene-item__reason {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 11.5px;
  line-height: 1.6;
  color: #b45309;
}

.scene-item__reason .el-icon {
  flex: none;
  margin-top: 2px;
}

.scene-item__side {
  flex: none;
  display: flex;
  align-items: center;
  padding-top: 2px;
}

.scene-radio {
  height: 26px;
  margin-right: 0;
}

.scene-radio :deep(.el-radio__label) {
  padding-left: 5px;
  font-size: 12px;
  font-weight: 600;
}

.scene-item__ops {
  flex: none;
  display: flex;
  align-items: center;
  gap: 5px;
  padding-top: 2px;
}

.op-wrap {
  display: inline-flex;
}

.scene-item__ops :deep(.el-button) {
  width: 26px;
  height: 26px;
  margin: 0;
}

/* 页脚 */
.scene-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
}

.scene-footer__hint {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
}

.dirty-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.16);
}

.scene-footer__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

html.dark .scene-tab.is-active {
  border-color: rgba(56, 132, 255, 0.35);
  background: #1a2434;
}

html.dark .scene-tab:nth-child(2).is-active {
  color: #c4b5fd;
  border-color: rgba(139, 92, 246, 0.35);
}

html.dark .scene-tab__count,
html.dark .count-badge {
  color: #7cc4ff;
  background: rgba(56, 132, 255, 0.16);
}

html.dark .scene-add {
  border-color: rgba(56, 132, 255, 0.3);
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.1) 0%, rgba(8, 145, 178, 0.08) 100%);
}

html.dark .scene-item.is-unavailable {
  border-color: rgba(251, 191, 36, 0.26);
  background: linear-gradient(135deg, rgba(180, 83, 9, 0.13) 0%, var(--el-bg-color) 72%);
}

html.dark .scene-item.is-unavailable.is-default {
  border-color: rgba(251, 191, 36, 0.45);
}

html.dark .scene-item__index {
  color: #7cc4ff;
  background: rgba(56, 132, 255, 0.16);
}

html.dark .scene-badge--default {
  color: #7cc4ff;
  border-color: rgba(56, 132, 255, 0.28);
  background: rgba(56, 132, 255, 0.14);
}

html.dark .scene-badge--warn {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.16);
}

html.dark .scene-alert,
html.dark .scene-inline-warn {
  color: #fcd34d;
  border-color: rgba(251, 191, 36, 0.26);
  background: rgba(180, 83, 9, 0.14);
}

html.dark .scene-alert__desc {
  color: #e8c88a;
}

html.dark .scene-item__reason {
  color: #fcd34d;
}

html.dark .scene-add__none {
  color: #86efac;
}

html.dark .scene-desc .el-icon {
  color: #7cc4ff;
}

@media (max-width: 640px) {
  .scene-tab {
    flex: 1 1 calc(33.333% - 8px);
    min-width: 102px;
    height: 40px;
    padding: 0 8px;
    font-size: 12.5px;
  }

  .scene-item__index {
    display: none;
  }

  .scene-item__main {
    flex-basis: 100%;
  }

  .scene-item__side {
    margin-left: auto;
  }

  .scene-add__btn {
    flex: 1 1 auto;
  }

  .scene-footer__actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
