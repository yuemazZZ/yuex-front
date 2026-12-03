import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowTaskInfoVo} from './types';

/**
 * 查询我的待办
 * @param query
 */
export const listFlowTodo = (query?: any): AxiosPromise<FlowTaskInfoVo[]> => {
  return request({
    url: '/flow/todo',
    method: 'get',
    params: query
  });
};
