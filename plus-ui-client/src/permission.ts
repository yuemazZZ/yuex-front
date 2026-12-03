import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import {getToken, setToken} from '@/utils/auth';
import {useUserStore} from '@/stores/modules/user';

NProgress.configure({showSpinner: false});

/** 从 URL 参数中提取跨端口跳转携带的 token */
const urlParams = new URLSearchParams(window.location.search);
const xToken = urlParams.get('x_token');
if (xToken) {
  setToken(xToken);
  // 清理 URL 中的 token 参数
  const url = new URL(window.location.href);
  url.searchParams.delete('x_token');
  window.history.replaceState({}, '', url.pathname + url.search + url.hash);
}

/** 无需登录即可访问的路由白名单 */
const whiteList = ['/login', '/register'];

/** 强制修改初始密码页面路径 */
const FORCE_PWD_PATH = '/force-change-password';

router.beforeEach(async (to, _from, next) => {
  NProgress.start();

  if (getToken()) {
    // 已登录
    if (to.path === '/login') {
      // 已登录用户访问登录页 → 重定向到首页
      next({path: '/'});
      NProgress.done();
    } else {
      const userStore = useUserStore();
      // 未拉取用户信息则先获取
      if (userStore.roles.length === 0) {
        try {
          await userStore.getInfo();
        } catch {
          // 获取失败则退出登录
          await userStore.logout();
          next(`/login?redirect=${encodeURIComponent(to.fullPath || '/')}`);
          return;
        }
      }
      // 密码为系统初始密码时，强制跳转到修改密码页，未改密前不允许访问其它页面
      if (userStore.needChangePwd && to.path !== FORCE_PWD_PATH) {
        next({path: FORCE_PWD_PATH});
        NProgress.done();
        return;
      }
      // 已不是强制态（例如改密成功）却访问强制改密页 → 回首页
      if (!userStore.needChangePwd && to.path === FORCE_PWD_PATH) {
        next({path: '/'});
        NProgress.done();
        return;
      }
      next();
    }
  } else {
    // 未登录
    if (whiteList.includes(to.path)) {
      // 白名单页面直接放行
      next();
    } else {
      // 其他页面重定向到登录页
      next(`/login?redirect=${encodeURIComponent(to.fullPath || '/')}`);
      NProgress.done();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});
