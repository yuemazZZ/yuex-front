/**
 * 注册表单
 */
export type RegisterForm = {
  phonenumber: string;
  password: string;
  confirmPassword?: string;
  code?: string;
  uuid?: string;
  userType?: string;
};

/**
 * 登录请求参数
 */
export interface LoginData {
  username?: string;
  password?: string;
  rememberMe?: boolean;
  code?: string;
  uuid?: string;
  clientId: string;
  grantType: string;
}

/**
 * 登录响应
 */
export interface LoginResult {
  access_token: string;
  user_type?: string;
  /** 是否需要强制修改初始密码（为 true 时前端必须引导用户先改密） */
  needChangePwd?: boolean;
}

/**
 * 验证码响应
 */
export interface VerifyCodeResult {
  captchaEnabled: boolean;
  uuid?: string;
  img?: string;
}

/**
 * 个人中心用户信息（与后端 ProfileUserVo 对应）
 */
export interface ProfileUserVO {
  userId: string | number;
  userName: string;
  nickName: string;
  userType: string;
  email: string;
  phonenumber: string;
  sex: string;
  avatar: string;
  loginIp?: string;
  loginDate?: string;
  deptName?: string;
  createTime?: string;
}

/**
 * 个人资料表单
 */
export interface ProfileForm {
  nickName: string;
  phonenumber?: string | null;
  email?: string | null;
  sex: string;
}

/**
 * 修改密码表单
 */
export interface ResetPwdForm {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}
