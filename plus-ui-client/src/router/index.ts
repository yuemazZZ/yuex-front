import {createRouter, createWebHistory} from 'vue-router';

/**
 * 用户端路由配置
 * 只包含登录、注册、首页、个人中心、强制修改初始密码等基础页面
 */
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login.vue')
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/register.vue')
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
  {
    path: '/ai/chat',
    name: 'AiChat',
    component: () => import('@/views/ai/chat/index.vue'),
    meta: {title: '智能助手'}
  },
  {
    path: '/force-change-password',
    name: 'ForceChangePassword',
    component: () => import('@/views/force-change-password/index.vue'),
    meta: {title: '修改初始密码'}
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
