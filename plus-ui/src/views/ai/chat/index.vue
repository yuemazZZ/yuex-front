<template>
  <div class="p-2 ai-chat-page">
    <el-alert v-if="status && !status.enabled" class="mb-[10px]" type="warning" :closable="false" title="AI 功能未开启">
      <template #default>
        <span>请到「参数设置」把 <code>ai.enabled</code> 改为 true；模型、密钥等参数在「AI 配置」维护。</span>
        <el-button v-hasPermi="['ai:config:list']" link type="primary" class="ml-2" @click="goConfig">去配置</el-button>
      </template>
    </el-alert>
    <el-alert
      v-else-if="status && !status.configured"
      class="mb-[10px]"
      type="warning"
      :closable="false"
      title="AI 默认配置未填密钥"
    >
      <template #default>
        <span>请到「AI 配置」给默认配置填写 api_key，否则对话会提示「AI 密钥未配置」。</span>
        <el-button v-hasPermi="['ai:config:list']" link type="primary" class="ml-2" @click="goConfig">去配置</el-button>
      </template>
    </el-alert>

    <el-row :gutter="12" class="chat-row">
      <el-col :span="5">
        <el-card shadow="hover" class="side-card">
          <template #header>
            <div class="side-header">
              <span>会话</span>
              <el-button type="primary" plain size="small" icon="Plus" @click="handleNewChat">新对话</el-button>
            </div>
          </template>
          <el-scrollbar height="calc(100vh - 245px)">
            <div v-if="!conversations.length" class="side-empty">暂无会话，点「新对话」开始</div>
            <div
              v-for="item in conversations"
              :key="item.conversationId"
              :class="['conversation-item', { 'is-active': isActive(item.conversationId) }]"
              @click="handleOpenConversation(item)"
            >
              <div class="conversation-main">
                <div class="conversation-title">{{ item.title || '新会话' }}</div>
                <div class="conversation-meta">{{ item.messageCount || 0 }} 条 · {{ formatTime(item.lastMessageTime) }}</div>
              </div>
              <el-icon class="conversation-delete" @click.stop="handleDeleteConversation(item)"><Delete /></el-icon>
            </div>
          </el-scrollbar>
        </el-card>
      </el-col>

      <el-col :span="19">
        <el-card shadow="hover" class="chat-card">
          <div ref="messageScrollRef" class="message-list">
            <div v-if="!messages.length" class="chat-welcome">
              <div class="welcome-logo">AI</div>
              <div class="welcome-title">你好，我是 AI 助手</div>
              <div class="welcome-tip">可以问我系统怎么用、审批流程怎么走、权限怎么配等问题</div>
              <div class="welcome-questions">
                <el-tag v-for="question in quickQuestions" :key="question" class="cursor-pointer" @click="handleQuickAsk(question)">
                  {{ question }}
                </el-tag>
              </div>
            </div>

            <div v-for="(message, index) in messages" :key="index" :class="['chat-message', message.role]">
              <div class="avatar">{{ message.role === 'user' ? '我' : 'AI' }}</div>
              <div class="bubble">
                <!-- 用户输入按纯文本展示；助手回答按 Markdown 渲染 -->
                <div v-if="message.role === 'user'" class="bubble-content bubble-plain" v-text="message.content"></div>
                <template v-else>
                  <div v-if="!message.content && message.streaming" class="bubble-thinking">正在思考…</div>
                  <div v-else class="bubble-content markdown-body" v-html="renderMarkdown(message.content)"></div>
                  <span v-if="message.streaming && message.content" class="typing-cursor"></span>
                </template>

                <div v-if="message.stopped" class="bubble-note">已停止生成</div>
                <div v-if="message.errorMsg" class="bubble-error">{{ message.errorMsg }}</div>

                <div v-if="message.references?.length" class="bubble-references">
                  <span class="references-label">参考来源</span>
                  <el-popover
                    v-for="(reference, referenceIndex) in message.references"
                    :key="referenceIndex"
                    width="420"
                    trigger="click"
                    :title="reference.title"
                  >
                    <template #reference>
                      <el-tag type="info" size="small" class="reference-tag">{{ reference.title }}（{{ formatScore(reference.score) }}）</el-tag>
                    </template>
                    <div class="reference-content">{{ reference.content }}</div>
                  </el-popover>
                </div>

                <div v-if="message.role === 'assistant' && message.content && !message.streaming" class="bubble-tools">
                  <el-button link size="small" icon="CopyDocument" @click="handleCopy(message.content)">复制</el-button>
                  <span v-if="message.latencyMs" class="bubble-latency">{{ message.latencyMs }} ms</span>
                </div>
              </div>
            </div>
          </div>

          <div class="chat-input">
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
            <div class="chat-actions">
              <span class="chat-status">
                <template v-if="status">模型：{{ status.model }}<template v-if="status.ragEnabled"> · 知识库检索已开启</template></template>
              </span>
              <div>
                <el-button v-if="sending" type="danger" plain icon="Close" @click="handleStop">停止</el-button>
                <el-button type="primary" icon="Promotion" :loading="sending" :disabled="!chatEnabled" @click="handleSend">发送</el-button>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="AiChat" lang="ts">
import { chatStream, delConversations, getAiStatus, listConversationMessages, listMyConversations } from '@/api/ai/chat';
import { AiConversationVO, AiStatusVO, ChatBubble } from '@/api/ai/chat/types';
import { renderMarkdown } from '@/utils/markdown';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const router = useRouter();

const status = ref<AiStatusVO>();
const conversations = ref<AiConversationVO[]>([]);
const messages = ref<ChatBubble[]>([]);
const activeConversationId = ref<string | number | null>(null);
const inputContent = ref('');
const sending = ref(false);
const abortController = ref<AbortController>();
const messageScrollRef = ref<HTMLElement>();

/** 首屏快捷问题，取系统里最常见的几类 */
const quickQuestions = ['怎么修改初始密码？', '审批流程怎么发起和处理？', '站内信在哪里看？'];

/** 只有开关打开且默认配置有密钥时才允许发送 */
const chatEnabled = computed(() => !!status.value?.enabled && !!status.value?.configured);

/** 时间格式化 */
const formatTime = (value?: string) => (value ? proxy?.parseTime(value, '{m}-{d} {h}:{i}') : '');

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
    proxy?.$modal.msgSuccess('已复制');
  } catch {
    proxy?.$modal.msgError('复制失败，请手动选择文本复制');
  }
};

/** 读取 AI 功能状态 */
const loadStatus = async () => {
  const res = await getAiStatus();
  status.value = res.data;
};

/** 读取会话列表 */
const loadConversations = async () => {
  const res = await listMyConversations({ pageNum: 1, pageSize: 50 } as any);
  conversations.value = res.rows || [];
};

/** 新建对话 */
const handleNewChat = () => {
  activeConversationId.value = null;
  messages.value = [];
  inputContent.value = '';
};

/** 打开历史会话 */
const handleOpenConversation = async (item: AiConversationVO) => {
  if (sending.value) {
    proxy?.$modal.msgWarning('回答生成中，请先停止或等待完成');
    return;
  }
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
      { conversationId: activeConversationId.value ?? undefined, content, scene: 'default' },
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
          // 刷新会话列表（标题/条数/时间会变）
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
    const bubble = messages.value[assistantIndex];
    bubble.streaming = false;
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
  await proxy?.$modal.confirm('是否确认删除该会话？删除后消息记录一并清除，无法恢复。');
  await delConversations(item.conversationId);
  if (isActive(item.conversationId)) {
    handleNewChat();
  }
  await loadConversations();
  proxy?.$modal.msgSuccess('删除成功');
};

/** 跳到 AI 配置页 */
const goConfig = () => {
  router.push('/ai/config');
};

onMounted(async () => {
  await loadStatus();
  await loadConversations();
});
</script>

<style lang="scss" scoped>
.ai-chat-page {
  .chat-row {
    height: calc(100vh - 150px);
  }

  .side-card,
  .chat-card {
    height: 100%;
    display: flex;
    flex-direction: column;

    :deep(.el-card__body) {
      flex: 1;
      min-height: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
    }
  }

  .side-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .side-empty {
    padding: 24px 12px;
    text-align: center;
    color: var(--el-text-color-secondary);
    font-size: 13px;
  }

  .conversation-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 10px 12px;
    cursor: pointer;
    border-bottom: 1px solid var(--el-border-color-lighter);

    &:hover {
      background-color: var(--el-fill-color-light);
    }

    &.is-active {
      background-color: var(--el-color-primary-light-9);
    }

    .conversation-main {
      min-width: 0;
    }

    .conversation-title {
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .conversation-meta {
      margin-top: 2px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .conversation-delete {
      flex-shrink: 0;
      color: var(--el-text-color-secondary);

      &:hover {
        color: var(--el-color-danger);
      }
    }
  }

  .message-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 16px 18px;
  }

  .chat-welcome {
    padding-top: 10vh;
    text-align: center;

    .welcome-logo {
      width: 56px;
      height: 56px;
      margin: 0 auto 12px;
      border-radius: 50%;
      background: var(--el-color-primary);
      color: #fff;
      font-weight: 600;
      line-height: 56px;
    }

    .welcome-title {
      font-size: 18px;
      font-weight: 600;
    }

    .welcome-tip {
      margin-top: 6px;
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }

    .welcome-questions {
      margin-top: 18px;
      display: flex;
      gap: 8px;
      justify-content: center;
      flex-wrap: wrap;
    }
  }

  .chat-message {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;

    &.user {
      flex-direction: row-reverse;

      .bubble {
        background-color: var(--el-color-primary-light-9);
      }
    }

    .avatar {
      flex-shrink: 0;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background-color: var(--el-fill-color-dark);
      color: var(--el-text-color-primary);
      font-size: 12px;
      line-height: 32px;
      text-align: center;
    }

    &.assistant .avatar {
      background-color: var(--el-color-primary);
      color: #fff;
    }

    .bubble {
      max-width: 82%;
      padding: 10px 14px;
      border-radius: 10px;
      background-color: var(--el-fill-color-light);
    }

    .bubble-plain {
      white-space: pre-wrap;
      word-break: break-word;
    }

    .bubble-thinking {
      color: var(--el-text-color-secondary);
      font-size: 13px;
    }

    .bubble-note {
      margin-top: 6px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .bubble-error {
      margin-top: 6px;
      font-size: 12px;
      color: var(--el-color-danger);
    }

    .bubble-tools {
      margin-top: 8px;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .bubble-references {
      margin-top: 10px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;

      .references-label {
        font-size: 12px;
        color: var(--el-text-color-secondary);
      }
    }
  }

  .typing-cursor {
    display: inline-block;
    width: 6px;
    height: 15px;
    margin-left: 2px;
    vertical-align: text-bottom;
    border-radius: 1px;
    background-color: var(--el-color-primary);
    animation: ai-typing-blink 1s steps(2, start) infinite;
  }

  @keyframes ai-typing-blink {
    50% {
      opacity: 0;
    }
  }

  /* ---------------- Markdown 渲染样式（v-html 内容需要 :deep） ---------------- */
  .markdown-body {
    white-space: normal;
    word-break: break-word;
    line-height: 1.75;
    font-size: 14px;
    color: var(--el-text-color-primary);

    :deep(p.md-p) {
      margin: 0 0 8px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    :deep(strong) {
      font-weight: 600;
    }

    :deep(em) {
      font-style: italic;
    }

    :deep(del) {
      color: var(--el-text-color-secondary);
    }

    :deep(a) {
      color: var(--el-color-primary);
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
      font-weight: 600;
      line-height: 1.4;
    }

    :deep(h1.md-heading) {
      font-size: 19px;
    }

    :deep(h2.md-heading) {
      font-size: 17px;
    }

    :deep(h3.md-heading) {
      font-size: 16px;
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
      border-left: 3px solid var(--el-color-primary-light-5);
      background-color: var(--el-fill-color);
      color: var(--el-text-color-regular);
    }

    :deep(.md-hr) {
      margin: 12px 0;
      border: none;
      border-top: 1px solid var(--el-border-color-lighter);
    }

    :deep(.md-inline-code) {
      padding: 1px 5px;
      border-radius: 4px;
      background-color: var(--el-fill-color-dark);
      font-family: Consolas, Monaco, 'Courier New', monospace;
      font-size: 13px;
    }

    :deep(pre.md-pre) {
      margin: 8px 0;
      padding: 10px 12px;
      border-radius: 6px;
      background-color: var(--el-fill-color-dark);
      overflow-x: auto;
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
      border-collapse: collapse;
      min-width: 320px;
      font-size: 13px;

      th,
      td {
        border: 1px solid var(--el-border-color);
        padding: 6px 10px;
        text-align: left;
        vertical-align: top;
      }

      th {
        background-color: var(--el-fill-color);
        font-weight: 600;
      }
    }
  }

  .reference-content {
    max-height: 260px;
    overflow-y: auto;
    white-space: pre-wrap;
    line-height: 1.6;
    font-size: 13px;
  }

  .chat-input {
    border-top: 1px solid var(--el-border-color-lighter);
    padding: 12px;

    .chat-actions {
      margin-top: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .chat-status {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }
}
</style>
