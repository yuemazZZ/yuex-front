import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { getToken } from '@/utils/auth';
import { AiChatForm, AiChatVO, AiConversationQuery, AiConversationVO, AiMessageVO, AiStatusVO, ChatStreamHandlers } from './types';

/**
 * 查询 AI 功能状态
 *
 * @returns {*}
 */
export const getAiStatus = (): AxiosPromise<AiStatusVO> => {
  return request({
    url: '/ai/status',
    method: 'get'
  });
};

/**
 * 查询当前登录人的会话列表
 *
 * @param query 查询条件
 * @returns {*}
 */
export const listMyConversations = (query?: AiConversationQuery): AxiosPromise<AiConversationVO[]> => {
  return request({
    url: '/ai/conversation/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询会话消息
 *
 * @param conversationId 会话ID
 * @param limit 最多返回条数
 * @returns {*}
 */
export const listConversationMessages = (conversationId: string | number, limit = 100): AxiosPromise<AiMessageVO[]> => {
  return request({
    url: '/ai/conversation/' + conversationId + '/messages',
    method: 'get',
    params: { limit }
  });
};

/**
 * 删除会话（连同消息）
 *
 * @param conversationIds 会话ID，多个以英文逗号分隔
 * @returns {*}
 */
export const delConversations = (conversationIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(conversationIds) ? conversationIds.join(',') : conversationIds;
  return request({
    url: '/ai/conversation/' + ids,
    method: 'delete'
  });
};

/**
 * 非流式问答（页面默认走流式，这里保留给脚本/弱网场景）
 *
 * @param data 对话请求
 * @returns {*}
 */
export const chat = (data: AiChatForm): AxiosPromise<AiChatVO> => {
  return request({
    url: '/ai/chat',
    method: 'post',
    data
  });
};

/**
 * 流式问答（SSE over POST）
 *
 * <p>POST 场景浏览器 EventSource 不支持，这里用 fetch + ReadableStream 手工解析 SSE。
 * 后端事件：conversation → reference → delta×N → done；失败时 error。</p>
 *
 * @param data     对话请求
 * @param handlers 事件回调
 * @param signal   中断信号（点「停止」时 abort）
 */
export const chatStream = async (data: AiChatForm, handlers: ChatStreamHandlers, signal?: AbortSignal): Promise<void> => {
  const response = await fetch(`${import.meta.env.VITE_APP_BASE_API}/ai/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Authorization: 'Bearer ' + getToken(),
      clientid: import.meta.env.VITE_APP_CLIENT_ID as string
    },
    body: JSON.stringify(data),
    signal
  });

  if (!response.ok || !response.body) {
    throw new Error(await readErrorMessage(response));
  }
  // 限流、鉴权、参数校验失败时后端返回的是 R JSON 而不是 SSE，这里转成可读错误
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    throw new Error(await readErrorMessage(response));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      // 统一换行符，按空行切分 SSE 事件
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        dispatchSseEvent(buffer.slice(0, boundary), handlers);
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');
      }
    }
    // 兜底处理没有以空行结尾的最后一段
    if (buffer.trim()) {
      dispatchSseEvent(buffer, handlers);
    }
  } finally {
    reader.releaseLock();
  }
};

/**
 * 读取错误响应体，尽量给出后端返回的中文提示
 *
 * @param response 响应对象
 * @returns 错误提示
 */
const readErrorMessage = async (response: Response): Promise<string> => {
  const fallback = `AI 服务请求失败（HTTP ${response.status}）`;
  try {
    const text = await response.text();
    if (!text) {
      return fallback;
    }
    const result = JSON.parse(text);
    return result.msg || result.message || fallback;
  } catch {
    return fallback;
  }
};

/**
 * 解析并分发单个 SSE 事件
 *
 * @param rawEvent 原始事件块（形如 "event: delta\ndata: {...}"）
 * @param handlers 事件回调
 */
const dispatchSseEvent = (rawEvent: string, handlers: ChatStreamHandlers) => {
  let event = 'message';
  const dataLines: string[] = [];
  rawEvent.split('\n').forEach((line) => {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''));
    }
  });
  if (!dataLines.length) {
    return;
  }
  let payload: any = dataLines.join('\n');
  try {
    payload = JSON.parse(payload);
  } catch {
    // 纯文本 data 直接透传
  }
  switch (event) {
    case 'conversation':
      handlers.onConversation?.(payload);
      break;
    case 'reference':
      handlers.onReferences?.(payload?.references || []);
      break;
    case 'delta':
      handlers.onDelta?.(typeof payload === 'string' ? payload : payload?.content || '');
      break;
    case 'done':
      handlers.onDone?.(payload);
      break;
    case 'error':
      handlers.onError?.(payload?.message || 'AI 服务异常，请稍后重试');
      break;
    default:
      break;
  }
};
