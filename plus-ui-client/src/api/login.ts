import request from '@/utils/request';
import {AxiosPromise} from 'axios';
import type {LoginData, LoginResult, RegisterForm, VerifyCodeResult} from './types';

/** 客户端ID */
const clientId = import.meta.env.VITE_APP_CLIENT_ID;

/**
 * 用户端登录
 * @param data 登录信息
 */
export function login(data: LoginData): AxiosPromise<LoginResult> {
  const params = {
    ...data,
    clientId: data.clientId || clientId,
    grantType: data.grantType || 'password'
  };
  return request({
    url: '/client/auth/login',
    headers: {
      isToken: false,
      // 后端该接口带 @ApiEncrypt，开启接口加密后必须标记 isEncrypt 才会加密请求头/请求体
      isEncrypt: true
    },
    method: 'post',
    data: params
  });
}

/**
 * 用户端注册
 * @param data 注册信息
 */
export function register(data: RegisterForm) {
  return request({
    url: '/client/auth/register',
    headers: {
      isToken: false,
      // 后端该接口带 @ApiEncrypt，开启接口加密后必须标记 isEncrypt 才会加密请求头/请求体
      isEncrypt: true
    },
    method: 'post',
    data: data
  });
}

/**
 * 获取当前用户信息（用户端专属接口）
 */
export function getInfo() {
  return request({
    url: '/client/system/user/getInfo',
    method: 'get'
  });
}

/**
 * 用户端退出登录
 */
export function logout() {
  return request({
    url: '/client/auth/logout',
    method: 'post'
  });
}

/**
 * 获取图形验证码
 */
export function getCodeImg(): AxiosPromise<VerifyCodeResult> {
  return request({
    url: '/auth/code',
    headers: {
      isToken: false
    },
    method: 'get',
    timeout: 20000
  });
}
