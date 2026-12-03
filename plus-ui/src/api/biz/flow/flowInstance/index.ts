import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowInstanceForm, FlowInstanceQuery, FlowInstanceVO} from './types';

/**
 * 查询流程实例列表
 * @param query
 * @returns {*}
 */

export const listFlowInstance = (query?: FlowInstanceQuery): AxiosPromise<FlowInstanceVO[]> => {
  return request({
    url: '/flow/flowInstance/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询流程实例详细
 * @param instanceId
 */
export const getFlowInstance = (instanceId: string | number): AxiosPromise<FlowInstanceVO> => {
  return request({
    url: '/flow/flowInstance/' + instanceId,
    method: 'get'
  });
};

/**
 * 新增流程实例
 * @param data
 */
export const addFlowInstance = (data: FlowInstanceForm) => {
  return request({
    url: '/flow/flowInstance',
    method: 'post',
    data: data
  });
};

/**
 * 修改流程实例
 * @param data
 */
export const updateFlowInstance = (data: FlowInstanceForm) => {
  return request({
    url: '/flow/flowInstance',
    method: 'put',
    data: data
  });
};

/**
 * 删除流程实例
 * @param instanceId
 */
export const delFlowInstance = (instanceId: string | number | Array<string | number>) => {
  return request({
    url: '/flow/flowInstance/' + instanceId,
    method: 'delete'
  });
};
