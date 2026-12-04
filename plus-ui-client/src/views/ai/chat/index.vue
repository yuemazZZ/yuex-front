<template>
  <div class="chat-page">
    <UserHeader />

    <main class="page-main">
      <header class="page-head">
        <div class="page-head-copy">
          <h1>智能助手</h1>
          <p>系统使用、审批流程、权限配置等问题，直接问我就行。</p>
        </div>
        <div class="page-head-actions">
          <el-button class="history-mobile-btn" :icon="Clock" @click="historyVisible = true">历史会话</el-button>
          <el-button type="primary" :icon="Plus" @click="handleNewChat">新对话</el-button>
        </div>
      </header>

      <el-alert
        v-if="status && !status.enabled"
        class="status-alert"
        type="warning"
        :closable="false"
        title="AI 助手暂未开启"
        description="请联系管理员在后台开启 AI 功能后再使用。"
      />
      <el-alert
        v-else-if="status && !status.configured"
        class="status-alert"
        type="warning"
        :closable="false"
        title="AI 助手尚未完成配置"
        description="请联系管理员完善 AI 配置后再使用。"
      />

      <div class="chat-layout">
        <aside class="history-panel" aria-label="历史会话">
          <div class="panel-head">
            <span>历史会话</span>
            <span class="panel-count">{{ conversations.length }}</span>
          </div>
          <div class="panel-body">
            <div v-if="!conversations.length" class="panel-empty">还没有会话，点「新对话」开始</div>
            <button
              v-for="item in conversations"
              :key="item.conversationId"
              type="button"
              class="history-item"
              :class="{ active: isActive(item.conversationId) }"
              @click="handleOpenConversation(item)"
            >
              <span class="history-item-main">
                <span class="history-item-title">{{ item.title || '新会话' }}</span>
                <span class="history-item-meta">{{ item.messageCount || 0 }} 条 · {{ formatTime(item.lastMessageTime) }}</span>
              </span>
              <el-icon class="history-item-del" @click.stop="handleDeleteConversation(item)"><Delete /></el-icon>
            </button>
          </div>
        </aside>

        <section class="chat-panel">
          <div ref="messageScrollRef" class="message-list">
            <div v-if="!messages.length" class="chat-welcome">
              <div class="welcome-badge">AI</div>
              <h2>你好，我是智能助手</h2>
              <p>可以问我系统怎么用、审批流程怎么走、权限怎么配等问题。</p>
              <div class="welcome-questions">
                <button v-for="question in quickQuestions" :key="question" type="button" class="question-chip" @click="handleQuickAsk(question)">
                  {{ question }}
                </button>
              </div>
            </div>

            <div v-for="(message, index) in messages" :key="index" class="chat-message" :class="message.role">
              <div class="message-avatar">{{ message.role === 'user' ? '我' : 'AI' }}</div>
              <div class="message-bubble">
                <div v-if="message.role === 'user'" class="message-plain" v-text="message.content"></div>
                <template v-else>
                  <div v-if="!message.content && message.streaming" class="message-thinking">正在思考…</div>
                  <div v-else class="message-text markdown-body" v-html="renderMarkdown(message.content)"></div>
                  <span v-if="message.streaming && message.content" class="typing-cursor"></span>
                </template>

                <div v-if="message.stopped" class="message-note">已停止生成</div>
                <div v-if="message.errorMsg" class="message-error">{{ message.errorMsg }}</div>

                <div v-if="message.references?.length" class="message-references">
                  <span class="references-label">参考来源</span>
                  <el-popover
                    v-for="(reference, referenceIndex) in message.references"
                    :key="referenceIndex"
                    width="380"
                    trigger="click"
                    :title="reference.title"
                  >
                    <template #reference>
                      <el-tag type="info" size="small" class="reference-tag">{{ reference.title }}（{{ formatScore(reference.score) }}）</el-tag>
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
              v-model="inputContent"
              type="textarea"
              :rows="3"
              resize="none"
              maxlength="4000"
              show-word-limit
              :placeholder="chatEnabled ? '输入问题，Enter 发送，Shift + Enter 换行' : 'AI 助手当前不可用'"
              :disabled="!chatEnabled"
              @keydown="handleKeydown"
            />
            <div class="composer-bar">
              <span class="composer-tip">
                <template v-if="status">当前模型：{{ status.model }}<template v-if="status.ragEnabled"> · 已启用知识库</template></template>
              </span>
              <div class="composer-actions">
                <el-button v-if="sending" :icon="Close" @click="handleStop">停止</el-button>
                <el-button type="primary" :icon="Promotion" :loading="sending" :disabled="!chatEnabled" @click="handleSend">发送</el-button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer class="page-footer">Copyright © 2024-2026 YueX All Rights Reserved.</footer>

    <!-- 移动端：历史会话抽屉 -->
    <el-drawer v-model="historyVisible" title="历史会话" direction="ltr" size="300px">
      <div class="drawer-history">
        <div v-if="!conversations.length" class="panel-empty">还没有会话，点「新对话」开始</div>
        <button
          v-for="item in conversations"
          :key="item.conversationId"
          type="button"
          class="history-item"
          :class="{ active: isActive(item.conversationId) }"
          @click="handleOpenConversation(item)"
        >
          <span class="history-item-main">
            <span class="history-item-title">{{ item.title || '新会话' }}</span>
            <span class="history-item-meta">{{ item.messageCount || 0 }} 条 · {{ formatTime(item.lastMessageTime) }}</span>
          </span>
          <el-icon class="history-item-del" @click.stop="handleDeleteConversation(item)"><Delete /></el-icon>
        </button>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import UserHeader from '@/components/UserHeader.vue';
import { chatStream, delConversations, getAiStatus, listConversationMessages, listMyConversations } from '@/api/ai/chat';
import type { AiConversationVO, AiStatusVO, ChatBubble } from '@/api/ai/chat/types';
import { renderMarkdown } from '@/utils/markdown';
import { Clock, Close, Delete, Plus, Promotion } from '@element-plus/icons-vue';

/**
 * 用户端统一使用客户服务场景：后台若配了 `customer_service` 场景的 AI 配置就优先用它，
 * 没配则后端自动回落到默认配置（场景匹配规则见 docs/ai-module-2026-12-04.md）。
 */
const AI_SCENE = 'customer_service';

const router = useRouter();

const status = ref<AiStatusVO>();
const conversations = ref<AiConversationVO[]>([]);
const messages = ref<ChatBubble[]>([]);
const activeConversationId = ref<string | number | null>(null);
const inputContent = ref('');
const sending = ref(false);
const historyVisible = ref(false);
const abortController = ref<AbortController>();
const messageScrollRef = ref<HTMLElement>();

/** 首屏快捷问题 */
const quickQuestions = ['怎么修改初始密码？', '审批流程怎么发起和处理？', '站内信在哪里看？'];

/** 开关打开且默认配置有密钥时才允许发送 */
const chatEnabled = computed(() => !!status.value?.enabled && !!status.value?.configured);

/** 时间格式化 */
const formatTime = (value?: string) => {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** 相关度转百分比 */
const formatScore = (score: number) => `${Math.max(0, Math.min(100, Math.round((score || 0) * 100)))}%`;

/** 当前选中会话 */
const isActive = (id: string | number) => activeConversationId.value != null && String(activeConversationId.value) === String(id);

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

/** 读取 AI 功能状态 */
const loadStatus = async () => {
  const res = await getAiStatus();
  status.value = res.data;
};

/** 读取会话列表 */
const loadConversations = async () => {
  const res = await listMyConversations({ pageNum: 1, pageSize: 50 });
  conversations.value = (res as any).rows || [];
};

/** 新建对话 */
const handleNewChat = () => {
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
  activeConversationId.value = item.conversationId;
  const res = await listConversationMessages(item.conversationId);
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
};

/** Enter 发送，Shift + Enter 换行 */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) {
    return;
  }
  event.preventDefault();
  handleSend();
};

/** 点快捷问题直接提问 */
const handleQuickAsk = (question: string) => {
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
  messages.value.push({ role: 'user', content });
  const assistantIndex = messages.value.push({ role: 'assistant', content: '', streaming: true }) - 1;
  await scrollToBottom();
  try {
    await chatStream(
      { conversationId: activeConversationId.value ?? undefined, content, scene: AI_SCENE },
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
    messages.value[assistantIndex].streaming = false;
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
  await ElMessageBox.confirm('确定删除该会话吗？删除后消息记录一并清除。', '提示', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  });
  await delConversations(item.conversationId);
  if (isActive(item.conversationId)) {
    handleNewChat();
  }
  await loadConversations();
  ElMessage.success('删除成功');
};

onMounted(async () => {
  await loadStatus();
  await loadConversations();
});
</script>

<style lang="scss" scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: var(--bg);
}

.page-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 32px 24px 48px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.page-head-copy {
  h1 {
    color: var(--text);
    font-size: var(--text-2xl);
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  p {
    margin-top: 6px;
    color: var(--muted);
    font-size: var(--text-md);
  }
}

.page-head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}

.history-mobile-btn {
  display: none;
}

.status-alert {
  border-radius: var(--radius-md);
}

/* ---------------- 主体：历史会话 + 对话区 ---------------- */
.chat-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 16px;
  height: calc(100vh - 268px);
  min-height: 520px;
}

.history-panel,
.chat-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--line);
  color: var(--text);
  font-size: var(--text-sm);
  font-weight: 600;

  .panel-count {
    padding: 0 8px;
    border-radius: var(--radius-pill);
    background: var(--brand-50);
    color: var(--brand-600);
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
  }
}

.panel-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px;
}

.panel-empty {
  padding: 32px 12px;
  color: var(--faint);
  font-size: var(--text-xs);
  text-align: center;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color var(--dur) var(--ease);

  &:hover {
    background: var(--surface-2);
  }

  &.active {
    background: var(--brand-50);
  }
}

.history-item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.history-item-title {
  overflow: hidden;
  color: var(--text-2);
  font-size: var(--text-sm);
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-item-meta {
  color: var(--faint);
  font-size: 11px;
}

.history-item-del {
  flex: none;
  color: var(--faint);
  opacity: 0;
  transition: opacity var(--dur) var(--ease);

  &:hover {
    color: var(--danger);
  }
}

.history-item:hover .history-item-del,
.history-item.active .history-item-del {
  opacity: 1;
}

/* ---------------- 消息区 ---------------- */
.message-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px;
}

.chat-welcome {
  padding-top: 8vh;
  text-align: center;

  .welcome-badge {
    width: 52px;
    height: 52px;
    margin: 0 auto 14px;
    border-radius: 16px;
    background: linear-gradient(135deg, var(--brand-600), #22d3ee);
    color: #fff;
    font-size: 16px;
    font-weight: 700;
    line-height: 52px;
    box-shadow: var(--shadow-brand);
  }

  h2 {
    color: var(--text);
    font-size: var(--text-lg);
    font-weight: 600;
  }

  p {
    margin-top: 6px;
    color: var(--muted);
    font-size: var(--text-sm);
  }
}

.welcome-questions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
}

.question-chip {
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text-2);
  font-size: var(--text-sm);
  cursor: pointer;
  transition:
    border-color var(--dur) var(--ease),
    color var(--dur) var(--ease),
    box-shadow var(--dur) var(--ease);

  &:hover {
    border-color: var(--brand-200);
    color: var(--brand-600);
    box-shadow: var(--shadow-sm);
  }
}

.chat-message {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;

  &.user {
    flex-direction: row-reverse;
  }
}

.message-avatar {
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  line-height: 32px;
  text-align: center;
}

.chat-message.assistant .message-avatar {
  background: linear-gradient(135deg, var(--brand-600), #22d3ee);
  color: #fff;
}

.message-bubble {
  max-width: 82%;
  padding: 10px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  box-shadow: var(--shadow-sm);
}

.chat-message.user .message-bubble {
  background: var(--brand-600);
  color: #fff;
}

.message-plain {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: var(--text-md);
  line-height: 1.7;
}

.message-thinking {
  color: var(--faint);
  font-size: var(--text-sm);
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
}

.message-references {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 10px;

  .references-label {
    color: var(--faint);
    font-size: 12px;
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
  width: 6px;
  height: 15px;
  margin-left: 2px;
  vertical-align: text-bottom;
  border-radius: 1px;
  background: var(--brand-500);
  animation: chat-typing-blink 1s steps(2, start) infinite;
}

@keyframes chat-typing-blink {
  50% {
    opacity: 0;
  }
}

.reference-content {
  max-height: 240px;
  overflow-y: auto;
  white-space: pre-wrap;
  font-size: 13px;
  line-height: 1.6;
}

/* ---------------- 输入区 ---------------- */
.composer {
  padding: 12px 16px 16px;
  border-top: 1px solid var(--line);

  .composer-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 10px;
  }

  .composer-tip {
    color: var(--faint);
    font-size: 12px;
  }

  .composer-actions {
    display: flex;
    gap: 8px;
    flex: none;
  }
}

/* ---------------- Markdown 渲染 ---------------- */
.markdown-body {
  white-space: normal;
  word-break: break-word;
  color: var(--text-2);
  font-size: var(--text-md);
  line-height: 1.75;

  :deep(p.md-p) {
    margin: 0 0 8px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(strong) {
    font-weight: 600;
    color: var(--text);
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
    margin: 12px 0 8px;
    color: var(--text);
    font-weight: 600;
    line-height: 1.4;
  }

  :deep(h1.md-heading) {
    font-size: 18px;
  }

  :deep(h2.md-heading) {
    font-size: 17px;
  }

  :deep(h3.md-heading) {
    font-size: 15px;
  }

  :deep(h4.md-heading),
  :deep(h5.md-heading),
  :deep(h6.md-heading) {
    font-size: 14px;
  }

  :deep(.md-list) {
    margin: 4px 0 10px;
    padding-left: 22px;

    li {
      margin: 3px 0;
    }
  }

  :deep(ol.md-list) {
    list-style: decimal;
  }

  :deep(ul.md-list) {
    list-style: disc;
  }

  :deep(.md-quote) {
    margin: 8px 0;
    padding: 6px 12px;
    border-left: 3px solid var(--brand-200);
    background: var(--surface);
    color: var(--muted);
  }

  :deep(.md-hr) {
    margin: 12px 0;
    border: none;
    border-top: 1px solid var(--line);
  }

  :deep(.md-inline-code) {
    padding: 1px 5px;
    border-radius: 4px;
    background: var(--surface);
    font-family: Consolas, Monaco, 'Courier New', monospace;
    font-size: 13px;
  }

  :deep(pre.md-pre) {
    margin: 8px 0;
    padding: 10px 12px;
    overflow-x: auto;
    border-radius: var(--radius-sm);
    background: #0f172a;
    color: #e2e8f0;
    white-space: pre;

    code {
      font-family: Consolas, Monaco, 'Courier New', monospace;
      font-size: 13px;
      line-height: 1.6;
    }
  }

  :deep(.md-table-wrap) {
    margin: 8px 0;
    overflow-x: auto;
  }

  :deep(.md-table) {
    min-width: 320px;
    border-collapse: collapse;
    font-size: 13px;

    th,
    td {
      padding: 6px 10px;
      border: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
    }

    th {
      background: var(--surface);
      color: var(--text);
      font-weight: 600;
    }
  }
}

.drawer-history {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.page-footer {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 24px 24px;
  color: var(--faint);
  font-size: 12px;
  text-align: center;
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 960px) {
  .chat-layout {
    grid-template-columns: minmax(0, 1fr);
    height: calc(100vh - 210px);
    min-height: 460px;
  }

  .history-panel {
    display: none;
  }

  .history-mobile-btn {
    display: inline-flex;
  }
}

@media (max-width: 720px) {
  .page-main {
    padding: 20px 16px 32px;
  }

  .page-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .page-head-copy h1 {
    font-size: 22px;
  }

  .page-head-actions {
    width: 100%;

    .el-button {
      flex: 1;
    }
  }

  .message-list {
    padding: 14px;
  }

  .message-bubble {
    max-width: 88%;
  }

  .composer {
    padding: 10px 12px 12px;
  }

  .composer-tip {
    display: none;
  }
}
</style>
