import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { DeptForm, DeptLeaderVO, DeptQuery, DeptVO } from './types';

// 查询部门列表
export const listDept = (query?: DeptQuery) => {
  return request({
    url: '/system/dept/list',
    method: 'get',
    params: query
  });
};

/**
 * 忽略数据权限查询部门列表
 * @param query
 */
export const listIgnoreDataScope = (query?: DeptQuery): AxiosPromise<DeptVO[]> => {
  return request({
    url: '/system/dept/listIgnoreDataScope',
    method: 'get',
    params: query
  });
};

/**
 * 查询部门负责人（业务表单「选完单位带出负责人」用）
 *
 * 公共接口，只要登录即可，不占 system:dept:* 权限串 —— 只被授予业务权限的角色也要用得起。
 * 部门没配负责人时 userId / nickName 均为 null。
 *
 * @param deptId 部门ID
 */
export const deptLeader = (deptId: string | number): AxiosPromise<DeptLeaderVO> => {
  return request({
    url: '/system/dept/leader/' + deptId,
    method: 'get'
  });
};

/**
 * 通过deptIds查询部门
 * @param deptIds 部门ID串
 */
export const optionSelect = (deptIds: (number | string)[]): AxiosPromise<DeptVO[]> => {
  return request({
    url: '/system/dept/optionselect?deptIds=' + deptIds,
    method: 'get'
  });
};

// 查询部门列表（排除节点）
export const listDeptExcludeChild = (deptId: string | number): AxiosPromise<DeptVO[]> => {
  return request({
    url: '/system/dept/list/exclude/' + deptId,
    method: 'get'
  });
};

// 查询部门详细
export const getDept = (deptId: string | number): AxiosPromise<DeptVO> => {
  return request({
    url: '/system/dept/' + deptId,
    method: 'get'
  });
};

// 新增部门
export const addDept = (data: DeptForm) => {
  return request({
    url: '/system/dept',
    method: 'post',
    data: data
  });
};

// 修改部门
export const updateDept = (data: DeptForm) => {
  return request({
    url: '/system/dept',
    method: 'put',
    data: data
  });
};

// 删除部门
export const delDept = (deptId: number | string) => {
  return request({
    url: '/system/dept/' + deptId,
    method: 'delete'
  });
};
