import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AiProviderCredentialForm,
  AiProviderForm,
  AiProviderQuery,
  AiProviderStatusForm,
  AiProviderVO
} from './types';

/**
 * 查询 AI 供应商列表（分页）
 * @param query 查询参数（providerName、protocol、status、pageNum、pageSize）
 * @returns 列表响应（取 res.rows / res.total）
 */
export function listProvider(query?: AiProviderQuery): AxiosPromise<AiProviderVO[]> {
  return request({
    url: '/ai/provider/list',
    method: 'get',
    params: query
  });
}

/**
 * 查询 AI 供应商详情
 * @param providerId 供应商ID（字符串，禁止转 Number）
 * @returns 供应商详情（取 res.data）
 */
export function getProvider(providerId: string): AxiosPromise<AiProviderVO> {
  return request({
    url: '/ai/provider/' + providerId,
    method: 'get'
  });
}

/**
 * 新增 AI 供应商
 * 新建强制为停用；不传 status、不传密钥，返回新 providerId（res.data）
 * @param data 基础信息入参
 * @returns 新供应商ID（雪花ID，字符串）
 */
export function addProvider(data: AiProviderForm): AxiosPromise<string> {
  return request({
    url: '/ai/provider',
    method: 'post',
    data
  });
}

/**
 * 修改 AI 供应商基础信息（不修改状态，不传密钥）
 * @param data 基础信息入参（必须带 providerId）
 */
export function updateProvider(data: AiProviderForm): AxiosPromise<void> {
  return request({
    url: '/ai/provider',
    method: 'put',
    data
  });
}

/**
 * 启用/停用 AI 供应商
 * 启用前必须已有凭据；停用前若其下有默认模型会被后端拒绝
 * @param data { providerId, status }
 */
export function changeProviderStatus(data: AiProviderStatusForm): AxiosPromise<void> {
  return request({
    url: '/ai/provider/changeStatus',
    method: 'put',
    data
  });
}

/**
 * 删除 AI 供应商
 * @param providerIds 单个ID或ID数组（数组会以逗号拼接到路径）；有模型引用时后端拒绝
 */
export function delProvider(providerIds: string | string[]): AxiosPromise<void> {
  return request({
    url: '/ai/provider/' + providerIds,
    method: 'delete'
  });
}

/**
 * 设置/轮换供应商凭据（只写不读）
 * @param providerId 供应商ID
 * @param data { apiKey }
 */
export function setProviderCredential(providerId: string, data: AiProviderCredentialForm): AxiosPromise<void> {
  return request({
    url: `/ai/provider/${providerId}/credential`,
    method: 'put',
    data
  });
}

/**
 * 清除供应商凭据（仅停用状态可清除）
 * @param providerId 供应商ID
 */
export function clearProviderCredential(providerId: string): AxiosPromise<void> {
  return request({
    url: `/ai/provider/${providerId}/credential`,
    method: 'delete'
  });
}
