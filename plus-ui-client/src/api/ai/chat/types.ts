/**
 * 用户端 AI 助手相关类型
 *
 * 字段与后端 cn.yuex.ai.domain.vo 下的 VO 一一对应。
 * 后端 Long 超出 JS 安全整数时会序列化成字符串，ID 统一用 string | number 承接。
 */

/** 知识库引用 */
export interface AiReferenceVO {
  knowledgeId: string | number;
  title: string;
  content: string;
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
  conversationId?: string | number | null;
  content: string;
  scene?: string;
  useKnowledge?: boolean;
}

/** AI 功能状态 */
export interface AiStatusVO {
  enabled: boolean;
  configured: boolean;
  model: string;
  ragEnabled: boolean;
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

/** 会话查询参数（用户端没有全局 PageQuery 类型，这里直接声明分页字段） */
export interface AiConversationQuery {
  pageNum?: number;
  pageSize?: number;
  title?: string;
  scene?: string;
}

/** 消息视图对象 */
export interface AiMessageVO {
  messageId: string | number;
  conversationId: string | number;
  role: 'system' | 'user' | 'assistant';
  content: string;
  status: string;
  errorMsg?: string;
  model?: string;
  totalTokens?: number;
  latencyMs?: number;
  references?: AiReferenceVO[];
  createTime?: string;
}

/** 本地聊天气泡 */
export interface ChatBubble {
  role: 'user' | 'assistant';
  content: string;
  errorMsg?: string;
  references?: AiReferenceVO[];
  /** 是否正在流式输出 */
  streaming?: boolean;
  /** 是否被用户手动停止 */
  stopped?: boolean;
  /** 本次回答耗时（毫秒） */
  latencyMs?: number;
}

/** 流式事件回调 */
export interface ChatStreamHandlers {
  onConversation?: (payload: { conversationId: string | number; userMessageId: string | number }) => void;
  onReferences?: (references: AiReferenceVO[]) => void;
  onDelta?: (content: string) => void;
  onDone?: (result: AiChatVO) => void;
  onError?: (message: string) => void;
}
