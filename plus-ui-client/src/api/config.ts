import request from '@/utils/request';
import type {AxiosPromise} from 'axios';

/**
 * 查询用户端是否开放注册
 *
 * 对应系统参数 `sys.account.registerUser`（true 开启 / false 关闭），
 * 由后端 `GET /client/auth/registerEnabled` 返回布尔值。
 */
export function getRegisterEnabled(): AxiosPromise<boolean> {
  return request({
    url: '/client/auth/registerEnabled',
    method: 'get',
    headers: {
      isToken: false,
      // 静默探测：旧版后端没有该接口时不要弹错误提示，由前端按“开放”兜底
      isSilent: true
    }
  });
}
