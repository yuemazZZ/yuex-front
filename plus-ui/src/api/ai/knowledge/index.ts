import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { AiKnowledgeForm, AiKnowledgeQuery, AiKnowledgeVO } from './types';

/**
 * 查询知识库列表
 *
 * @param query 查询条件
 * @returns {*}
 */
export const listAiKnowledge = (query?: AiKnowledgeQuery): AxiosPromise<AiKnowledgeVO[]> => {
  return request({
    url: '/ai/knowledge/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询知识库文档详情
 *
 * @param knowledgeId 知识ID
 * @returns {*}
 */
export const getAiKnowledge = (knowledgeId: string | number): AxiosPromise<AiKnowledgeVO> => {
  return request({
    url: '/ai/knowledge/' + knowledgeId,
    method: 'get'
  });
};

/**
 * 新增知识文档（后端自动切片）
 *
 * @param data 知识表单
 * @returns {*}
 */
export const addAiKnowledge = (data: AiKnowledgeForm) => {
  return request({
    url: '/ai/knowledge',
    method: 'post',
    data
  });
};

/**
 * 修改知识文档（后端自动重建切片）
 *
 * @param data 知识表单
 * @returns {*}
 */
export const updateAiKnowledge = (data: AiKnowledgeForm) => {
  return request({
    url: '/ai/knowledge',
    method: 'put',
    data
  });
};

/**
 * 删除知识文档（连同切片）
 *
 * @param knowledgeIds 知识ID，多个以英文逗号分隔
 * @returns {*}
 */
export const delAiKnowledge = (knowledgeIds: string | number | Array<string | number>) => {
  const ids = Array.isArray(knowledgeIds) ? knowledgeIds.join(',') : knowledgeIds;
  return request({
    url: '/ai/knowledge/' + ids,
    method: 'delete'
  });
};

/**
 * 重建全部知识切片（导入演示数据、手工改过库后使用）
 *
 * @returns {*} 重建的知识文档数量
 */
export const rebuildKnowledgeChunks = (): AxiosPromise<number> => {
  return request({
    url: '/ai/knowledge/rebuildChunks',
    method: 'post'
  });
};
