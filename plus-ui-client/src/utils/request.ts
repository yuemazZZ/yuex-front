import axios, {AxiosResponse, InternalAxiosRequestConfig} from 'axios';
import {getToken, removeToken} from '@/utils/auth';
import {decryptBase64, decryptWithAes, encryptBase64, encryptWithAes, generateAesKey} from '@/utils/crypto';
import {decrypt, encrypt} from '@/utils/jsencrypt';
import router from '@/router';

/** 接口加密：传输 AES 密钥的请求/响应头名 */
const encryptHeader = 'encrypt-key';

/** 是否正在显示重新登录弹窗 */
export const isRelogin = {show: false};

// 创建 axios 实例
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API,
  timeout: 50000,
  transitional: {
    clarifyTimeoutError: true
  }
});

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 是否需要 token（默认需要）
    const isToken = config.headers?.isToken === false;
    if (getToken() && !isToken) {
      config.headers['Authorization'] = 'Bearer ' + getToken();
    }
    // 设置客户端 ID
    config.headers['clientid'] = import.meta.env.VITE_APP_CLIENT_ID;
    // 接口加密：仅对标记了 isEncrypt 的 POST/PUT 生效，且需 VITE_APP_ENCRYPT=true
    if (import.meta.env.VITE_APP_ENCRYPT === 'true' && config.headers?.isEncrypt === 'true'
      && (config.method === 'post' || config.method === 'put')) {
      // 生成一个 AES 密钥，用 RSA / SM2 公钥加密后放入请求头
      const aesKey = generateAesKey();
      config.headers[encryptHeader] = encrypt(encryptBase64(aesKey));
      // 请求体用 AES 加密
      config.data = typeof config.data === 'object'
        ? encryptWithAes(JSON.stringify(config.data), aesKey)
        : encryptWithAes(config.data, aesKey);
    }
    return config;
  },
  (error: any) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
service.interceptors.response.use(
  (res: AxiosResponse) => {
    // 接口加密：响应头带 encrypt-key 时，先用 RSA / SM2 私钥解出 AES 密钥，再解响应报文
    if (import.meta.env.VITE_APP_ENCRYPT === 'true') {
      const keyStr = res.headers[encryptHeader];
      if (keyStr != null && keyStr !== '') {
        const base64Str = decrypt(keyStr);
        const aesKey = decryptBase64(base64Str.toString());
        res.data = JSON.parse(decryptWithAes(res.data, aesKey));
      }
    }
    const code = res.data.code || 200;
    const msg = res.data.msg || '系统错误';
    // 静默请求（如探测系统参数）不弹任何提示，由调用方自行兜底
    const isSilent = res.config.headers?.isSilent === 'true';

    if (code === 401) {
      if (!isRelogin.show) {
        isRelogin.show = true;
        ElMessageBox.confirm('登录状态已过期，您可以继续留在该页面，或者重新登录', '系统提示', {
          confirmButtonText: '重新登录',
          cancelButtonText: '取消',
          type: 'warning'
        }).then(() => {
          isRelogin.show = false;
          removeToken();
          router.replace({
            path: '/login',
            query: {redirect: encodeURIComponent(router.currentRoute.value.fullPath || '/')}
          });
        }).catch(() => {
          isRelogin.show = false;
        });
      }
      return Promise.reject('无效的会话，或者会话已过期，请重新登录。');
    } else if (code === 602) {
      // 密码为系统初始密码：强制引导到修改密码页，未改密前后端会拦截其它接口
      if (!isSilent) {
        ElMessage.warning(msg);
      }
      if (router.currentRoute.value.path !== '/force-change-password') {
        router.replace('/force-change-password');
      }
      return Promise.reject(new Error(msg));
    } else if (code === 500) {
      if (!isSilent) {
        ElMessage({message: msg, type: 'error'});
      }
      return Promise.reject(new Error(msg));
    } else if (code !== 200) {
      if (!isSilent) {
        ElNotification.error({title: msg});
      }
      return Promise.reject('error');
    } else {
      return Promise.resolve(res.data);
    }
  },
  (error: any) => {
    // 静默请求不弹错误提示，交给调用方兜底
    if (error?.config?.headers?.isSilent === 'true') {
      return Promise.reject(error);
    }
    let {message} = error;
    if (message === 'Network Error') {
      message = '后端接口连接异常';
    } else if (message.includes('timeout')) {
      message = '系统接口请求超时';
    }
    ElMessage({message: message, type: 'error', duration: 5 * 1000});
    return Promise.reject(error);
  }
);

export default service;
