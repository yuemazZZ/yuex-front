/** 智能体输入变量声明 */
export interface AgentInputVariable {
  /** 变量名（模板占位符） */
  name: string;
  /** 显示名称 */
  label?: string;
  /** 变量类型（本期仅 STRING） */
  type?: string;
  /** 是否必填 */
  required?: boolean;
  /** 最大字符长度 */
  maxLength?: number;
}

/** 智能体模型配置 */
export interface AgentModelConfig {
  /** 默认模型编码 */
  defaultModelCode: string;
  /** 允许调用方显式选择的模型编码列表 */
  allowedModelCodes: string[];
  /** 温度（空用模型默认值） */
  temperature?: number | null;
  /** top_p（空用模型默认值） */
  topP?: number | null;
  /** 最大输出 token（空用模型默认值） */
  maxTokens?: number | null;
  /** 历史轮数（预留） */
  contextRounds?: number | null;
}

/** 智能体输出配置 */
export interface AgentOutputConfig {
  /** 输出格式：TEXT / JSON */
  format: 'TEXT' | 'JSON' | string;
  /** JSON Schema 文本（仅 JSON 格式） */
  schema?: string | null;
}

/** 会话上下文压缩配置 */
export interface AgentCompactionConfig {
  /** 是否启用压缩 */
  enabled?: boolean;
  /** 超过多少轮触发压缩 */
  maxTurns?: number;
  /** token 阈值比例（相对 context_window - maxOutputTokens） */
  tokenThresholdRatio?: number;
  /** 压缩后保留最近多少轮 */
  keepRecentTurns?: number;
  /** 是否启用摘要压缩（当前仅支持 false） */
  useSummary?: boolean;
  /** 摘要模型编码 */
  summarizeModelCode?: string;
}

/** 会话记忆配置（Spring AI 2.1 Session API） */
export interface AgentSessionConfig {
  /** 是否开启多轮会话 */
  enabled?: boolean;
  /** 会话有效期（天） */
  ttlDays?: number;
  /** 上下文压缩配置 */
  compaction?: AgentCompactionConfig;
}

/** 长期记忆配置（数据库 + 关键字检索） */
export interface AgentMemoryConfig {
  /** 是否启用长期记忆（自动注入 memory_* 工具） */
  enabled?: boolean;
  /** 写入模式（当前仅 TOOL） */
  writeMode?: string;
  /** 检索返回条数上限 */
  topK?: number;
  /** 单个 scope 的记忆条数上限 */
  maxEntries?: number;
  /** 单条记忆正文最大字符数 */
  maxEntryChars?: number;
  /** 记忆过期天数 */
  ttlDays?: number;
}

/** 智能体版本配置快照 */
export interface AgentConfig {
  /** 系统提示词（不替换变量） */
  systemPrompt: string;
  /** 用户消息模板（{{变量名}}） */
  userPromptTemplate: string;
  /** 输入变量声明 */
  inputVariables: AgentInputVariable[];
  /** 模型与采样参数 */
  model: AgentModelConfig;
  /** 输出配置 */
  output: AgentOutputConfig;
  /** 会话配置 */
  session?: AgentSessionConfig;
  /** 长期记忆配置 */
  memory?: AgentMemoryConfig;
  /** 工具白名单（本期为空） */
  tools?: string[];
}

/** 智能体视图对象 */
export interface AiAgentVO {
  agentId: string;
  agentCode: string;
  agentName: string;
  description?: string;
  icon?: string;
  status: string;
  state: 'UNPUBLISHED' | 'PUBLISHED' | 'DISABLED' | string;
  draftVersionId?: string;
  draftVersionNo?: number;
  publishedVersionId?: string;
  publishedVersionNo?: number;
  publishedTime?: string;
  defaultModelCode?: string;
  sortOrder?: number;
  remark?: string;
  createTime?: string;
  updateTime?: string;
  draftConfig?: AgentConfig;
}

/** 智能体新增 / 修改入参 */
export interface AiAgentForm {
  agentId?: string;
  agentCode?: string;
  agentName: string;
  description?: string;
  icon?: string;
  sortOrder?: number;
  remark?: string;
  config: AgentConfig;
}

/** 智能体查询入参 */
export interface AiAgentQuery {
  pageNum: number;
  pageSize: number;
  agentName?: string;
  agentCode?: string;
  status?: string;
}

/** 智能体版本视图对象 */
export interface AiAgentVersionVO {
  versionId: string;
  agentId: string;
  versionNo: number;
  sourceVersionId?: string;
  changeLog?: string;
  publishTime?: string;
  publishBy?: string;
  createTime?: string;
  updateTime?: string;
  draft?: boolean;
  published?: boolean;
  currentDraft?: boolean;
  config?: AgentConfig;
}

/** 智能体调试入参 */
export interface AiAgentDebugForm {
  variables: Record<string, unknown>;
  requestedModelCode?: string;
  /** 会话编号（开启会话记忆时必填） */
  sessionKey?: string;
}

/** 智能体调试结果 */
export interface AiAgentDebugVO {
  success: boolean;
  runId?: string;
  text?: string;
  data?: Record<string, any>;
  modelCode?: string;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  durationMs?: number;
  finishReason?: string;
  versionNo?: number;
  errorCode?: string;
  message?: string;
}

/** 运行记录视图对象 */
export interface AiAgentRunVO {
  runId: string;
  traceId?: string;
  agentId: string;
  agentCode: string;
  versionId: string;
  versionNo: number;
  callerType: string;
  callerId?: string;
  callerName?: string;
  requestId?: string;
  bizKey?: string;
  modelCode?: string;
  modelName?: string;
  upstreamModel?: string;
  requestParamsJson?: string;
  inputText?: string;
  outputText?: string;
  status: string;
  errorCode?: string;
  errorMsg?: string;
  finishReason?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  durationMs?: number;
  startTime?: string;
  finishTime?: string;
  createBy?: string;
  createTime?: string;
}

/** 运行记录查询入参 */
export interface AiAgentRunQuery {
  pageNum: number;
  pageSize: number;
  agentId?: string;
  agentCode?: string;
  callerId?: string;
  callerType?: string;
  status?: string;
  beginTime?: string;
  endTime?: string;
}

/** 外部调用方视图对象 */
export interface AiAgentCallerVO {
  callerId: string;
  callerCode: string;
  callerName: string;
  appKey: string;
  secretHint?: string;
  allowedIps?: string;
  rateLimitQps?: number;
  concurrencyLimit?: number;
  status: string;
  remark?: string;
  createTime?: string;
  updateTime?: string;
  agentIds?: string[];
  agentNames?: string[];
}

/** 外部调用方新增 / 修改入参 */
export interface AiAgentCallerForm {
  callerId?: string;
  callerCode?: string;
  callerName: string;
  allowedIps?: string;
  rateLimitQps?: number | null;
  concurrencyLimit?: number | null;
  status?: string;
  remark?: string;
}

/** 外部调用方一次性密钥 */
export interface AiAgentCallerSecretVO {
  callerId: string;
  callerCode: string;
  callerName: string;
  appKey: string;
  appSecret: string;
  secretHint?: string;
}

/** 外部调用方查询入参 */
export interface AiAgentCallerQuery {
  pageNum: number;
  pageSize: number;
  callerName?: string;
  callerCode?: string;
  status?: string;
}

/** 可选用模型选项（来自模型列表接口） */
export interface AgentModelOption {
  modelCode: string;
  modelName: string;
  status?: string;
  maxOutputTokens?: number;
  contextWindow?: number;
}
