import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import type {AiModelOptionVO} from './types';

/**
 * 获取用户端可选的 AI 模型（client_chat 场景，需登录）
 *
 * 只返回白名单字段：modelCode、modelName、description、supports*、contextWindow、maxOutputTokens、isDefault。
 * 页面自带错误态与重试入口，因此标记 isSilent 关闭全局错误弹窗，避免重复提示；401 仍由拦截器统一处理。
 */
export function getAiModelOptions(): AxiosPromise<AiModelOptionVO[]> {
  return request({
    url: '/client/ai/model/options',
    method: 'get',
    headers: {
      isSilent: true
    }
  });
}
