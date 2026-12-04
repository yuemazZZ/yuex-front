<!-- 智能助手悬浮窗内容：状态、历史会话、流式对话、输入区 -->
<template>
  <div class="assistant-chat">
    <header class="assistant-head">
      <div class="head-brand">
        <span class="head-avatar" aria-hidden="true">AI</span>
        <span class="head-copy">
          <span class="head-title">智能助手</span>
          <span class="head-status" :class="statusTone">
            <span class="status-dot" aria-hidden="true"></span>
            {{ headStatusText }}
          </span>
        </span>
      </div>

      <div class="head-actions">
        <el-popover
          v-model:visible="historyVisible"
          placement="bottom-end"
          :width="300"
          :offset="8"
          :show-arrow="false"
          trigger="click"
          popper-class="assistant-history-popper"
        >
          <template #reference>
            <button type="button" class="head-btn" aria-label="历史会话" title="历史会话">
              <el-icon :size="16"><Clock /></el-icon>
            </button>
          </template>
          <AssistantHistory
            :conversations="conversations"
            :active-id="activeConversationId"
            @open="handleOpenConversation"
            @delete="handleDeleteConversation"
          />
        </el-popover>

        <button type="button" class="head-btn" aria-label="新对话" title="新对话" @click="handleNewChat">
          <el-icon :size="16"><Plus /></el-icon>
        </button>
        <button type="button" class="head-btn" aria-label="关闭智能助手" title="关闭" @click="emit('close')">
          <el-icon :size="16"><Close /></el-icon>
        </button>
      </div>
    </header>

    <div v-if="notice" class="assistant-notice" role="status">
      <el-icon class="notice-icon" :size="15"><WarningFilled /></el-icon>
      <span class="notice-text">{{ notice }}</span>
      <button v-if="statusLoadError" type="button" class="notice-retry" @click="loadStatus">重试</button>
    </div>

    <div ref="messageScrollRef" class="message-list" aria-live="polite">
      <div v-if="!messages.length" class="chat-welcome">
        <span class="welcome-badge" aria-hidden="true">AI</span>
        <h2>你好，我是智能助手</h2>
        <p>系统使用、审批流程、账号安全，都可以问我。</p>
        <div class="welcome-questions">
          <button
            v-for="question in quickQuestions"
            :key="question"
            type="button"
            class="question-chip"
            :disabled="!chatEnabled"
            @click="handleQuickAsk(question)"
          >
            {{ question }}
          </button>
        </div>
      </div>

      <div v-for="(message, index) in messages" :key="index" class="chat-message" :class="message.role">
        <div class="message-avatar" aria-hidden="true">{{ message.role === 'user' ? '我' : 'AI' }}</div>
        <div class="message-bubble">
          <div v-if="message.role === 'user'" class="message-plain" v-text="message.content"></div>
          <template v-else>
            <div v-if="!message.content && message.streaming" class="message-thinking">正在思考…</div>
            <div v-else class="message-text markdown-body" v-html="renderMarkdown(message.content)"></div>
            <span v-if="message.streaming && message.content" class="typing-cursor" aria-hidden="true"></span>
          </template>

          <div v-if="message.stopped" class="message-note">已停止生成</div>
          <div v-if="message.errorMsg" class="message-error">{{ message.errorMsg }}</div>

          <div v-if="message.references?.length" class="message-references">
            <span class="references-label">参考来源</span>
            <el-popover
              v-for="(reference, referenceIndex) in message.references"
              :key="referenceIndex"
              :width="300"
              :show-arrow="false"
              trigger="click"
              :title="reference.title"
            >
              <template #reference>
                <button type="button" class="reference-tag">{{ reference.title }} · {{ formatScore(reference.score) }}</button>
              </template>
              <div class="reference-content">{{ reference.content }}</div>
            </el-popover>
          </div>

          <div v-if="message.role === 'assistant' && message.content && !message.streaming" class="message-tools">
            <button type="button" class="tool-btn" @click="handleCopy(message.content)">复制</button>
            <span v-if="message.latencyMs" class="message-latency">{{ message.latencyMs }} ms</span>
          </div>
        </div>
      </div>
    </div>

    <div class="composer">
      <el-input
        ref="inputRef"
        v-model="inputContent"
        class="composer-input"
        type="textarea"
        :rows="2"
        resize="none"
        maxlength="4000"
        :placeholder="chatEnabled ? '输入问题，Enter 发送' : '智能助手当前不可用'"
        :disabled="!chatEnabled"
        @keydown="handleKeydown"
      />
      <div class="composer-bar">
        <span class="composer-tip">Enter 发送 · Shift + Enter 换行</span>
        <div class="composer-actions">
          <el-button v-if="sending" text size="small" :icon="Close" @click="handleStop">停止</el-button>
          <el-button
            class="send-btn"
            type="primary"
            circle
            :icon="Promotion"
            :disabled="!canSend"
            aria-label="发送"
            title="发送"
            @click="handleSend"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AssistantHistory from '@/components/assistant/AssistantHistory.vue';
import {chatStream, delConversations, getAiStatus, listConversationMessages, listMyConversations} from '@/api/ai/chat';
import type {AiConversationVO, AiStatusVO, ChatBubble} from '@/api/ai/chat/types';
import {renderMarkdown} from '@/utils/markdown';
import {Clock, Close, Plus, Promotion, WarningFilled} from '@element-plus/icons-vue';

/**
 * 用户端统一使用客户服务场景：后台若配了 `customer_service` 场景的 AI 配置就优先用它，
 * 没配则后端自动回落到默认配置（场景匹配规则见 docs/ai-module-2026-12-04.md）。
 */
const AI_SCENE = 'customer_service';

const emit = defineEmits<{
  close: [];
}>();

const status = ref<AiStatusVO>();
const statusLoaded = ref(false);
const statusLoadError = ref(false);
const conversations = ref<AiConversationVO[]>([]);
const messages = ref<ChatBubble[]>([]);
const activeConversationId = ref<string | number | null>(null);
const inputContent = ref('');
const sending = ref(false);
const historyVisible = ref(false);
const abortController = ref<AbortController>();
const messageScrollRef = ref<HTMLElement>();
const inputRef = ref<{ focus: () => void }>();

/** 首屏快捷问题 */
const quickQuestions = ['怎么修改初始密码？', '审批流程怎么发起和处理？', '站内信在哪里看？'];

/** 开关打开且默认配置有密钥时才允许发送 */
const chatEnabled = computed(() => !!status.value?.enabled && !!status.value?.configured);

/** 有内容且可用时才允许发送 */
const canSend = computed(() => chatEnabled.value && !sending.value && !!inputContent.value.trim());

/** 顶部状态文案 */
const headStatusText = computed(() => {
  if (statusLoadError.value) {
    return '连接失败';
  }
  if (!statusLoaded.value) {
    return '正在连接…';
  }
  return chatEnabled.value ? '在线 · 随时为你解答' : '当前不可用';
});

/** 顶部状态点颜色 */
const statusTone = computed(() => (chatEnabled.value ? 'is-online' : 'is-offline'));

/** 不可用 / 连接失败时的提示条 */
const notice = computed(() => {
  if (statusLoadError.value) {
    return '智能助手暂时连接不上，请稍后再试。';
  }
  if (!statusLoaded.value) {
    return '';
  }
  if (!status.value?.enabled) {
    return '智能助手暂未开启，请联系管理员开启 AI 功能。';
  }
  if (!status.value?.configured) {
    return '智能助手尚未配置完成，请联系管理员完善 AI 配置。';
  }
  return '';
});

/** 相关度转百分比 */
const formatScore = (score: number) => `${Math.max(0, Math.min(100, Math.round((score || 0) * 100)))}%`;

/** 滚动到底部 */
const scrollToBottom = async () => {
  await nextTick();
  const container = messageScrollRef.value;
  if (container) {
    container.scrollTop = container.scrollHeight;
  }
};

/** 复制回答 */
const handleCopy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制');
  } catch {
    ElMessage.error('复制失败，请手动选择文本复制');
  }
};

/** 读取 AI 功能状态（失败时保留悬浮窗并给出重试入口，不弹全局错误） */
const loadStatus = async () => {
  statusLoadError.value = false;
  statusLoaded.value = false;
  try {
    const res = await getAiStatus();
    status.value = res.data;
  } catch {
    status.value = undefined;
    statusLoadError.value = true;
  } finally {
    statusLoaded.value = true;
  }
};

/** 读取会话列表（失败不影响当前对话） */
const loadConversations = async () => {
  try {
    const res = await listMyConversations({pageNum: 1, pageSize: 50});
    conversations.value = (res as any).rows || [];
  } catch {
    // 历史会话属于辅助信息，加载失败时保留当前对话即可
  }
};

/** 新建对话 */
const handleNewChat = () => {
  if (sending.value) {
    ElMessage.warning('回答生成中，请先停止或等待完成');
    return;
  }
  activeConversationId.value = null;
  messages.value = [];
  inputContent.value = '';
  historyVisible.value = false;
};

/** 打开历史会话 */
const handleOpenConversation = async (item: AiConversationVO) => {
  if (sending.value) {
    ElMessage.warning('回答生成中，请先停止或等待完成');
    return;
  }
  historyVisible.value = false;
  try {
    const res = await listConversationMessages(item.conversationId);
    activeConversationId.value = item.conversationId;
    messages.value = (res.data || [])
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message) => ({
        role: message.role as 'user' | 'assistant',
        content: message.content,
        references: message.references,
        latencyMs: message.latencyMs,
        errorMsg: message.status === '1' ? message.errorMsg || '回答失败' : undefined
      }));
    await scrollToBottom();
  } catch {
    // 接口层已经给出错误提示，这里保持当前会话不变
  }
};

/** Enter 发送，Shift + Enter 换行 */
const handleKeydown = (event: Event | KeyboardEvent) => {
  const keyboardEvent = event as KeyboardEvent;
  if (keyboardEvent.key !== 'Enter' || keyboardEvent.shiftKey || keyboardEvent.isComposing) {
    return;
  }
  keyboardEvent.preventDefault();
  handleSend();
};

/** 点快捷问题直接提问 */
const handleQuickAsk = (question: string) => {
  if (!chatEnabled.value) {
    return;
  }
  inputContent.value = question;
  handleSend();
};

/** 发送问题（流式接收） */
const handleSend = async () => {
  const content = inputContent.value.trim();
  if (!content || sending.value || !chatEnabled.value) {
    return;
  }
  inputContent.value = '';
  sending.value = true;
  abortController.value = new AbortController();
  messages.value.push({role: 'user', content});
  const assistantIndex = messages.value.push({role: 'assistant', content: '', streaming: true}) - 1;
  await scrollToBottom();
  try {
    await chatStream(
      {conversationId: activeConversationId.value ?? undefined, content, scene: AI_SCENE},
      {
        onConversation: (payload) => {
          activeConversationId.value = payload.conversationId;
        },
        onReferences: (references) => {
          messages.value[assistantIndex].references = references;
        },
        onDelta: (delta) => {
          messages.value[assistantIndex].content += delta;
          scrollToBottom();
        },
        onDone: (result) => {
          const bubble = messages.value[assistantIndex];
          bubble.content = result.content || bubble.content;
          bubble.references = result.references || bubble.references;
          bubble.latencyMs = result.latencyMs;
          bubble.streaming = false;
          loadConversations();
        },
        onError: (message) => {
          const bubble = messages.value[assistantIndex];
          bubble.streaming = false;
          bubble.errorMsg = message;
        }
      },
      abortController.value.signal
    );
  } catch (error: any) {
    const bubble = messages.value[assistantIndex];
    bubble.streaming = false;
    if (error?.name === 'AbortError') {
      bubble.stopped = true;
    } else {
      bubble.errorMsg = error?.message || 'AI 服务异常，请稍后重试';
    }
  } finally {
    if (messages.value[assistantIndex]) {
      messages.value[assistantIndex].streaming = false;
    }
    sending.value = false;
    abortController.value = undefined;
    scrollToBottom();
  }
};

/** 停止生成 */
const handleStop = () => {
  abortController.value?.abort();
};

/** 删除会话 */
const handleDeleteConversation = async (item: AiConversationVO) => {
  if (sending.value && activeConversationId.value != null && String(activeConversationId.value) === String(item.conversationId)) {
    ElMessage.warning('回答生成中，请先停止或等待完成');
    return;
  }
  try {
    await ElMessageBox.confirm('确定删除该会话吗？删除后消息记录一并清除。', '提示', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    });
  } catch {
    return;
  }
  try {
    await delConversations(item.conversationId);
    if (activeConversationId.value != null && String(activeConversationId.value) === String(item.conversationId)) {
      handleNewChat();
    }
    await loadConversations();
    ElMessage.success('删除成功');
  } catch {
    // 接口层已经给出错误提示
  }
};

/**
 * 弹窗打开后的收尾：滚到最新消息，桌面端把焦点放进输入框（移动端不主动弹键盘）
 */
const handleOpened = () => {
  scrollToBottom();
  if (window.innerWidth > 640 && window.matchMedia('(pointer: fine)').matches) {
    nextTick(() => inputRef.value?.focus());
  }
};

onMounted(() => {
  loadStatus();
  loadConversations();
});

onBeforeUnmount(() => {
  // 组件销毁（退出登录等）时中断未完成的流式请求，避免连接悬挂
  abortController.value?.abort();
});

defineExpose({handleOpened});
</script>

<style lang="scss" scoped>
.assistant-chat {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--surface);
}

/* ---------------- 顶部 ---------------- */
.assistant-head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 14px 12px;
  border-bottom: 1px solid var(--line);
  background: linear-gradient(180deg, rgba(238, 244, 255, 0.7) 0%, rgba(255, 255, 255, 0) 100%);
}

.head-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.head-avatar {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: linear-gradient(140deg, var(--brand-600), #22d3ee);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.02em;
  box-shadow: 0 8px 18px -10px rgba(37, 99, 235, 0.7);
}

.head-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.head-title {
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.head-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  color: var(--faint);
  font-size: 12px;
  line-height: 1.3;
  white-space: nowrap;
  text-overflow: ellipsis;

  .status-dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--faint);
  }

  &.is-online .status-dot {
    background: var(--success);
    box-shadow: 0 0 0 3px rgba(14, 159, 110, 0.14);
  }

  &.is-offline .status-dot {
    background: #cbd5e1;
  }
}

.head-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
}

.head-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition:
    background-color var(--dur) var(--ease),
    color var(--dur) var(--ease);

  &:hover {
    background: var(--surface-2);
    color: var(--text);
  }

  &:active {
    transform: scale(0.94);
  }
}

/* ---------------- 提示条 ---------------- */
.assistant-notice {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  margin: 10px 14px 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(217, 119, 6, 0.08);
  color: #b45309;
  font-size: 12px;
  line-height: 1.5;
}

.notice-icon {
  flex: none;
}

.notice-text {
  flex: 1;
  min-width: 0;
}

.notice-retry {
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-600);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

/* ---------------- 消息区 ---------------- */
.message-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 14px 6px;
}

.chat-welcome {
  padding: 16px 6px 4px;
  text-align: center;

  h2 {
    margin-top: 2px;
    color: var(--text);
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  p {
    margin-top: 6px;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.6;
  }
}

.welcome-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: 0 auto 12px;
  border-radius: 14px;
  background: linear-gradient(140deg, var(--brand-600), #22d3ee);
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 12px 22px -12px rgba(37, 99, 235, 0.7);
}

.welcome-questions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
}

.question-chip {
  padding: 7px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text-2);
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color var(--dur) var(--ease),
    color var(--dur) var(--ease),
    box-shadow var(--dur) var(--ease);

  &:hover:not(:disabled) {
    border-color: var(--brand-200);
    color: var(--brand-700);
    box-shadow: var(--shadow-sm);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
}

.chat-message {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;

  &:last-child {
    margin-bottom: 4px;
  }

  &.user {
    flex-direction: row-reverse;
  }
}

.message-avatar {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 28px;
  text-align: center;
}

.chat-message.assistant .message-avatar {
  background: linear-gradient(140deg, var(--brand-600), #22d3ee);
  color: #ffffff;
}

.message-bubble {
  max-width: 84%;
  padding: 9px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  border-top-left-radius: 4px;
  background: var(--surface-2);
}

.chat-message.user .message-bubble {
  border-color: var(--brand-600);
  border-radius: 12px;
  border-top-right-radius: 4px;
  background: var(--brand-600);
  color: #ffffff;
  box-shadow: var(--shadow-brand);
}

.message-plain {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 13px;
  line-height: 1.7;
}

.message-thinking {
  color: var(--faint);
  font-size: 12px;
}

.message-note {
  margin-top: 6px;
  color: var(--faint);
  font-size: 12px;
}

.message-error {
  margin-top: 6px;
  color: var(--danger);
  font-size: 12px;
  line-height: 1.5;
}

.message-references {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.references-label {
  color: var(--faint);
  font-size: 12px;
}

.reference-tag {
  max-width: 220px;
  padding: 3px 8px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
  transition:
    border-color var(--dur) var(--ease),
    color var(--dur) var(--ease);

  &:hover {
    border-color: var(--brand-200);
    color: var(--brand-700);
  }
}

.message-tools {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  color: var(--faint);
  font-size: 12px;
}

.tool-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-600);
  font-size: 12px;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.typing-cursor {
  display: inline-block;
  width: 5px;
  height: 14px;
  margin-left: 2px;
  vertical-align: text-bottom;
  border-radius: 1px;
  background: var(--brand-500);
  animation: assistant-typing-blink 1s steps(2, start) infinite;
}

@keyframes assistant-typing-blink {
  50% {
    opacity: 0;
  }
}

.reference-content {
  max-height: 220px;
  overflow-y: auto;
  white-space: pre-wrap;
  color: var(--text-2);
  font-size: 12px;
  line-height: 1.7;
}

/* ---------------- 输入区 ---------------- */
.composer {
  flex: none;
  padding: 10px 12px 12px;
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.composer-input {
  :deep(.el-textarea__inner) {
    min-height: 58px !important;
    padding: 8px 10px;
    font-size: 13px;
    line-height: 1.65;
  }
}

.composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
}

.composer-tip {
  color: var(--faint);
  font-size: 12px;
}

.composer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
}

.send-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
}

/* ---------------- Markdown ---------------- */
.markdown-body {
  color: var(--text-2);
  font-size: 13px;
  line-height: 1.7;
  word-break: break-word;

  :deep(p.md-p) {
    margin: 0 0 6px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(strong) {
    color: var(--text);
    font-weight: 600;
  }

  :deep(em) {
    font-style: italic;
  }

  :deep(del) {
    color: var(--faint);
  }

  :deep(a) {
    color: var(--brand-600);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(h1.md-heading),
  :deep(h2.md-heading),
  :deep(h3.md-heading),
  :deep(h4.md-heading),
  :deep(h5.md-heading),
  :deep(h6.md-heading) {
    margin: 10px 0 6px;
    color: var(--text);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }

  :deep(h1.md-heading) {
    font-size: 16px;
  }

  :deep(h2.md-heading) {
    font-size: 15px;
  }

  :deep(.md-list) {
    margin: 4px 0 8px;
    padding-left: 20px;
  }

  :deep(ol.md-list) {
    list-style: decimal;
  }

  :deep(ul.md-list) {
    list-style: disc;
  }

  :deep(.md-quote) {
    margin: 6px 0;
    padding: 6px 10px;
    border-left: 3px solid var(--brand-200);
    background: var(--surface);
    color: var(--muted);
  }

  :deep(.md-hr) {
    margin: 10px 0;
    border: none;
    border-top: 1px solid var(--line);
  }

  :deep(.md-inline-code) {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--surface);
    font-family: var(--font-mono);
    font-size: 12px;
  }

  :deep(pre.md-pre) {
    margin: 6px 0;
    padding: 8px 10px;
    overflow-x: auto;
    border-radius: 8px;
    background: #0f172a;
    color: #e2e8f0;
    white-space: pre;

    code {
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.6;
    }
  }

  :deep(.md-table-wrap) {
    margin: 6px 0;
    overflow-x: auto;
  }

  :deep(.md-table) {
    min-width: 240px;
    border-collapse: collapse;
    font-size: 12px;
  }

  :deep(.md-table th),
  :deep(.md-table td) {
    padding: 4px 8px;
    border: 1px solid var(--line);
    text-align: left;
    vertical-align: top;
  }

  :deep(.md-table th) {
    background: var(--surface);
    color: var(--text);
    font-weight: 600;
  }
}

/* ---------------- 移动端 ---------------- */
@media (max-width: 640px) {
  .assistant-head {
    padding-top: calc(13px + env(safe-area-inset-top));
  }

  .head-btn {
    width: 40px;
    height: 40px;
    border-radius: 10px;
  }

  .message-list {
    padding: 14px 14px 6px;
  }

  .message-bubble {
    max-width: 88%;
  }

  .composer {
    padding-bottom: calc(12px + env(safe-area-inset-bottom));
  }

  .composer-tip {
    display: none;
  }
}
</style>
