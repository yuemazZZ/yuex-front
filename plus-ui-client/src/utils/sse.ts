import {getToken} from '@/utils/auth';
import {ElNotification} from 'element-plus';

/**
 * 初始化 SSE 连接
 */
export const initSSE = (url: string) => {
  if (import.meta.env.VITE_APP_SSE === 'false') {
    return;
  }

  url = url + '?Authorization=Bearer ' + getToken() + '&clientid=' + import.meta.env.VITE_APP_CLIENT_ID;
  const {data, error} = useEventSource(url, [], {
    autoReconnect: {
      retries: 5,
      delay: 5000,
      onFailed() {
        console.log('SSE 连接失败（已重试5次）');
      }
    }
  });

  watch(error, () => {
    console.log('SSE 连接异常:', error.value);
    error.value = null;
  });

  watch(data, () => {
    if (!data.value) return;
    ElNotification({
      title: '消息',
      message: data.value,
      type: 'success',
      duration: 3000
    });
    data.value = null;
  });
};
