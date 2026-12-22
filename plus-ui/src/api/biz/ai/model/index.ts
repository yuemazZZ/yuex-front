import request from '@/utils/request';
import type { AxiosPromise } from 'axios';
import type {
  AiModelForm,
  AiModelQuery,
  AiModelStatusForm,
  AiModelVO,
  AiSceneCode,
  AiSceneConfig,
  AiSceneSaveForm
} from './types';

/**
 * 查询 AI 模型列表（分页）
 * @param query 查询参数（modelName、modelCode、providerId、modelType、status、pageNum、pageSize）
 * @returns 列表响应（取 res.rows / res.total）
 */
export function listModel(query?: AiModelQuery): AxiosPromise<AiModelVO[]> {
  return request({
    url: '/ai/model/list',
    method: 'get',
    params: query
  });
}

/**
 * 查询 AI 模型详情
 * @param modelId 模型ID（字符串，禁止转 Number）
 * @returns 模型详情（取 res.data）
 */
export function getModel(modelId: string): AxiosPromise<AiModelVO> {
  return request({
    url: '/ai/model/' + modelId,
    method: 'get'
  });
}

/**
 * 新增 AI 模型（不传 status，由后端默认启用），返回新 modelId（res.data）
 * @param data 模型入参
 * @returns 新模型ID（雪花ID，字符串）
 */
export function addModel(data: AiModelForm): AxiosPromise<string> {
  return request({
    url: '/ai/model',
    method: 'post',
    data
  });
}

/**
 * 修改 AI 模型（必须带 modelId；modelCode 保持不变，不传 status）
 * @param data 模型入参
 */
export function updateModel(data: AiModelForm): AxiosPromise<void> {
  return request({
    url: '/ai/model',
    method: 'put',
    data
  });
}

/**
 * 启用/停用 AI 模型（停用场景默认模型会被后端拒绝）
 * @param data { modelId, status }
 */
export function changeModelStatus(data: AiModelStatusForm): AxiosPromise<void> {
  return request({
    url: '/ai/model/changeStatus',
    method: 'put',
    data
  });
}

/**
 * 删除 AI 模型
 * @param modelIds 单个ID或ID数组（数组会以逗号拼接到路径）；有场景挂载引用时后端拒绝
 */
export function delModel(modelIds: string | string[]): AxiosPromise<void> {
  return request({
    url: '/ai/model/' + modelIds,
    method: 'delete'
  });
}

/**
 * 查询场景配置（需要 ai:model:edit 权限）
 * @param sceneCode 场景编码（AiSceneCode：client_chat / agent / embedding / rerank / image）
 * @returns 场景配置（取 res.data）
 */
export function getModelScene(sceneCode: AiSceneCode): AxiosPromise<AiSceneConfig> {
  return request({
    url: `/ai/model/scene/${sceneCode}`,
    method: 'get'
  });
}

/**
 * 保存场景配置（需要 ai:model:edit 权限）
 * modelIds 顺序即展示顺序；非空时 defaultModelId 必填且必须在 modelIds 中；允许清空
 * @param sceneCode 场景编码（AiSceneCode：client_chat / agent / embedding / rerank / image）
 * @param data { defaultModelId, modelIds }
 */
export function updateModelScene(sceneCode: AiSceneCode, data: AiSceneSaveForm): AxiosPromise<void> {
  return request({
    url: `/ai/model/scene/${sceneCode}`,
    method: 'put',
    data
  });
}
