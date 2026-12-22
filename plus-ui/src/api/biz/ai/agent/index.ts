import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AiAgentCallerForm,
  AiAgentCallerQuery,
  AiAgentCallerSecretVO,
  AiAgentCallerVO,
  AiAgentDebugForm,
  AiAgentDebugVO,
  AiAgentForm,
  AiAgentQuery,
  AiAgentRunQuery,
  AiAgentRunVO,
  AiAgentVO,
  AiAgentVersionVO
} from './types';

/**
 * 查询智能体列表（分页）
 * @param query 查询参数
 */
export function listAgent(query?: AiAgentQuery): AxiosPromise<AiAgentVO[]> {
  return request({ url: '/ai/agent/list', method: 'get', params: query });
}

/**
 * 查询智能体详情（含草稿配置）
 * @param agentId 智能体ID（字符串，禁止转 Number）
 */
export function getAgent(agentId: string): AxiosPromise<AiAgentVO> {
  return request({ url: '/ai/agent/' + agentId, method: 'get' });
}

/**
 * 新建智能体（同时创建 v1 草稿）
 * @param data 智能体与配置
 */
export function addAgent(data: AiAgentForm): AxiosPromise<string> {
  return request({ url: '/ai/agent', method: 'post', data });
}

/**
 * 保存基本信息与草稿配置（已发布则自动生成新草稿）
 * @param data 智能体与配置
 */
export function updateAgent(data: AiAgentForm): AxiosPromise<void> {
  return request({ url: '/ai/agent', method: 'put', data });
}

/**
 * 删除智能体（仅从未发布过的草稿可删）
 * @param agentId 智能体ID
 */
export function delAgent(agentId: string): AxiosPromise<void> {
  return request({ url: '/ai/agent/' + agentId, method: 'delete' });
}

/**
 * 发布当前草稿
 * @param agentId 智能体ID
 * @param changeLog 变更说明
 */
export function publishAgent(agentId: string, changeLog?: string): AxiosPromise<void> {
  return request({ url: `/ai/agent/${agentId}/publish`, method: 'post', data: { changeLog } });
}

/**
 * 启用 / 停用智能体
 * @param data { agentId, status }
 */
export function changeAgentStatus(data: { agentId: string; status: string }): AxiosPromise<void> {
  return request({ url: '/ai/agent/changeStatus', method: 'put', data });
}

/**
 * 管理端调试当前草稿
 * @param agentId 智能体ID
 * @param data 变量与可选模型
 */
export function debugAgent(agentId: string, data: AiAgentDebugForm): AxiosPromise<AiAgentDebugVO> {
  return request({ url: `/ai/agent/${agentId}/debug`, method: 'post', data });
}

/**
 * 查询智能体版本列表（不含配置正文）
 * @param agentId 智能体ID
 */
export function listAgentVersions(agentId: string): AxiosPromise<AiAgentVersionVO[]> {
  return request({ url: `/ai/agent/${agentId}/versions`, method: 'get' });
}

/**
 * 查询某版本详情（含配置）
 * @param versionId 版本ID
 */
export function getAgentVersion(versionId: string): AxiosPromise<AiAgentVersionVO> {
  return request({ url: '/ai/agent/version/' + versionId, method: 'get' });
}

/**
 * 以历史版本为底新建草稿（回滚前半步）
 * @param agentId 智能体ID
 * @param versionId 来源版本ID
 */
export function createDraftFromVersion(agentId: string, versionId: string): AxiosPromise<string> {
  return request({ url: `/ai/agent/${agentId}/versions/from/${versionId}`, method: 'post' });
}

/**
 * 查询智能体运行记录（分页，不含输入输出内容）
 * @param query 查询参数
 */
export function listAgentRun(query?: AiAgentRunQuery): AxiosPromise<AiAgentRunVO[]> {
  return request({ url: '/ai/agent/run/list', method: 'get', params: query });
}

/**
 * 查询运行记录详情（调试内容需 ai:agent:run:content 权限）
 * @param runId 运行记录ID
 */
export function getAgentRun(runId: string): AxiosPromise<AiAgentRunVO> {
  return request({ url: '/ai/agent/run/' + runId, method: 'get' });
}

/**
 * 查询外部调用方列表（分页）
 * @param query 查询参数
 */
export function listCaller(query?: AiAgentCallerQuery): AxiosPromise<AiAgentCallerVO[]> {
  return request({ url: '/ai/agent/caller/list', method: 'get', params: query });
}

/**
 * 查询外部调用方详情
 * @param callerId 调用方ID
 */
export function getCaller(callerId: string): AxiosPromise<AiAgentCallerVO> {
  return request({ url: '/ai/agent/caller/' + callerId, method: 'get' });
}

/**
 * 新建外部调用方（响应一次性返回 appKey 与 appSecret）
 * @param data 调用方信息
 */
export function addCaller(data: AiAgentCallerForm): AxiosPromise<AiAgentCallerSecretVO> {
  return request({ url: '/ai/agent/caller', method: 'post', data });
}

/**
 * 修改外部调用方基础信息
 * @param data 调用方信息
 */
export function updateCaller(data: AiAgentCallerForm): AxiosPromise<void> {
  return request({ url: '/ai/agent/caller', method: 'put', data });
}

/**
 * 重置外部调用方签名密钥（一次性返回新 appSecret）
 * @param callerId 调用方ID
 */
export function resetCallerSecret(callerId: string): AxiosPromise<AiAgentCallerSecretVO> {
  return request({ url: `/ai/agent/caller/${callerId}/reset-secret`, method: 'post' });
}

/**
 * 整体替换调用方可调用的智能体授权
 * @param callerId 调用方ID
 * @param agentIds 智能体ID列表
 */
export function updateCallerAgents(callerId: string, agentIds: string[]): AxiosPromise<void> {
  return request({ url: `/ai/agent/caller/${callerId}/agents`, method: 'put', data: { callerId, agentIds } });
}

/**
 * 删除外部调用方（已产生调用记录的仅允许停用）
 * @param callerId 调用方ID
 */
export function delCaller(callerId: string): AxiosPromise<void> {
  return request({ url: '/ai/agent/caller/' + callerId, method: 'delete' });
}
