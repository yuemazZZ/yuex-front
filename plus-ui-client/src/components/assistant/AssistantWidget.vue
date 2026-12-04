<!-- 全站悬浮智能助手：右下角入口 + 非模态弹窗（固定定位，不占页面布局、不打断当前页面） -->
<template>
  <div class="assistant-widget">
    <Transition name="assistant-pop">
      <section
        v-show="isOpen"
        id="assistant-panel"
        class="assistant-panel"
        role="dialog"
        aria-label="智能助手"
        :aria-modal="isMobile"
      >
        <AssistantChat v-if="everOpened" ref="chatRef" @close="closeAssistant" />
      </section>
    </Transition>

    <el-tooltip :content="isOpen ? '收起智能助手' : '智能助手'" placement="left" :offset="10" :show-after="300">
      <button
        type="button"
        class="assistant-launcher"
        :class="{'is-open': isOpen}"
        :aria-label="isOpen ? '收起智能助手' : '打开智能助手'"
        aria-controls="assistant-panel"
        :aria-expanded="isOpen"
        @click="toggleAssistant"
      >
        <el-icon :size="25" aria-hidden="true">
          <Close v-if="isOpen" />
          <ChatDotRound v-else />
        </el-icon>
      </button>
    </el-tooltip>
  </div>
</template>

<script setup lang="ts">
import AssistantChat from '@/components/assistant/AssistantChat.vue';
import {useAssistantStore} from '@/stores/modules/assistant';
import {ChatDotRound, Close} from '@element-plus/icons-vue';

const assistantStore = useAssistantStore();
const chatRef = ref<InstanceType<typeof AssistantChat>>();

/** 弹窗是否展开 */
const isOpen = computed(() => assistantStore.visible);

/** 首次打开后才挂载对话内容：避免每个页面都请求 AI 状态 / 会话列表 */
const everOpened = ref(false);

/** 移动端全屏弹窗时锁住背后页面滚动 */
const isMobile = useMediaQuery('(max-width: 640px)');
const bodyScrollLock = useScrollLock(document.body);

const openAssistant = () => assistantStore.open();
const closeAssistant = () => assistantStore.close();
const toggleAssistant = () => assistantStore.toggle();

watch(
  () => isOpen.value,
  async (open) => {
    if (!open) {
      return;
    }
    everOpened.value = true;
    await nextTick();
    chatRef.value?.handleOpened();
  }
);

watch(
  [() => isOpen.value, isMobile],
  ([open, mobile]) => {
    bodyScrollLock.value = open && mobile;
  },
  {immediate: true}
);

/** 当前是否有可见的 Element Plus 浮层（隐藏的 tooltip 占位不算） */
const hasVisiblePopper = (): boolean =>
  Array.from(document.querySelectorAll<HTMLElement>('.el-popper')).some((popper) => {
    const style = getComputedStyle(popper);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  });

/** Esc 收起弹窗；有 Element Plus 弹层（确认框 / 下拉等）时让它们先处理 */
useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !isOpen.value) {
    return;
  }
  if (document.querySelector('.el-overlay') || hasVisiblePopper()) {
    return;
  }
  assistantStore.close();
});

onBeforeUnmount(() => {
  bodyScrollLock.value = false;
  assistantStore.close();
});
</script>

<style lang="scss" scoped>
.assistant-widget {
  --assistant-launcher-size: 56px;
  --assistant-gap: 24px;
}

/* ---------------- 悬浮入口 ---------------- */
.assistant-launcher {
  position: fixed;
  right: var(--assistant-gap);
  bottom: calc(var(--assistant-gap) + env(safe-area-inset-bottom));
  z-index: 1500;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--assistant-launcher-size);
  height: var(--assistant-launcher-size);
  padding: 0;
  border: 0;
  border-radius: 18px;
  background: linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #1e40af 100%);
  color: #ffffff;
  box-shadow:
    0 16px 32px -12px rgba(37, 99, 235, 0.65),
    0 2px 8px rgba(15, 23, 42, 0.14);
  cursor: pointer;
  transition:
    transform 180ms var(--ease),
    box-shadow 180ms var(--ease),
    opacity 180ms var(--ease);

  &:hover {
    transform: translateY(-2px) scale(1.03);
    box-shadow:
      0 22px 40px -14px rgba(37, 99, 235, 0.7),
      0 4px 12px rgba(15, 23, 42, 0.16);
  }

  &:active {
    transform: scale(0.96);
  }

  &:focus-visible {
    outline: 3px solid rgba(37, 99, 235, 0.35);
    outline-offset: 3px;
  }

  &.is-open {
    background: var(--surface);
    color: var(--text-2);
    box-shadow: var(--shadow-md);

    &:hover {
      color: var(--text);
    }
  }
}

/* ---------------- 弹窗 ---------------- */
.assistant-panel {
  position: fixed;
  right: var(--assistant-gap);
  bottom: calc(var(--assistant-gap) + var(--assistant-launcher-size) + 12px);
  z-index: 1500;
  display: flex;
  flex-direction: column;
  width: 400px;
  height: min(660px, calc(100vh - 120px));
  height: min(660px, calc(100dvh - 120px));
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 20px;
  background: var(--surface);
  box-shadow:
    0 32px 72px -32px rgba(15, 23, 42, 0.38),
    0 10px 30px -20px rgba(15, 23, 42, 0.22);
  transform-origin: bottom right;
}

/* 展开 / 收起 */
.assistant-pop-enter-active,
.assistant-pop-leave-active {
  transition:
    opacity 220ms var(--ease),
    transform 220ms var(--ease);
}

.assistant-pop-enter-from,
.assistant-pop-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.96);
}

/* ---------------- 响应式 ---------------- */
@media (max-width: 640px) {
  .assistant-widget {
    --assistant-gap: 16px;
  }

  .assistant-panel {
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1900;
    width: auto;
    height: 100vh;
    height: 100dvh;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    transform-origin: center;
  }

  .assistant-pop-enter-from,
  .assistant-pop-leave-to {
    transform: translateY(24px);
  }

  .assistant-launcher.is-open {
    visibility: hidden;
    pointer-events: none;
    opacity: 0;
  }
}
</style>
