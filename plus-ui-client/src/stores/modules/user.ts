import {defineStore} from 'pinia';
import {ref} from 'vue';
import {getToken, removeToken, setToken} from '@/utils/auth';
import {getInfo as getUserInfo, login as loginApi, logout as logoutApi} from '@/api/login';
import type {LoginData} from '@/api/types';
import defAva from '@/assets/images/profile.jpg';

/**
 * 用户状态管理 Store
 */
export const useUserStore = defineStore('user', () => {
  /** Token */
  const token = ref(getToken());
  /** 用户名 */
  const username = ref('');
  /** 用户昵称 */
  const nickName = ref('');
  /** 头像 */
  const avatar = ref('');
  /** 用户类型（sys_user / app_user） */
  const userType = ref('');
  /** 角色列表 */
  const roles = ref<string[]>([]);
  /** 权限列表 */
  const permissions = ref<string[]>([]);
  /** 是否需要强制修改初始密码（登录响应 / getInfo 返回） */
  const needChangePwd = ref(false);

  /**
   * 用户端登录
   * @param userInfo 登录信息
   */
  const login = async (userInfo: LoginData): Promise<void> => {
    const res = await loginApi(userInfo);
    const data = res.data;
    setToken(data.access_token);
    token.value = data.access_token;
    username.value = userInfo.username || '';
    userType.value = data.user_type || '';
    needChangePwd.value = data.needChangePwd === true;
  };

  /**
   * 获取用户信息（与管理端返回结构一致：{ user, roles, permissions }）
   */
  const getInfo = async (): Promise<void> => {
    const res = await getUserInfo();
    const data = res.data;
    const user = data.user;
    nickName.value = user.nickName;
    // 头像为空时使用默认图片
    avatar.value = user.avatar == '' || user.avatar == null ? defAva : user.avatar;
    username.value = user.userName;
    userType.value = user.userType;
    // 刷新页面后靠 getInfo 恢复强制改密状态
    needChangePwd.value = data.needChangePwd === true;
    if (data.roles && data.roles.length > 0) {
      roles.value = data.roles;
      permissions.value = data.permissions;
    }
  };

  /**
   * 用户端退出登录
   */
  const logout = async (): Promise<void> => {
    await logoutApi();
    token.value = '';
    username.value = '';
    nickName.value = '';
    avatar.value = '';
    userType.value = '';
    roles.value = [];
    permissions.value = [];
    needChangePwd.value = false;
    removeToken();
  };

  /**
   * 更新头像
   * @param value 头像地址
   */
  const setAvatar = (value: string) => {
    avatar.value = value;
  };

  return {
    token, username, nickName, avatar, userType, roles, permissions, needChangePwd,
    login, getInfo, logout, setAvatar
  };
});
