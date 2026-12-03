import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import type {ProfileForm, ProfileUserVO} from './types';

/**
 * 获取当前用户个人信息（个人中心专用，邮箱手机号不脱敏）
 */
export function getProfile(): AxiosPromise<ProfileUserVO> {
  return request({
    url: '/client/system/user/profile',
    method: 'get'
  });
}

/**
 * 修改个人资料
 * @param data 昵称、手机号、邮箱、性别
 */
export function updateProfile(data: ProfileForm) {
  return request({
    url: '/client/system/user/profile',
    method: 'put',
    data: data
  });
}

/**
 * 修改密码
 * @param oldPassword 旧密码
 * @param newPassword 新密码
 */
export function updateUserPwd(oldPassword: string, newPassword: string) {
  return request({
    url: '/client/system/user/profile/updatePwd',
    method: 'put',
    data: {
      oldPassword,
      newPassword
    }
  });
}

/**
 * 上传用户头像
 * @param data 头像文件 FormData
 */
export function uploadAvatar(data: FormData): AxiosPromise<{ imgUrl: string }> {
  return request({
    url: '/client/system/user/profile/avatar',
    method: 'post',
    data: data
  });
}
