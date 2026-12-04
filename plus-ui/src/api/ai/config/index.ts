import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { AiConfigForm, AiConfigQuery, AiConfigVO } from './types';

/**
 * 查询 AI 配置列表
 *
 * @param query 查询条件
 * @returns {*}
 */
export const listAiConfig = (query?: AiConfigQuery): AxiosPromise<AiConfigVO[]> => {
  return request({
    url: '/ai/config/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询 AI 配置详情
 *
 * @param configId 配置ID
 * @returns {*}
 */
export const getAiConfig = (configId: string | number): AxiosPromise<AiConfigVO> => {
  return request({
    url: '/ai/config/' + configId,
    method: 'get'
  });
};

/**
 * 新增 AI 配置
 *
 * @param data 配置表单
 * @returns {*}
 */
export const addAiConfig = (data: AiConfigForm) => {
  return request({
    url: '/ai/config',
    method: 'post',
    data
  });
};

/**
 * 修改 AI 配置（apiKey 留空表示不修改）
 *
 * @param data 配置表单
 * @returns {*}
 */
export const updateAiConfig = (data: AiConfigForm) => {
  return request({
    url: '/ai/config',
    method: 'put',
    data
  });
};

/**
 * 删除 AI 配置
 *
 * @param configIds 配置ID，多个以英文逗号分隔
 * @returns {*}
 */
export const delAiConfig = (configIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(configIds) ? configIds.join(',') : configIds;
  return request({
    url: '/ai/config/' + ids,
    method: 'delete'
  });
};
