import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import {FlowDefinitionForm, FlowDefinitionQuery, FlowDefinitionVO} from './types';

/**
 * 查询流程定义列表
 * @param query
 * @returns {*}
 */

export const listFlowDefinition = (query?: FlowDefinitionQuery): AxiosPromise<FlowDefinitionVO[]> => {
  return request({
    url: '/flow/flowDefinition/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询流程定义详细
 * @param definitionId
 */
export const getFlowDefinition = (definitionId: string | number): AxiosPromise<FlowDefinitionVO> => {
  return request({
    url: '/flow/flowDefinition/' + definitionId,
    method: 'get'
  });
};

/**
 * 新增流程定义
 * @param data
 */
export const addFlowDefinition = (data: FlowDefinitionForm) => {
  return request({
    url: '/flow/flowDefinition',
    method: 'post',
    data: data
  });
};

/**
 * 修改流程定义
 * @param data
 */
export const updateFlowDefinition = (data: FlowDefinitionForm) => {
  return request({
    url: '/flow/flowDefinition',
    method: 'put',
    data: data
  });
};

/**
 * 删除流程定义
 * @param definitionId
 */
export const delFlowDefinition = (definitionId: string | number | Array<string | number>) => {
  return request({
    url: '/flow/flowDefinition/' + definitionId,
    method: 'delete'
  });
};

/**
 * 查询流程定义全部历史版本
 * @param flowKey
 */
export const listFlowDefinitionVersions = (flowKey: string): AxiosPromise<FlowDefinitionVO[]> => {
  return request({
    url: '/flow/flowDefinition/versions/' + flowKey,
    method: 'get'
  });
};

/**
 * 新增流程定义版本
 * @param data
 */
export const createFlowDefinitionVersion = (data: FlowDefinitionForm) => {
  return request({
    url: '/flow/flowDefinition/createVersion',
    method: 'post',
    data: data
  });
};
