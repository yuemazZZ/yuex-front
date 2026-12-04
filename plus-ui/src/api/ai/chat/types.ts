/**
 * AI 对话相关类型
 *
 * 字段与后端 cn.yuex.ai.domain.vo 下的 VO 一一对应。
 * 注意：后端 Long 超出 JS 安全整数时会序列化成字符串、BigDecimal 也会序列化成字符串，
 * 所以 ID 与小数统一用 string | number 承接。
 */

/** 知识库引用 */
export interface AiReferenceVO {
  /** 命中的知识文档ID */
  knowledgeId: string | number;
  /** 知识标题 */
  title: string;
  /** 命中的切片内容 */
  content: string;
  /** 相关度（0~1） */
  score: number;
}

/** token 用量 */
export interface AiUsageVO {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

/** 对话结果 */
export interface AiChatVO {
  conversationId: string | number;
  userMessageId: string | number;
  assistantMessageId: string | number;
  content: string;
  references?: AiReferenceVO[];
  usage?: AiUsageVO;
  latencyMs?: number;
}

/** 对话请求 */
export interface AiChatForm {
  /** 会话ID（为空表示新建会话） */
  conversationId?: string | number | null;
  /** 提问内容 */
  content: string;
  /** 使用场景（对应「AI 配置」里的场景，为空按 default 处理） */
  scene?: string;
  /** 是否使用知识库检索（为空按配置行的 rag_enabled 处理） */
  useKnowledge?: boolean;
}

/** AI 功能状态 */
export interface AiStatusVO {
  /** 功能总开关是否开启（sys_config 的 ai.enabled） */
  enabled: boolean;
  /** 默认配置是否已填密钥 */
  configured: boolean;
  /** 当前模型 */
  model: string;
  /** 是否启用知识库检索 */
  ragEnabled: boolean;
  /** 上下文历史轮数 */
  historyRounds: number;
}

/** 会话视图对象 */
export interface AiConversationVO {
  conversationId: string | number;
  scene?: string;
  title: string;
  model?: string;
  messageCount: number;
  lastMessageTime?: string;
  createTime?: string;
}

/** 会话查询参数 */
export interface AiConversationQuery extends PageQuery {
  title?: string;
  scene?: string;
}

/** 消息视图对象 */
export interface AiMessageVO {
  messageId: string | number;
  conversationId: string | number;
  role: 'system' | 'user' | 'assistant';
  content: string;
  /** 状态（0成功 1失败） */
  status: string;
  errorMsg?: string;
  model?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  latencyMs?: number;
  references?: AiReferenceVO[];
  createTime?: string;
}

/** 本地聊天气泡（页面渲染用，含流式中状态） */
export interface ChatBubble {
  role: 'user' | 'assistant';
  content: string;
  /** 失败原因（status=1 时展示） */
  errorMsg?: string;
  references?: AiReferenceVO[];
  /** 是否正在流式输出 */
  streaming?: boolean;
  /** 是否被用户手动停止 */
  stopped?: boolean;
  /** 本次回答耗时（毫秒），来自 done 事件；历史消息取接口返回值 */
  latencyMs?: number;
}

/** 流式事件回调 */
export interface ChatStreamHandlers {
  /** 会话建立（返回会话ID与本次提问消息ID） */
  onConversation?: (payload: { conversationId: string | number; userMessageId: string | number }) => void;
  /** 知识库引用（先于回答推送） */
  onReferences?: (references: AiReferenceVO[]) => void;
  /** 增量文本 */
  onDelta?: (content: string) => void;
  /** 回答完成 */
  onDone?: (result: AiChatVO) => void;
  /** 回答失败 */
  onError?: (message: string) => void;
}
