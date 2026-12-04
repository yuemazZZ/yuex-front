import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { FlowInstanceVO } from './flowInstance/types';
import { FlowTaskExtVO } from './flowTaskExt/types';
import { FlowTaskInfoVo, NextApproverVO } from './flowTodo/types';

/**
 * 发起流程入参
 */
export interface StartFlowParams {
  /** 流程标识（业务引用，如 leave/expense） */
  flowKey: string;
  /** 业务类型 */
  businessType: string;
  /** 业务主键ID（雪花 ID 字符串化，禁止 Number 转换） */
  businessId: string | number;
  /** 流程标题 */
  title?: string;
  /** 流程变量（表单数据，条件表达式求值使用） */
  variables?: Record<string, any>;
}

/**
 * 审批动作公共入参
 */
export interface FlowTaskActionParams {
  /** 任务ID */
  taskId: string | number;
  /** 流程实例ID */
  instanceId: string | number;
  /** 审批 / 驳回 / 转办意见 */
  comment?: string;
}

/**
 * 同意审批入参
 */
export interface ApproveFlowParams extends FlowTaskActionParams {
  /** 指定的下一节点审批人（下一节点配置「由上一审批人指定」时必填，原样透传后端 userId，禁止 Number 转换） */
  nextApproverIds?: (string | number)[];
  /** 流程变量（表单数据覆盖） */
  variables?: Record<string, any>;
}

/**
 * 驳回入参
 */
export interface RejectFlowParams extends FlowTaskActionParams {
  /** 驳回目标节点ID */
  targetNodeId: string | number;
}

/**
 * 转办入参
 */
export interface TransferFlowParams extends FlowTaskActionParams {
  /** 转办人ID */
  assigneeId: string | number;
}

/**
 * 重新提交入参（驳回至开始后复用原实例重新提交）
 */
export interface ResubmitFlowParams {
  /** 业务类型 */
  businessType: string;
  /** 业务主键ID（雪花 ID 字符串化，禁止 Number 转换） */
  businessId: string | number;
  /** 流程标题（不传沿用原实例标题） */
  title?: string;
  /** 流程变量（表单数据覆盖） */
  variables?: Record<string, any>;
}

/**
 * 发起流程
 * @param data 发起入参
 */
export const startFlow = (data: StartFlowParams): AxiosPromise<number> => {
  return request({ url: '/flow/start', method: 'post', data });
};

/**
 * 同意审批
 * @param data 审批入参
 */
export const approveFlow = (data: ApproveFlowParams): AxiosPromise<void> => {
  return request({ url: '/flow/approve', method: 'post', data });
};

/**
 * 驳回
 * @param data 驳回入参
 */
export const rejectFlow = (data: RejectFlowParams): AxiosPromise<void> => {
  return request({ url: '/flow/reject', method: 'post', data });
};

/**
 * 转办
 * @param data 转办入参
 */
export const transferFlow = (data: TransferFlowParams): AxiosPromise<void> => {
  return request({ url: '/flow/transfer', method: 'post', data });
};

/**
 * 重新提交（驳回 / 撤销后复用原实例重新提交，仅当前发起人或拥有 flow:flowInstance:edit 权限）
 * @param data 重新提交入参
 */
export const resubmitFlow = (data: ResubmitFlowParams): AxiosPromise<void> => {
  return request({ url: '/flow/resubmit', method: 'post', data });
};

/**
 * 重新审批（业务数据在流程通过后发生变更时，复用原实例重走一轮审批，仅当前发起人或拥有 flow:flowInstance:edit 权限）
 * @param data 重新审批入参（与重新提交一致）
 */
export const reApproveFlow = (data: ResubmitFlowParams): AxiosPromise<void> => {
  return request({ url: '/flow/reApprove', method: 'post', data });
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
 * 我的发起（当前用户发起的流程实例，支持 title / status 筛选）
 * @param query 分页与筛选参数
 */
export const listFlowInitiated = (query?: Record<string, any>): AxiosPromise<FlowInstanceVO[]> => {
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
