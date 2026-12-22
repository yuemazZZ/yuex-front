/**
 * AI 模型与场景配置相关类型
 *
 * 约定：雪花 ID 一律使用 string 保存/透传，禁止 Number()；
 * defaultTemperature / defaultTopP / defaultContextRounds 等可为空的数值字段，
 * 响应可能是 BigDecimal 字符串，展示/编辑时用 number 安全转换，空保持 null。
 */

/** 模型能力布尔标记（仅表示模型“支持什么”，本轮是否开启由会话/请求控制） */
export interface AiModelCapabilityFlags {
  /** 是否支持流式输出 */
  supportsStream: boolean;
  /** 是否支持工具调用 */
  supportsTool: boolean;
  /** 是否支持图片输入 */
  supportsVision: boolean;
  /** 是否支持深度思考/推理模式 */
  supportsReasoning: boolean;
  /** 是否支持联网搜索 */
  supportsWebSearch: boolean;
}

/** AI 模型列表/详情行 */
export interface AiModelVO extends AiModelCapabilityFlags {
  /** 模型ID（雪花ID，字符串） */
  modelId: string;
  /** 模型编码（对外稳定标识，创建后不可修改；小写字母/数字/-/_，2~64 位且以字母或数字开头） */
  modelCode: string;
  /** 模型展示名称 */
  modelName: string;
  /** 供应商ID（雪花ID，字符串） */
  providerId: string;
  /** 供应商名称 */
  providerName: string;
  /** 供应商状态（0启用 1停用）；与模型状态共同决定模型是否真正可用 */
  providerStatus: string;
  /** 上游模型标识（真正发给上游的模型名/部署名） */
  upstreamModel: string;
  /** 模型类型（CHAT 对话 / EMBEDDING 向量 / RERANK 排序 / IMAGE 图像，字典 biz_ai_model_type） */
  modelType: string;
  /** 上下文窗口上限（token） */
  contextWindow: number;
  /** 模型允许的最大输出 token 数 */
  maxOutputTokens: number;
  /** 默认温度（可能为字符串；null 表示使用供应商默认） */
  defaultTemperature?: number | string | null;
  /** 默认 top_p（可能为字符串；null 表示使用供应商默认） */
  defaultTopP?: number | string | null;
  /** 默认携带历史轮数（可能为字符串；null 表示仅按上下文窗口控制） */
  defaultContextRounds?: number | string | null;
  /** 模型说明 */
  description?: string;
  /** 状态（0启用 1停用） */
  status: string;
  /** 管理列表排序（升序） */
  sortOrder: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/** AI 模型查询参数 */
export interface AiModelQuery extends PageQuery {
  /** 模型名称（模糊查询） */
  modelName?: string;
  /** 模型编码 */
  modelCode?: string;
  /** 供应商ID */
  providerId?: string;
  /** 模型类型（CHAT / EMBEDDING / RERANK / IMAGE，字典 biz_ai_model_type） */
  modelType?: string;
  /** 状态（0启用 1停用） */
  status?: string;
}

/**
 * AI 模型新增/编辑入参
 *
 * 不包含 status：新增留空由后端默认启用、编辑留空保留原状态，
 * 启停统一在列表通过 changeModelStatus 单独控制。
 */
export interface AiModelForm extends AiModelCapabilityFlags {
  /** 模型ID（编辑时必填，新增不传） */
  modelId?: string;
  /** 模型编码（编辑时禁用且保持不变） */
  modelCode: string;
  /** 模型展示名称 */
  modelName: string;
  /** 供应商ID */
  providerId: string;
  /** 上游模型标识 */
  upstreamModel: string;
  /** 模型类型（字典 biz_ai_model_type） */
  modelType: string;
  /** 上下文窗口上限（token，必填正整数） */
  contextWindow: number | null;
  /** 最大输出 token（必填正整数，且不大于 contextWindow） */
  maxOutputTokens: number | null;
  /** 默认温度（可空，0~2，两位小数） */
  defaultTemperature: number | null;
  /** 默认 top_p（可空，0~1，三位小数） */
  defaultTopP: number | null;
  /** 默认携带历史轮数（可空，正整数） */
  defaultContextRounds: number | null;
  /** 模型说明（空串表示清空） */
  description?: string;
  /** 管理列表排序（升序） */
  sortOrder: number;
}

/** 模型启用/停用入参 */
export interface AiModelStatusForm {
  /** 模型ID */
  modelId: string;
  /** 目标状态（0启用 1停用） */
  status: string;
}

/** 场景编码（与后端 AiSceneCode 保持一致：对话、智能体、向量化、重排序、图像生成） */
export type AiSceneCode = 'client_chat' | 'agent' | 'embedding' | 'rerank' | 'image';

/** 场景模型项（已选模型 items 与可添加模型 availableModels 共用结构） */
export interface AiSceneModelVO extends AiModelCapabilityFlags {
  /** 模型ID */
  modelId: string;
  /** 模型编码 */
  modelCode: string;
  /** 模型展示名称 */
  modelName: string;
  /** 供应商ID */
  providerId: string;
  /** 供应商名称 */
  providerName: string;
  /** 供应商状态（0启用 1停用） */
  providerStatus: string;
  /** 模型状态（0启用 1停用）；场景已选模型可能已停用 */
  status: string;
  /** 模型类型 */
  modelType: string;
  /** 上下文窗口上限（token） */
  contextWindow: number;
  /** 模型允许的最大输出 token 数 */
  maxOutputTokens: number;
  /** 模型说明 */
  description?: string;
  /** items 中为场景内排序；availableModels 中为模型自身排序 */
  sortOrder: number;
  /** 是否为该场景默认模型 */
  isDefault?: boolean;
}

/** 场景配置详情（GET /ai/model/scene/{sceneCode} 的 data） */
export interface AiSceneConfig {
  /** 场景编码 */
  sceneCode: AiSceneCode;
  /** 场景名称 */
  sceneName: string;
  /** 场景默认模型ID（可能为 null） */
  defaultModelId: string | null;
  /** 场景已选模型（已按场景排序，可能包含后来禁用的模型） */
  items: AiSceneModelVO[];
  /** 可添加的可用模型（仅启用、供应商启用且类型匹配当前场景的模型） */
  availableModels: AiSceneModelVO[];
}

/** 场景配置保存入参；modelIds 顺序即展示顺序 */
export interface AiSceneSaveForm {
  /** 默认模型ID；modelIds 非空时必填且必须在 modelIds 中，清空时传 null */
  defaultModelId: string | null;
  /** 场景已选模型ID列表（顺序即展示顺序，可为空数组） */
  modelIds: string[];
}

/** 模型页表单/筛选用到的供应商下拉选项 */
export interface AiModelProviderOption {
  /** 供应商ID */
  providerId: string;
  /** 供应商名称 */
  providerName: string;
  /** 协议/适配器类型 */
  protocol?: string;
  /** 供应商状态（0启用 1停用） */
  status: string;
}
