import {defineStore} from 'pinia';
import {ref} from 'vue';

/**
 * 用户端智能助手悬浮窗状态
 *
 * <p>悬浮窗挂在 App 根部、全站单例：首页快捷入口、顶栏「智能助手」都通过本 Store
 * 打开同一个弹窗，不再跳转独立的对话页面，因此不会打断用户当前正在看的页面。</p>
 */
export const useAssistantStore = defineStore('assistant', () => {
  /** 弹窗是否展开 */
  const visible = ref(false);

  /** 打开智能助手弹窗 */
  const open = () => {
    visible.value = true;
  };

  /** 收起智能助手弹窗 */
  const close = () => {
    visible.value = false;
  };

  /** 切换展开 / 收起 */
  const toggle = () => {
    visible.value = !visible.value;
  };

  return {visible, open, close, toggle};
});
