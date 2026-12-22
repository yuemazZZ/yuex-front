import type { Component } from 'vue';
import { Lightning, MagicStick, Picture, Search, Tools } from '@element-plus/icons-vue';
import type { AiModelCapabilityFlags } from '@/api/biz/ai/model/types';

/** 能力布尔字段名 */
export type CapabilityKey = keyof AiModelCapabilityFlags;

/** 能力定义（模型表格/场景卡片的标签与模型弹窗的能力开关卡片共用） */
export interface CapabilityDefinition {
  /** 对应模型入参的布尔字段名 */
  key: CapabilityKey;
  /** 完整名称（能力卡片标题） */
  label: string;
  /** 短名称（表格/场景中的能力胶囊） */
  shortLabel: string;
  /** 能力说明 */
  description: string;
  /** 图标组件（Element Plus 已有图标） */
  icon: Component;
  /** 视觉强调色（仅用于本地样式） */
  tone: 'sky' | 'violet' | 'teal' | 'amber' | 'emerald';
}

/** 模型能力清单：布尔值只表示模型“支持什么”，本轮是否开启由会话/请求决定 */
export const MODEL_CAPABILITIES: CapabilityDefinition[] = [
  {
    key: 'supportsStream',
    label: '流式输出',
    shortLabel: '流式',
    description: '逐字返回生成内容，对话体验更自然',
    icon: Lightning,
    tone: 'sky'
  },
  {
    key: 'supportsTool',
    label: '工具调用',
    shortLabel: '工具调用',
    description: '支持 Function Calling，可供智能体编排工具',
    icon: Tools,
    tone: 'violet'
  },
  {
    key: 'supportsVision',
    label: '图片输入',
    shortLabel: '图片输入',
    description: '可理解用户上传的图片内容',
    icon: Picture,
    tone: 'teal'
  },
  {
    key: 'supportsReasoning',
    label: '深度思考',
    shortLabel: '深度思考',
    description: '支持推理模式（本轮是否开启由会话控制）',
    icon: MagicStick,
    tone: 'amber'
  },
  {
    key: 'supportsWebSearch',
    label: '联网搜索',
    shortLabel: '联网搜索',
    description: '支持联网检索增强（本轮是否开启由会话控制）',
    icon: Search,
    tone: 'emerald'
  }
];
