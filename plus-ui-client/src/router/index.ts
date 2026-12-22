import {createRouter, createWebHistory} from 'vue-router';

/**
 * 用户端路由配置
 * 只包含登录、注册、首页、AI 模型、个人中心、强制修改初始密码等基础页面
 */
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login.vue'),
    meta: {title: '登录'}
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/register.vue'),
    meta: {title: '注册'}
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
    path: '/ai-models',
    name: 'AiModels',
    component: () => import('@/views/ai-models/index.vue'),
    meta: {title: 'AI 模型'}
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
