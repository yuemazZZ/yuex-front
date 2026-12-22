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

/**
 * 用户端 AI 模型选项（与后端 AiModelOptionVO 白名单字段一一对应）
 * 不包含供应商、上游模型名、地址与密钥等内部信息
 */
export interface AiModelOptionVO {
  /** 模型编码（对外唯一选择标识，创建后不可修改） */
  modelCode: string;
  /** 模型展示名称 */
  modelName: string;
  /** 模型说明（客户端选择器可见，纯文本） */
  description?: string | null;
  /** 是否支持流式输出 */
  supportsStream: boolean;
  /** 是否支持工具调用 */
  supportsTool: boolean;
  /** 是否支持图片输入（视觉理解） */
  supportsVision: boolean;
  /** 是否支持深度思考 / 推理模式 */
  supportsReasoning: boolean;
  /** 是否支持联网搜索 */
  supportsWebSearch: boolean;
  /** 上下文窗口上限（token） */
  contextWindow: number;
  /** 最大输出 token 数 */
  maxOutputTokens: number;
  /** 是否为当前场景（client_chat）的默认模型 */
  isDefault: boolean;
}
