import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowTaskQuery, FlowTaskVO} from './types';

/**
 * 查询流程任务（实例节点，承载待办/已办/审批链路）列表
 * @param query
 * @returns {*}
 */

export const listFlowTask = (query?: FlowTaskQuery): AxiosPromise<FlowTaskVO[]> => {
  return request({
    url: '/flow/flowTask/list',
    method: 'get',
    params: query
  });
};
