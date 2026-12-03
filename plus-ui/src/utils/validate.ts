import type { FormItemRule } from 'element-plus';
import idCard from 'idcard';

/** 中国大陆手机号 */
export const PATTERN_MOBILE = /^1[3-9]\d{9}$/;

/** 身份证号形态（18 位）；正式合法性以 idcard.verify 为准 */
export const PATTERN_ID_CARD = /^\d{17}[\dXx]$/;

/** 强密码：8~20 位，同时包含大写字母、小写字母、数字和特殊字符（@$!%*?&） */
export const PATTERN_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/;

/**
 * 使用 idcard 包校验身份证号合法性（含校验位、生日、行政区划命中）
 * @param value 身份证号，会自动 trim 并将末位 x 转大写
 */
export function isValidIdCard(value?: string | number | null): boolean {
  if (value == null || value === '') return false;
  return idCard.verify(String(value).trim().toUpperCase());
}

/**
 * 必填规则（Element Plus 表单红星 + 非空校验）
 * @param message 提示文案
 * @param trigger 触发时机，默认 blur；下拉/上传等用 change
 */
export function requiredRule(message: string, trigger: FormItemRule['trigger'] = 'blur'): FormItemRule {
  return { required: true, message, trigger };
}

/**
 * 手机号校验规则
 * @param options.required 是否必填，默认 true
 * @param options.requiredMessage 必填提示
 */
export function mobileRules(options?: { required?: boolean; requiredMessage?: string }): FormItemRule[] {
  const { required = true, requiredMessage = '手机号不能为空' } = options ?? {};
  const rules: FormItemRule[] = [];
  if (required) {
    rules.push(requiredRule(requiredMessage, 'blur'));
  }
  rules.push({ pattern: PATTERN_MOBILE, message: '请输入正确的手机号', trigger: 'blur' });
  return rules;
}

/**
 * 身份证号校验规则（基于 idcard.verify）
 * @param options.required 是否必填，默认 true
 * @param options.requiredMessage 必填提示
 */
export function idCardRules(options?: { required?: boolean; requiredMessage?: string }): FormItemRule[] {
  const { required = true, requiredMessage = '身份证号不能为空' } = options ?? {};
  const rules: FormItemRule[] = [];
  if (required) {
    rules.push(requiredRule(requiredMessage, 'blur'));
  }
  rules.push({
    validator: (_rule, value, callback) => {
      if (value == null || String(value).trim() === '') {
        callback();
        return;
      }
      if (!isValidIdCard(value)) {
        callback(new Error('请输入正确的身份证号'));
        return;
      }
      callback();
    },
    trigger: 'blur'
  });
  return rules;
}

/**
 * 强密码校验规则（8~20 位，同时包含大写字母、小写字母、数字和特殊字符 @$!%*?&）
 * <p>用于「修改本人密码」场景（个人中心改密、初始密码强制修改页）</p>
 * @param options.required 是否必填，默认 true
 * @param options.requiredMessage 必填提示
 */
export function passwordRules(options?: { required?: boolean; requiredMessage?: string }): FormItemRule[] {
  const { required = true, requiredMessage = '新密码不能为空' } = options ?? {};
  const rules: FormItemRule[] = [];
  if (required) {
    rules.push(requiredRule(requiredMessage, 'blur'));
  }
  rules.push({
    pattern: PATTERN_PASSWORD,
    message: '密码必须包含大写字母、小写字母、数字和特殊字符（@$!%*?&），长度8~20位',
    trigger: 'blur'
  });
  return rules;
}

/**
 * 路径匹配器
 * @param {string} pattern
 * @param {string} path
 * @returns {Boolean}
 */
export function isPathMatch(pattern: string, path: string) {
  const regexPattern = pattern
    .replace(/\//g, '\\/')
    .replace(/\*\*/g, '__DOUBLE_STAR__')
    .replace(/\*/g, '[^\\/]*')
    .replace(/__DOUBLE_STAR__/g, '.*');
  const regex = new RegExp(`^${regexPattern}$`);
  return regex.test(path);
}

/**
 * 判断url是否是http或https
 * @returns {Boolean}
 * @param url
 */
export const isHttp = (url: string): boolean => {
  return url.indexOf('http://') !== -1 || url.indexOf('https://') !== -1;
};

/**
 * 判断path是否为外链
 * @param {string} path
 * @returns {Boolean}
 */
export const isExternal = (path: string) => {
  return /^(https?:|mailto:|tel:)/.test(path);
};

/**
 * @param {string} str
 * @returns {Boolean}
 */
export const validUsername = (str: string) => {
  const valid_map = ['admin', 'editor'];
  return valid_map.indexOf(str.trim()) >= 0;
};

/**
 * @param {string} url
 * @returns {Boolean}
 */
export const validURL = (url: string) => {
  const reg =
    /^(https?|ftp):\/\/([a-zA-Z0-9.-]+(:[a-zA-Z0-9.&%$-]+)*@)*((25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]?)(\.(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}|([a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+\.(com|edu|gov|int|mil|net|org|biz|arpa|info|name|pro|aero|coop|museum|[a-zA-Z]{2}))(:[0-9]+)*(\/($|[a-zA-Z0-9.,?'\\+&%$#=~_-]+))*$/;
  return reg.test(url);
};

/**
 * @param {string} str
 * @returns {Boolean}
 */
export const validLowerCase = (str: string) => {
  const reg = /^[a-z]+$/;
  return reg.test(str);
};

/**
 * @param {string} str
 * @returns {Boolean}
 */
export const validUpperCase = (str: string) => {
  const reg = /^[A-Z]+$/;
  return reg.test(str);
};

/**
 * @param {string} str
 * @returns {Boolean}
 */
export const validAlphabets = (str: string) => {
  const reg = /^[A-Za-z]+$/;
  return reg.test(str);
};

/**
 * @param {string} email
 * @returns {Boolean}
 */
export const validEmail = (email: string) => {
  const reg =
    /^(([^<>()\]\\.,;:\s@"]+(\.[^<>()\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return reg.test(email);
};

/**
 * @param {string} str
 * @returns {Boolean}
 */
export const isString = (str: any) => {
  return typeof str === 'string' || str instanceof String;
};

/**
 * @param {Array} arg
 * @returns {Boolean}
 */
export const isArray = (arg: string | string[]) => {
  if (typeof Array.isArray === 'undefined') {
    return Object.prototype.toString.call(arg) === '[object Array]';
  }
  return Array.isArray(arg);
};
