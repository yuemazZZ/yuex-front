import {createRouter, createWebHistory} from 'vue-router';

/**
 * 用户端路由配置
 * 只包含登录、注册、首页、个人中心、强制修改初始密码等基础页面
 */
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login.vue'),
    meta: {title: '登录', assistant: false}
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/register.vue'),
    meta: {title: '注册', assistant: false}
  },
  {
    path: '/index',
    name: 'Index',
    component: () => import('@/views/index.vue'),
    meta: {title: '首页'}
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/profile/index.vue'),
    meta: {title: '个人中心'}
  },
  // 智能助手已改为右下角悬浮窗，旧地址保留重定向，避免收藏 / 外链失效
  {
    path: '/ai/chat',
    redirect: '/index'
  },
  {
    path: '/force-change-password',
    name: 'ForceChangePassword',
    component: () => import('@/views/force-change-password/index.vue'),
    meta: {title: '修改初始密码', assistant: false}
  },
  {
    path: '/',
    redirect: '/index'
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/index'
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes
});

export default router;
