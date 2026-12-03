import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowTaskInfoVo} from './types';

/**
 * 查询我的已办
 * @param query
 */
export const listFlowDone = (query?: any): AxiosPromise<FlowTaskInfoVo[]> => {
  return request({
    url: '/flow/done',
    method: 'get',
    params: query
  });
};
