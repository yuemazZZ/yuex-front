<template>
  <div class="ai-page">
    <UserHeader />

    <main class="page-main">
      <!-- Hero：标题、可用数量、当前选型与「对话即将上线」提示 -->
      <ModelHero
        :model-count="models.length"
        :selected-model="selectedModel"
        :loading="loading"
        :failed="Boolean(loadError)"
      />

      <!-- 可选模型 -->
      <section class="models-section" aria-labelledby="models-title">
        <header class="section-head">
          <div class="section-title-row">
            <h2 id="models-title">可选模型</h2>
            <span v-if="!loading && !loadError && hasModels" class="count-pill">{{ models.length }}</span>
          </div>
          <p class="section-desc">{{ listHint }}</p>
        </header>

        <!-- 加载态 -->
        <div v-if="loading" class="model-grid" aria-busy="true" aria-label="正在加载模型列表">
          <ModelCardSkeleton v-for="n in 6" :key="n" />
        </div>

        <!-- 错误态 -->
        <ModelStateNotice
          v-else-if="loadError"
          type="error"
          title="模型列表加载失败"
          :description="loadError"
          @retry="loadModels"
        />

        <!-- 空态 -->
        <ModelStateNotice
          v-else-if="!hasModels"
          type="empty"
          title="暂无可用的 AI 模型"
          description="管理员尚未配置或启用任何对话模型。你可以稍后再来，或联系管理员处理。"
          @retry="loadModels"
        />

        <!-- 模型卡片 -->
        <div v-else class="model-grid" role="group" aria-label="可选 AI 模型">
          <ModelCard
            v-for="(model, index) in models"
            :key="model.modelCode"
            :model="model"
            :selected="model.modelCode === selectedCode"
            :accent="index % 4"
            @select="handleSelect"
          />
        </div>
      </section>

      <!-- 当前选型与偏好 -->
      <template v-if="!loading && !loadError && selectedModel">
        <section class="selection-section" aria-labelledby="selection-title">
          <header class="section-head">
            <div class="section-title-row">
              <h2 id="selection-title">当前选型与偏好</h2>
            </div>
            <p class="section-desc">偏好只对当前模型生效，切换模型后会自动适配。</p>
          </header>

          <div class="pref-grid">
            <SelectedModelCard :model="selectedModel" />
            <PreferenceCard
              :model="selectedModel"
              :web-search="webSearch"
              :thinking="thinking"
              :storage-available="storageAvailable"
              :cleared-notice="clearedNotice"
              @toggle="handleToggle"
            />
          </div>
        </section>

        <ComingSoonBanner :model-name="selectedModel.modelName || selectedModel.modelCode" />
      </template>

      <!-- 读屏实时播报：加载结果与选型变化 -->
      <p class="sr-only" role="status" aria-live="polite">{{ liveMessage }}</p>
    </main>

    <footer class="page-footer">Copyright © 2024-2026 Axdxa All Rights Reserved.</footer>
  </div>
</template>

<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue';
import UserHeader from '@/components/UserHeader.vue';
import {getAiModelOptions} from '@/api/ai';
import type {AiModelOptionVO} from '@/api/types';
import {
  SWITCH_LABELS,
  isStorageAvailable,
  resolveInitialPreferences,
  sanitizePreferences,
  savePreferences,
  supportsSwitch,
  type PreferenceSwitchKey
} from './preferences';
import ModelHero from './components/ModelHero.vue';
import ModelCard from './components/ModelCard.vue';
import ModelCardSkeleton from './components/ModelCardSkeleton.vue';
import ModelStateNotice from './components/ModelStateNotice.vue';
import SelectedModelCard from './components/SelectedModelCard.vue';
import PreferenceCard from './components/PreferenceCard.vue';
import ComingSoonBanner from './components/ComingSoonBanner.vue';

/** 可选模型列表 */
const models = ref<AiModelOptionVO[]>([]);
/** 是否正在加载模型列表 */
const loading = ref(true);
/** 加载失败时的友好提示；空串表示无错误 */
const loadError = ref('');
/** 当前选中模型编码（modelCode 为唯一选择标识） */
const selectedCode = ref('');
/** 联网搜索偏好（默认关，仅当前模型支持时可开启） */
const webSearch = ref(false);
/** 深度思考偏好（默认关，仅当前模型支持时可开启） */
const thinking = ref(false);
/** 本地存储是否可写（被禁用时给出提示，选择仅保留在内存） */
const storageAvailable = ref(true);
/** 切换模型后自动关闭不支持开关的提示文案 */
const clearedNotice = ref('');
/** 选型变化的读屏播报文案 */
const selectionAnnouncement = ref('');

/** 提示自动消失的定时器 */
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

/** 当前选中的模型 */
const selectedModel = computed(
  () => models.value.find((item) => item.modelCode === selectedCode.value) ?? null
);

/** 是否已有可选模型 */
const hasModels = computed(() => models.value.length > 0);

/** 模型列表区域的说明文案（随加载 / 失败 / 空态变化，避免无卡片时仍提示「点击卡片」） */
const listHint = computed(() => {
  if (loading.value) return '正在获取当前可用的模型…';
  if (loadError.value) return '获取失败，请稍后重试。';
  if (!hasModels.value) return '当前没有可供选择的模型。';
  return '点击卡片切换；选型与偏好仅保存在当前浏览器，不会写回后端。';
});

/** 读屏实时播报文案：加载结果 / 选型变化 */
const liveMessage = computed(() => {
  if (loading.value) return '正在加载模型列表';
  if (loadError.value) return '';
  if (selectionAnnouncement.value) return selectionAnnouncement.value;
  if (models.value.length === 0) return '';
  return `已加载 ${models.value.length} 个可选模型，当前选择 ${
    selectedModel.value?.modelName || selectedModel.value?.modelCode || ''
  }`;
});

/**
 * 将接口异常转换为面向用户的友好提示（不直接暴露技术细节）
 * @param error 接口抛出的异常
 */
const describeLoadError = (error: unknown): string => {
  const raw = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  if (/会话|登录|401/.test(raw)) return '登录状态可能已过期，请重新登录后再试。';
  if (/timeout|超时/i.test(raw)) return '请求超时了，请检查网络后重试。';
  if (/Network Error|网络|Failed to fetch/i.test(raw)) return '网络连接不太稳定，请检查网络后重试。';
  return '模型列表暂时没有加载出来，请稍后重试。';
};

/** 将当前选型与偏好写入本地存储（三项一起落盘，保持状态一致） */
const persist = () => {
  savePreferences({
    selectedCode: selectedCode.value,
    webSearch: webSearch.value,
    thinking: thinking.value
  });
};

/**
 * 展示「已自动关闭不支持偏好」的轻提示，6 秒后自动收起
 * @param labels 被关闭的开关文案
 */
const showClearedNotice = (labels: string[]) => {
  if (noticeTimer) clearTimeout(noticeTimer);
  clearedNotice.value = `已自动关闭当前模型不支持的偏好：${labels.join('、')}。`;
  noticeTimer = setTimeout(() => {
    clearedNotice.value = '';
    noticeTimer = undefined;
  }, 6000);
};

/** 收起清理提示并清除定时器 */
const hideClearedNotice = () => {
  if (noticeTimer) {
    clearTimeout(noticeTimer);
    noticeTimer = undefined;
  }
  clearedNotice.value = '';
};

/**
 * 加载可选模型并初始化本地选型 / 偏好
 * 成功：本地已保存且仍在列表中 > isDefault > 第一个；并按选中模型能力清理不支持的开关
 * 失败：展示友好错误与重试，不改动本地已保存的选型 / 偏好
 */
const loadModels = async () => {
  loading.value = true;
  loadError.value = '';
  selectionAnnouncement.value = '';
  hideClearedNotice();
  try {
    const res = await getAiModelOptions();
    // request 拦截器已把响应体解包为 { code, msg, data }，这里取 data 数组
    const list = Array.isArray(res.data) ? res.data : [];
    models.value = list;
    if (list.length === 0) {
      selectedCode.value = '';
      webSearch.value = false;
      thinking.value = false;
      return;
    }
    const initial = resolveInitialPreferences(list);
    selectedCode.value = initial.selectedCode;
    webSearch.value = initial.webSearch;
    thinking.value = initial.thinking;
    // 兜底选型结果与清理后的开关一并落盘，供后续对话接入读取
    persist();
    if (initial.cleared.length > 0) {
      showClearedNotice(initial.cleared.map((key) => SWITCH_LABELS[key]));
    }
  } catch (error) {
    models.value = [];
    selectedCode.value = '';
    webSearch.value = false;
    thinking.value = false;
    loadError.value = describeLoadError(error);
  } finally {
    loading.value = false;
  }
};

/**
 * 选择模型：保存新选型，并强制关闭新模型不支持的偏好开关（同时持久化）
 * @param model 被点击的模型
 */
const handleSelect = (model: AiModelOptionVO) => {
  if (model.modelCode === selectedCode.value) return;
  selectedCode.value = model.modelCode;
  const sanitized = sanitizePreferences(model, {
    webSearch: webSearch.value,
    thinking: thinking.value
  });
  webSearch.value = sanitized.webSearch;
  thinking.value = sanitized.thinking;
  persist();
  const clearedLabels = sanitized.cleared.map((key) => SWITCH_LABELS[key]);
  if (clearedLabels.length > 0) {
    showClearedNotice(clearedLabels);
  } else {
    hideClearedNotice();
  }
  selectionAnnouncement.value = `已选择 ${model.modelName || model.modelCode}${
    clearedLabels.length > 0 ? `，已自动关闭当前模型不支持的偏好：${clearedLabels.join('、')}` : ''
  }`;
};

/**
 * 切换偏好开关：仅允许打开当前模型支持的能力，并立即持久化
 * @param key 开关字段名
 * @param value 新开关值
 */
const handleToggle = (key: PreferenceSwitchKey, value: boolean) => {
  if (!supportsSwitch(selectedModel.value, key)) return;
  if (key === 'webSearch') {
    webSearch.value = value;
  } else {
    thinking.value = value;
  }
  persist();
};

onMounted(() => {
  storageAvailable.value = isStorageAvailable();
  loadModels();
});

onBeforeUnmount(() => {
  if (noticeTimer) clearTimeout(noticeTimer);
});
</script>

<style lang="scss" scoped>
.ai-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background:
    radial-gradient(900px 380px at 50% -180px, rgba(37, 99, 235, 0.07), transparent 70%),
    var(--bg);
}

.page-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 26px;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 36px 24px 56px;
}

.models-section,
.selection-section {
  display: flex;
  flex-direction: column;
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 16px;
  margin-bottom: 14px;
}

.section-title-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  h2 {
    color: var(--text);
    font-size: 18px;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.4;
  }
}

.count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 7px;
  border: 1px solid #dbe7fb;
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.section-desc {
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.6;
}

.model-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  gap: 18px;
}

.pref-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  align-items: stretch;
  gap: 18px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.page-footer {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 24px 28px;
  color: var(--faint);
  font-size: 12px;
  letter-spacing: 0.02em;
  text-align: center;
}

@media (max-width: 1040px) {
  .model-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .pref-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .page-main {
    gap: 22px;
    padding: 22px 16px 38px;
  }

  .section-head {
    margin-bottom: 12px;
  }

  .section-title-row h2 {
    font-size: 17px;
  }

  .page-footer {
    padding: 0 16px 24px;
  }
}

@media (max-width: 640px) {
  .model-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .pref-grid {
    gap: 14px;
  }
}
</style>
