import {getRegisterEnabled} from '@/api/config';

/**
 * 注册开关缓存：同一页面生命周期内只请求一次，避免登录页/注册页重复查询
 */
let registerEnabledPromise: Promise<boolean> | null = null;

/**
 * 查询当前是否开放用户注册（系统参数 sys.account.registerUser）
 *
 * 接口不可用（如旧版后端尚未提供该接口）时按「开放」处理，
 * 最终仍由后端注册接口做兜底校验，避免误伤正常注册。
 *
 * @param force 是否忽略缓存重新查询；注册页建议传 true，保证拿到最新开关
 * @returns 是否开放注册
 */
export const isRegisterEnabled = (force = false): Promise<boolean> => {
  if (force || !registerEnabledPromise) {
    registerEnabledPromise = getRegisterEnabled()
      .then((res) => res?.data !== false)
      .catch(() => true);
  }
  return registerEnabledPromise;
};
