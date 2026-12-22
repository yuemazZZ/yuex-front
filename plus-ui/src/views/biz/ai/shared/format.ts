import { parseTime } from '@/utils/ruoyi';

/** 空值判断（null / undefined / 空串） */
export const isEmptyValue = (value: unknown): boolean => value === null || value === undefined || value === '';

/**
 * 安全地把后端 BigDecimal 字符串/数字转换为 number
 * 空值或非法值返回 null；仅用于数值型字段，切勿用于雪花 ID
 */
export const toNumberOrNull = (value: unknown): number | null => {
  if (isEmptyValue(value)) return null;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
};

/** 是否为正整数（用于 token / 轮数校验，不用于雪花 ID） */
export const isPositiveInteger = (value: unknown): boolean => {
  const num = toNumberOrNull(value);
  return num !== null && Number.isInteger(num) && num > 0;
};

/** 是否为非负整数（用于排序值校验） */
export const isNonNegativeInteger = (value: unknown): boolean => {
  const num = toNumberOrNull(value);
  return num !== null && Number.isInteger(num) && num >= 0;
};

/** 数字是否有效（非空且有限），用于表单判断“已填写/已置空” */
export const hasNumberValue = (value: unknown): boolean => toNumberOrNull(value) !== null;

/** 千分位格式化整数；空值返回占位符 */
export const formatInteger = (value: unknown, placeholder = '—'): string => {
  const num = toNumberOrNull(value);
  if (num === null) return placeholder;
  return Math.round(num).toLocaleString('zh-CN');
};

/** 固定小数位格式化（温度/ top_p）；空值返回占位符（如“默认”） */
export const formatDecimal = (value: unknown, digits: number, placeholder = '默认'): string => {
  const num = toNumberOrNull(value);
  return num === null ? placeholder : num.toFixed(digits);
};

/** 历史轮数格式化（仅数值，配合“轮数”标签展示）；空值返回占位符 */
export const formatRounds = (value: unknown, placeholder = '默认'): string => {
  const num = toNumberOrNull(value);
  return num === null ? placeholder : String(Math.round(num));
};

/** 日期时间格式化（yyyy-MM-dd HH:mm）；空值返回占位符 */
export const formatDateTime = (value?: string | number | null): string => {
  if (isEmptyValue(value)) return '—';
  const formatted = parseTime(value, '{y}-{m}-{d} {h}:{i}');
  return formatted ? String(formatted) : '—';
};

/** 模型是否真正可用：模型自身启用，且所属供应商也启用 */
export const isModelAvailable = (model: { status?: string; providerStatus?: string }): boolean =>
  model.status === '0' && model.providerStatus === '0';

/** 取字典标签；未匹配时回退到 fallback（默认直接展示原值） */
export const getDictLabel = (options: DictDataOption[] | undefined, value?: string | null, fallback?: string): string => {
  if (isEmptyValue(value)) return fallback ?? '—';
  const hit = options?.find((item) => item.value === value);
  return hit?.label || fallback || String(value);
};

/** 去掉首尾空白；空串返回 ''（用于需要显式清空的字段，如备注/说明/扩展配置） */
export const trimToEmpty = (value?: string | null): string => (value ?? '').trim();

/** 去掉首尾空白；空串返回 undefined（用于查询参数等可省略字段） */
export const trimToUndefined = (value?: string | null): string | undefined => {
  const trimmed = (value ?? '').trim();
  return trimmed || undefined;
};
