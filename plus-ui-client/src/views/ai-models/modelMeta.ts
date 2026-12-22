import type {Component} from 'vue';
import {Lightning, MagicStick, PictureRounded, Search, Tools} from '@element-plus/icons-vue';
import type {AiModelOptionVO} from '@/api/types';

/** 模型能力字段名（映射自接口白名单字段，仅用于前端展示） */
export type CapabilityField =
  | 'supportsStream'
  | 'supportsTool'
  | 'supportsVision'
  | 'supportsReasoning'
  | 'supportsWebSearch';

/** 单个能力标签的展示元数据 */
export interface CapabilityMeta {
  /** 对应的模型能力字段 */
  field: CapabilityField;
  /** 展示文案 */
  label: string;
  /** Element Plus 图标组件 */
  icon: Component;
  /** 标签配色（对应样式类后缀） */
  tone: 'blue' | 'violet' | 'cyan' | 'teal' | 'amber';
}

/** 能力标签展示顺序（仅前端展示约定，能力值直接来自接口，不建前端枚举） */
export const MODEL_CAPABILITIES: CapabilityMeta[] = [
  {field: 'supportsStream', label: '流式输出', icon: Lightning, tone: 'blue'},
  {field: 'supportsReasoning', label: '深度思考', icon: MagicStick, tone: 'violet'},
  {field: 'supportsWebSearch', label: '联网搜索', icon: Search, tone: 'cyan'},
  {field: 'supportsVision', label: '图片理解', icon: PictureRounded, tone: 'teal'},
  {field: 'supportsTool', label: '工具调用', icon: Tools, tone: 'amber'}
];

/**
 * 数值紧凑化：最多保留 1 位小数并去掉多余的 .0
 * @param value 待格式化的数值
 */
function trimDecimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * 格式化 token 上限为紧凑文案（如 128000 → 128K、4096 → 4K、1048576 → 1M）
 *
 * 同时兼容十进制（128000）与二进制（131072）配置：能整除时优先取整展示，
 * 避免出现 131.1K 这类割裂读数；无法整除时退回十进制并保留 1 位小数。
 * @param value token 数量
 * @returns 格式化后的文案；非法值返回 '—'
 */
export function formatTokenLimit(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
  const units = [
    {base: 1_000_000_000, binary: 1_073_741_824, suffix: 'B'},
    {base: 1_000_000, binary: 1_048_576, suffix: 'M'},
    {base: 1_000, binary: 1024, suffix: 'K'}
  ];
  for (const unit of units) {
    if (value < unit.base) continue;
    if (value % unit.base === 0) return `${value / unit.base}${unit.suffix}`;
    if (value % unit.binary === 0) return `${value / unit.binary}${unit.suffix}`;
    return `${trimDecimal(value / unit.base)}${unit.suffix}`;
  }
  return String(Math.round(value));
}

/**
 * 获取模型实际支持的能力标签列表（仅返回已支持项）
 * @param model 模型选项
 */
export function getModelCapabilities(model: AiModelOptionVO): CapabilityMeta[] {
  return MODEL_CAPABILITIES.filter((item) => Boolean(model[item.field]));
}
