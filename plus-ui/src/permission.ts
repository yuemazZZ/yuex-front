import { to as tos } from 'await-to-js';
import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import router from './router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, setToken } from '@/utils/auth';
import { isHttp, isPathMatch } from '@/utils/validate';
import { isRelogin } from '@/utils/request';
import { useUserStore } from '@/store/modules/user';
import { useSettingsStore } from '@/store/modules/settings';
import { usePermissionStore } from '@/store/modules/permission';
import { ElMessage } from 'element-plus/es';

NProgress.configure({ showSpinner: false });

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

const whiteList = ['/login', '/register', '/social-callback', '/register*', '/register/*'];

const isWhiteList = (path: string) => {
  return whiteList.some((pattern) => isPathMatch(pattern, path));
};

/** 强制修改初始密码页路径 */
const FORCE_PWD_PATH = '/force-change-password';
/** 动态路由是否已生成（强制改密期间会跳过生成，改密成功后需补生成） */
let routesLoaded = false;

/**
 * 生成并挂载动态路由
 */
const loadDynamicRoutes = async (): Promise<void> => {
  const accessRoutes = await usePermissionStore().generateRoutes();
  // 根据roles权限生成可访问的路由表
  accessRoutes.forEach((route) => {
    if (!isHttp(route.path)) {
      router.addRoute(route); // 动态添加可访问路由表
    }
  });
  routesLoaded = true;
};

/**
 * 强制修改初始密码路由拦截
 * @param to 目标路由
 * @param next 路由跳转回调
 * @returns 'handled' 已处理跳转，调用方直接 return；'forced' 处于强制改密态且目标就是改密页；'pass' 无需拦截
 */
const checkForceChangePwd = (to: RouteLocationNormalized, next: NavigationGuardNext): 'handled' | 'forced' | 'pass' => {
  if (useUserStore().needChangePwd) {
    // 强制改密态：除改密页外一律重定向到改密页
    if (to.path !== FORCE_PWD_PATH) {
      next({ path: FORCE_PWD_PATH });
      return 'handled';
    }
    return 'forced';
  }
  // 非强制改密态访问改密页 → 回首页
  if (to.path === FORCE_PWD_PATH) {
    next({ path: '/' });
    return 'handled';
  }
  return 'pass';
};

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title as string);
    /* has token*/
    if (to.path === '/login') {
      next({ path: '/' });
      NProgress.done();
    } else if (isWhiteList(to.path)) {
      next();
    } else {
      if (useUserStore().roles.length === 0) {
        isRelogin.show = true;
        // 判断当前用户是否已拉取完user_info信息
        const [err] = await tos(useUserStore().getInfo());
        if (err) {
          await useUserStore().logout();
          ElMessage.error(err);
          next({ path: '/' });
        } else {
          isRelogin.show = false;
          // 强制改密态：菜单接口会被后端 602 拦截，不生成动态路由，只放行改密页
          const forceCheck = checkForceChangePwd(to, next);
          if (forceCheck === 'handled') return;
          if (forceCheck === 'forced') {
            next();
            return;
          }
          await loadDynamicRoutes();
          // @ts-expect-error hack方法 确保addRoutes已完成
          next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string }); // hack方法 确保addRoutes已完成
        }
      } else {
        // 强制改密态 / 改密成功后首次进入业务页（强制期间未生成动态路由）统一在此处理
        const forceCheck = checkForceChangePwd(to, next);
        if (forceCheck === 'handled') return;
        if (forceCheck === 'forced') {
          next();
          return;
        }
        if (!routesLoaded) {
          // 强制改密期间跳过了动态路由生成，这里补齐后再进入目标页（否则菜单/页面会缺失）
          await loadDynamicRoutes();
          // @ts-expect-error hack方法 确保addRoutes已完成
          next({ path: to.path, replace: true, params: to.params, query: to.query, hash: to.hash, name: to.name as string }); // hack方法 确保addRoutes已完成
          return;
        }
        next();
      }
    }
  } else {
    // 没有token
    if (isWhiteList(to.path)) {
      // 在免登录白名单，直接进入
      next();
    } else {
      const redirect = encodeURIComponent(to.fullPath || '/');
      next(`/login?redirect=${redirect}`); // 否则全部重定向到登录页
      NProgress.done();
    }
  }
});

router.afterEach(() => {
  NProgress.done();
});
