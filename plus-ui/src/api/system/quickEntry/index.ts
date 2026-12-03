import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { QuickEntryForm, QuickEntryQuery, QuickEntryVO } from './types';

// ==================== 管理员维护条目目录 ====================

/**
 * 查询常用功能条目列表
 *
 * @param query 查询条件
 * @returns {*}
 */
export const listQuickEntry = (query?: QuickEntryQuery): AxiosPromise<QuickEntryVO[]> => {
  return request({
    url: '/system/quickEntry/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询常用功能条目详细
 *
 * @param entryId 条目ID
 * @returns {*}
 */
export const getQuickEntry = (entryId: string | number): AxiosPromise<QuickEntryVO> => {
  return request({
    url: '/system/quickEntry/' + entryId,
    method: 'get'
  });
};

/**
 * 新增常用功能条目
 *
 * @param data 条目表单
 * @returns {*}
 */
export const addQuickEntry = (data: QuickEntryForm) => {
  return request({
    url: '/system/quickEntry',
    method: 'post',
    data
  });
};

/**
 * 修改常用功能条目
 *
 * @param data 条目表单
 * @returns {*}
 */
export const updateQuickEntry = (data: QuickEntryForm) => {
  return request({
    url: '/system/quickEntry',
    method: 'put',
    data
  });
};

/**
 * 删除常用功能条目
 *
 * @param entryId 条目ID，多个以英文逗号分隔
 * @returns {*}
 */
export const delQuickEntry = (entryId: string | number | Array<string | number>) => {
  return request({
    url: '/system/quickEntry/' + entryId,
    method: 'delete'
  });
};

// ==================== 当前登录人操作自己的常用功能 ====================

/**
 * 查询当前登录人首页实际展示的常用功能
 *
 * 后端已按权限过滤，并叠加本人的个性化显隐与排序，前端无需再按 perms 过滤。
 *
 * @returns {*}
 */
export const listMyQuickEntry = (): AxiosPromise<QuickEntryVO[]> => {
  return request({
    url: '/system/quickEntry/my',
    method: 'get'
  });
};

/**
 * 查询当前登录人可选的常用功能全集（供「编辑常用功能」弹窗展示可选项）
 *
 * @returns {*}
 */
export const listMyOptionalQuickEntry = (): AxiosPromise<QuickEntryVO[]> => {
  return request({
    url: '/system/quickEntry/my/optional',
    method: 'get'
  });
};

/**
 * 保存当前登录人的常用功能选择
 *
 * 数组顺序即首页展示顺序。
 *
 * @param entryIds 选中的条目ID列表
 * @returns {*}
 */
export const saveMyQuickEntry = (entryIds: Array<string | number>) => {
  return request({
    url: '/system/quickEntry/my',
    method: 'put',
    data: { entryIds }
  });
};

/**
 * 恢复当前登录人的常用功能为管理员配置的默认集
 *
 * @returns {*}
 */
export const resetMyQuickEntry = () => {
  return request({
    url: '/system/quickEntry/my',
    method: 'delete'
  });
};
