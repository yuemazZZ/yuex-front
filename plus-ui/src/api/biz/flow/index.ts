import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { FlowInstanceVO } from './flowInstance/types';
import { FlowTaskExtVO } from './flowTaskExt/types';
import { FlowTaskInfoVo, NextApproverVO } from './flowTodo/types';

/**
 * 发起流程
 * @param data 发起入参 { flowKey, businessType, businessId, title, variables }
 */
export const startFlow = (data: any): AxiosPromise<number> => {
  return request({ url: '/flow/start', method: 'post', data });
};

/**
 * 同意审批
 * @param data 审批入参 { taskId, instanceId, comment, variables }
 */
export const approveFlow = (data: any): AxiosPromise<void> => {
  return request({ url: '/flow/approve', method: 'post', data });
};

/**
 * 驳回
 * @param data 驳回入参 { taskId, instanceId, targetNodeId, comment }
 */
export const rejectFlow = (data: any): AxiosPromise<void> => {
  return request({ url: '/flow/reject', method: 'post', data });
};

/**
 * 转办
 * @param data 转办入参 { taskId, instanceId, assigneeId, comment }
 */
export const transferFlow = (data: any): AxiosPromise<void> => {
  return request({ url: '/flow/transfer', method: 'post', data });
};

/**
 * 重新提交（驳回至开始后复用原实例）
 * @param data 重新提交入参 { businessType, businessId, title, variables }
 */
export const resubmitFlow = (data: any): AxiosPromise<void> => {
  return request({ url: '/flow/resubmit', method: 'post', data });
};

/**
 * 撤销流程（按实例ID）
 * @param instanceId 流程实例ID
 */
export const cancelFlow = (instanceId: string | number): AxiosPromise<void> => {
  return request({ url: '/flow/cancel/' + instanceId, method: 'post' });
};

/**
 * 撤销流程（按业务类型和业务ID）
 * @param businessType 业务类型
 * @param businessId 业务主键ID
 */
export const cancelFlowByBusiness = (businessType: string, businessId: string | number): AxiosPromise<void> => {
  return request({ url: '/flow/cancel/' + businessType + '/' + businessId, method: 'post' });
};

/**
 * 我的发起（当前用户发起的流程实例）
 * @param query 分页参数
 */
export const listFlowInitiated = (query?: any): AxiosPromise<FlowInstanceVO[]> => {
  return request({ url: '/flow/initiated', method: 'get', params: query });
};

/**
 * 可驳回的目标节点列表
 * @param taskId 任务ID
 */
export const listRejectTargets = (taskId: string | number): AxiosPromise<any[]> => {
  return request({ url: '/flow/rejectTargets/' + taskId, method: 'get' });
};

/**
 * 下一节点待指定审批人的候选池（下一节点未配置「由上一审批人指定」时返回 null）
 * @param taskId 当前待办任务ID
 */
export const getNextApprovers = (taskId: string | number): AxiosPromise<NextApproverVO | null> => {
  return request({ url: '/flow/nextApprovers/' + taskId, method: 'get' });
};

/**
 * 根据流程实例ID获取审批链路（按任务创建顺序，含驳回回溯）
 * @param instanceId 流程实例ID
 */
export const getFlowChain = (instanceId: string | number): AxiosPromise<FlowTaskInfoVo[]> => {
  return request({ url: '/flow/chain/' + instanceId, method: 'get' });
};

/**
 * 根据流程实例ID查询任务拓展列表
 * @param instanceId 流程实例ID
 */
export const listTaskExtByInstance = (instanceId: string | number): AxiosPromise<FlowTaskExtVO[]> => {
  return request({ url: '/flow/taskExt/instance/' + instanceId, method: 'get' });
};

/**
 * 根据业务类型和业务ID查询任务拓展列表
 * @param businessType 业务类型
 * @param businessId 业务主键ID
 */
export const listTaskExtByBusiness = (businessType: string, businessId: string | number): AxiosPromise<FlowTaskExtVO[]> => {
  return request({ url: '/flow/taskExt/business/' + businessType + '/' + businessId, method: 'get' });
};
