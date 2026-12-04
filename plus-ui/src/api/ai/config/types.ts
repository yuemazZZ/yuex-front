/**
 * AI 配置相关类型
 *
 * 字段与后端 cn.yuex.ai.domain.vo.AiConfigVo 一一对应。
 * BigDecimal（temperature / ragMinScore）后端会序列化成字符串，表单里用 Number() 转回数字。
 */

/** AI 配置视图对象 */
export interface AiConfigVO {
  configId: string | number;
  /** 配置名称 */
  configName: string;
  /** 使用场景（与对话请求的 scene 对应） */
  scene: string;
  /** OpenAI 兼容服务地址 */
  baseUrl: string;
  /** 密钥（明文，编辑时留空表示不修改） */
  apiKey?: string;
  /** 模型名 */
  model: string;
  /** 系统提示词 */
  systemPrompt?: string;
  /** 采样温度（后端 BigDecimal，序列化为字符串） */
  temperature?: string | number;
  /** 单次回答最大 token */
  maxTokens?: number;
  /** 历史轮数 */
  historyRounds?: number;
  /** 调用超时（秒） */
  requestTimeout?: number;
  /** 知识库检索开关（Y是 N否） */
  ragEnabled: string;
  /** 召回条数 */
  ragTopK?: number;
  /** 召回阈值（后端 BigDecimal，序列化为字符串） */
  ragMinScore?: string | number;
  /** 是否默认配置（Y是 N否） */
  isDefault: string;
  /** 状态（0启用 1停用） */
  status: string;
  remark?: string;
  createTime?: string;
  updateTime?: string;
}

/** AI 配置查询参数 */
export interface AiConfigQuery extends PageQuery {
  configName?: string;
  scene?: string;
  status?: string;
}

/** AI 配置表单 */
export interface AiConfigForm {
  configId?: string | number;
  configName: string;
  scene: string;
  baseUrl: string;
  /** 新增时必填；编辑时留空表示不修改 */
  apiKey?: string;
  model: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  historyRounds?: number;
  requestTimeout?: number;
  ragEnabled: string;
  ragTopK?: number;
  ragMinScore?: number;
  isDefault: string;
  status: string;
  remark?: string;
}
