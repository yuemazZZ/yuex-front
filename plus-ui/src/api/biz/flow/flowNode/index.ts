import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowNodeForm, FlowNodeQuery, FlowNodeVO} from './types';

/**
 * 查询流程节点列表
 * @param query
 * @returns {*}
 */

export const listFlowNode = (query?: FlowNodeQuery): AxiosPromise<FlowNodeVO[]> => {
  return request({
    url: '/flow/flowNode/list',
    method: 'get',
    params: query
  });
};

/**
 * 修改流程节点
 * @param data
 */
export const updateFlowNode = (data: FlowNodeForm) => {
  return request({
    url: '/flow/flowNode',
    method: 'put',
    data: data
  });
};
