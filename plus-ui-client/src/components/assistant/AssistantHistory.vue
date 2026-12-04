<!-- 智能助手悬浮窗内的历史会话列表 -->
<template>
  <div class="assistant-history">
    <div class="history-head">
      <span>历史会话</span>
      <span class="history-count">{{ conversations.length }}</span>
    </div>

    <div v-if="!conversations.length" class="history-empty">还没有历史会话，发一条消息就会自动保存</div>

    <div v-else class="history-list">
      <div
        v-for="item in conversations"
        :key="item.conversationId"
        class="history-item"
        :class="{ active: isActive(item.conversationId) }"
      >
        <button type="button" class="history-open" @click="emit('open', item)">
          <span class="history-title">{{ item.title || '新会话' }}</span>
          <span class="history-meta">{{ item.messageCount || 0 }} 条 · {{ formatTime(item.lastMessageTime) }}</span>
        </button>
        <button type="button" class="history-del" aria-label="删除会话" title="删除会话" @click.stop="emit('delete', item)">
          <el-icon :size="14"><Delete /></el-icon>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {AiConversationVO} from '@/api/ai/chat/types';
import {Delete} from '@element-plus/icons-vue';

const props = defineProps<{
  /** 历史会话列表 */
  conversations: AiConversationVO[];
  /** 当前打开的会话 ID */
  activeId: string | number | null;
}>();

const emit = defineEmits<{
  open: [item: AiConversationVO];
  delete: [item: AiConversationVO];
}>();

/** 当前是否选中该会话 */
const isActive = (id: string | number): boolean => props.activeId != null && String(props.activeId) === String(id);

/** 最近消息时间：MM-DD HH:mm */
const formatTime = (value?: string): string => {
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
</script>

<style lang="scss" scoped>
.assistant-history {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 2px 8px;
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
}

.history-count {
  padding: 0 7px;
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
}

.history-empty {
  padding: 22px 8px;
  color: var(--faint);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 300px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: var(--radius-sm);
  transition: background-color var(--dur) var(--ease);

  &:hover {
    background: var(--surface-2);
  }

  &.active {
    background: var(--brand-50);
  }
}

.history-open {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 7px 8px;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.history-title {
  overflow: hidden;
  color: var(--text-2);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-meta {
  color: var(--faint);
  font-size: 12px;
  line-height: 1.4;
}

.history-del {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin-right: 4px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--faint);
  cursor: pointer;
  opacity: 0;
  transition:
    opacity var(--dur) var(--ease),
    color var(--dur) var(--ease),
    background-color var(--dur) var(--ease);

  &:hover {
    background: #fef2f2;
    color: var(--danger);
  }
}

.history-item:hover .history-del,
.history-item.active .history-del {
  opacity: 1;
}

@media (hover: none) {
  .history-del {
    opacity: 1;
  }
}
</style>
