<template>
  <router-view />
  <AssistantWidget v-if="showAssistant" />
</template>

<script setup lang="ts">
import AssistantWidget from '@/components/assistant/AssistantWidget.vue';
import {useAssistantStore} from '@/stores/modules/assistant';
import {useUserStore} from '@/stores/modules/user';

const route = useRoute();
const userStore = useUserStore();
const assistantStore = useAssistantStore();

/** 登录后、且非登录/注册/强制改密页才显示悬浮智能助手 */
const showAssistant = computed(() => !!userStore.token && route.meta.assistant !== false);

/** 退出登录或进入认证页时收起弹窗，避免下次登录自动展开 */
watch(showAssistant, (visible) => {
  if (!visible) {
    assistantStore.close();
  }
});
</script>
