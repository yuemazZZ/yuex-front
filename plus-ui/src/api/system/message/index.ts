import request from '@/utils/request';
import { AxiosPromise } from 'axios';
import { MessageForm, MessageQuery, MessageVO } from './types';

/**
 * 查询消息通知列表
 * @param query
 * @returns {*}
 */

export const listMessage = (query?: MessageQuery): AxiosPromise<MessageVO[]> => {
  return request({
    url: '/system/message/list',
    method: 'get',
    params: query
  });
};

/**
 * 查询我的消息列表（仅本人，readFlag 不传则查全部）
 * @param query
 */
export const listMyMessage = (query?: MessageQuery): AxiosPromise<MessageVO[]> => {
  return request({
    url: '/system/message/my',
    method: 'get',
    params: query
  });
};

/**
 * 标记我的某条消息为已读
 * @param messageId
 */
export const readMessage = (messageId: string | number) => {
  return request({
    url: '/system/message/read/' + messageId,
    method: 'put'
  });
};

/**
 * 标记我的全部未读消息为已读
 */
export const readAllMessage = () => {
  return request({
    url: '/system/message/readAll',
    method: 'put'
  });
};

/**
 * 查询消息通知详细
 * @param messageId
 */
export const getMessage = (messageId: string | number): AxiosPromise<MessageVO> => {
  return request({
    url: '/system/message/' + messageId,
    method: 'get'
  });
};

/**
 * 新增消息通知
 * @param data
 */
export const addMessage = (data: MessageForm) => {
  return request({
    url: '/system/message',
    method: 'post',
    data: data
  });
};

/**
 * 修改消息通知
 * @param data
 */
export const updateMessage = (data: MessageForm) => {
  return request({
    url: '/system/message',
    method: 'put',
    data: data
  });
};

/**
 * 删除消息通知
 * @param messageId
 */
export const delMessage = (messageId: string | number | Array<string | number>) => {
  return request({
    url: '/system/message/' + messageId,
    method: 'delete'
  });
};
