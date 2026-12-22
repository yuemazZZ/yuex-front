import type {AiModelOptionVO} from '@/api/types';

/**
 * 用户端 AI 模型选型与偏好本地存储
 *
 * P1 阶段没有会话 / 偏好写接口，模型选择与「联网搜索」「深度思考」开关
 * 仅保存在当前浏览器的 localStorage 中，供后续对话接入读取。
 */

/** 本地存储键：已选模型编码（modelCode） */
export const AI_SELECTED_MODEL_KEY = 'AI_SELECTED_MODEL';
/** 本地存储键：联网搜索开关（'true' / 'false'） */
export const AI_WEB_SEARCH_KEY = 'AI_WEB_SEARCH';
/** 本地存储键：深度思考开关（'true' / 'false'） */
export const AI_THINKING_KEY = 'AI_THINKING';

/** 可持久化的偏好开关字段名 */
export type PreferenceSwitchKey = 'webSearch' | 'thinking';

/** 偏好开关展示文案（用于清理提示与无障碍播报） */
export const SWITCH_LABELS: Record<PreferenceSwitchKey, string> = {
  webSearch: '联网搜索',
  thinking: '深度思考'
};

/** 本设备保存的模型与偏好 */
export interface AiModelPreferences {
  /** 已选模型编码；无可用模型时为空串 */
  selectedCode: string;
  /** 联网搜索开关 */
  webSearch: boolean;
  /** 深度思考开关 */
  thinking: boolean;
}

/** 按当前模型能力收敛开关后的结果 */
export interface SanitizedPreferences {
  /** 收敛后的联网搜索开关 */
  webSearch: boolean;
  /** 收敛后的深度思考开关 */
  thinking: boolean;
  /** 因当前模型不支持而被强制关闭的开关 */
  cleared: PreferenceSwitchKey[];
}

/** 偏好开关 → 模型能力字段映射 */
const SWITCH_SUPPORT_FIELD: Record<PreferenceSwitchKey, 'supportsWebSearch' | 'supportsReasoning'> = {
  webSearch: 'supportsWebSearch',
  thinking: 'supportsReasoning'
};

/** 所有偏好开关的固定顺序（保证提示文案顺序稳定） */
const SWITCH_KEYS: PreferenceSwitchKey[] = ['webSearch', 'thinking'];

/**
 * 安全获取 localStorage（非浏览器环境、隐私模式或禁用存储时返回 null）
 */
function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * 探测本地存储是否可写
 * @returns 可读写返回 true；被禁用或配额不足返回 false
 */
export function isStorageAvailable(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const probeKey = '__AI_MODEL_STORAGE_PROBE__';
  try {
    storage.setItem(probeKey, '1');
    storage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * 解析存储中的开关值：只有明确写入的 'true' / '1' 视为开启
 * @param raw localStorage 中的原始字符串
 */
function parseFlag(raw: string | null): boolean {
  return raw === 'true' || raw === '1';
}

/**
 * 安全读取单个存储键（存储被禁用或访问抛错时返回 null，不阻塞页面）
 * @param storage localStorage 实例（可能为 null）
 * @param key 存储键
 */
function readItem(storage: Storage | null, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * 读取本设备已保存的模型编码与开关（未保存时：编码为空串、开关默认关闭）
 */
export function readStoredPreferences(): AiModelPreferences {
  const storage = getStorage();
  return {
    selectedCode: readItem(storage, AI_SELECTED_MODEL_KEY) ?? '',
    webSearch: parseFlag(readItem(storage, AI_WEB_SEARCH_KEY)),
    thinking: parseFlag(readItem(storage, AI_THINKING_KEY))
  };
}

/**
 * 持久化模型编码与两个开关（三项一起写入，保证选型与偏好状态一致）
 * @param preferences 当前选型与偏好
 */
export function savePreferences(preferences: AiModelPreferences): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(AI_SELECTED_MODEL_KEY, preferences.selectedCode);
    storage.setItem(AI_WEB_SEARCH_KEY, String(preferences.webSearch));
    storage.setItem(AI_THINKING_KEY, String(preferences.thinking));
  } catch {
    // 存储空间不足或浏览器禁止写入时仅保留内存态，不阻塞页面交互
  }
}

/**
 * 判断模型是否支持某项偏好开关
 * @param model 模型选项
 * @param key 偏好开关字段名
 */
export function supportsSwitch(model: AiModelOptionVO | null | undefined, key: PreferenceSwitchKey): boolean {
  return Boolean(model && model[SWITCH_SUPPORT_FIELD[key]]);
}

/**
 * 计算初始选中模型：本地已保存且仍在选项中的编码 > isDefault 模型 > 第一个模型
 * @param models 接口返回的可用模型列表
 * @param savedCode 本地保存的模型编码
 * @returns 选中的 modelCode；列表为空时返回空串
 */
export function resolveSelectedCode(models: AiModelOptionVO[], savedCode: string): string {
  if (models.length === 0) return '';
  if (savedCode) {
    const saved = models.find((item) => item.modelCode === savedCode);
    if (saved) return saved.modelCode;
  }
  const defaultModel = models.find((item) => item.isDefault === true);
  return (defaultModel ?? models[0]).modelCode;
}

/**
 * 按当前模型能力收敛偏好开关：当前模型不支持的开关一律强制关闭
 * @param model 当前选中的模型
 * @param preferences 待收敛的开关状态
 * @returns 收敛后的开关状态，以及被强制关闭的开关列表
 */
export function sanitizePreferences(
  model: AiModelOptionVO | null | undefined,
  preferences: Pick<AiModelPreferences, 'webSearch' | 'thinking'>
): SanitizedPreferences {
  const result: SanitizedPreferences = {webSearch: false, thinking: false, cleared: []};
  SWITCH_KEYS.forEach((key) => {
    const wanted = preferences[key] === true;
    const supported = supportsSwitch(model, key);
    if (wanted && !supported) {
      // 旧开关不能被带到不支持该能力的模型上
      result.cleared.push(key);
      result[key] = false;
    } else {
      result[key] = wanted && supported;
    }
  });
  return result;
}

/**
 * 根据模型列表与本地缓存解析初始状态（含兜底选型与开关清理）
 * @param models 接口返回的可用模型列表
 */
export function resolveInitialPreferences(
  models: AiModelOptionVO[]
): AiModelPreferences & {cleared: PreferenceSwitchKey[]} {
  const stored = readStoredPreferences();
  const selectedCode = resolveSelectedCode(models, stored.selectedCode);
  const selectedModel = models.find((item) => item.modelCode === selectedCode) ?? null;
  const sanitized = sanitizePreferences(selectedModel, stored);
  return {
    selectedCode,
    webSearch: sanitized.webSearch,
    thinking: sanitized.thinking,
    cleared: sanitized.cleared
  };
}
