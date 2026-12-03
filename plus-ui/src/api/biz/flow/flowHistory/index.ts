import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowHistoryQuery, FlowHistoryVO} from './types';

/**
 * 查询流程历史列表
 * @param query
 * @returns {*}
 */

export const listFlowHistory = (query?: FlowHistoryQuery): AxiosPromise<FlowHistoryVO[]> => {
  return request({
    url: '/flow/flowHistory/list',
    method: 'get',
    params: query
  });
};
