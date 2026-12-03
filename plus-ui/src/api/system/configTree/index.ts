import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { ConfigTreeForm, ConfigTreeNodeVO, ConfigTreeQuery, ConfigTreeVO } from './types';

// 按配置域查询多级配置树（后端建好树，供各业务的下拉 / 级联直接用）
// 公共入口：只要登录，不占 system:configTree:list 权限（同字典的 /system/dict/data/type/{dictType}），
// 后续业务按 config_type 取自己的那棵树即可，不必各自再开一个接口
export function configTreeByType(configType: string): AxiosPromise<ConfigTreeNodeVO[]> {
  return request({
    url: '/system/configTree/tree',
    method: 'get',
    params: { configType }
  });
}

// 查询多级配置树列表（不分页，扁平列表，前端 handleTree 组装成树，故查询条件不含分页参数）
export function treeConfigTree(query?: Partial<ConfigTreeQuery>): AxiosPromise<ConfigTreeVO[]> {
  return request({
    url: '/system/configTree/treeList',
    method: 'get',
    params: query
  });
}

// 查询多级配置列表（分页）
export function listConfigTree(query?: ConfigTreeQuery) {
  return request({
    url: '/system/configTree/list',
    method: 'get',
    params: query
  });
}

// 查询多级配置详细
export function getConfigTree(id: number | string): AxiosPromise<ConfigTreeVO> {
  return request({
    url: '/system/configTree/' + id,
    method: 'get'
  });
}

// 新增多级配置
export function addConfigTree(data: ConfigTreeForm) {
  return request({
    url: '/system/configTree',
    method: 'post',
    data: data
  });
}

// 修改多级配置
export function updateConfigTree(data: ConfigTreeForm) {
  return request({
    url: '/system/configTree',
    method: 'put',
    data: data
  });
}

// 删除多级配置
export function delConfigTree(id: number | string | Array<number | string>) {
  return request({
    url: '/system/configTree/' + id,
    method: 'delete'
  });
}

// 刷新多级配置缓存（清空后端「配置键→名称」翻译缓存）
export function refreshConfigTreeCache() {
  return request({
    url: '/system/configTree/refreshCache',
    method: 'delete'
  });
}
