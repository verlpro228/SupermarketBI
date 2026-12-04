import type { LoginPayload, LoginResult, ProfileUpdatePayload, UserInfo } from '@/types'

import { request } from './request'

export function login(payload: LoginPayload) {
  return request<LoginResult>({ url: '/auth/login', method: 'post', data: payload })
}

export function fetchProfile() {
  return request<UserInfo>({ url: '/auth/profile', method: 'get' })
}

/** 修改本人姓名与个性签名 */
export function updateMyProfile(payload: ProfileUpdatePayload) {
  return request<UserInfo>({ url: '/auth/profile', method: 'put', data: payload })
}

export function changeMyPassword(payload: { old_password: string; new_password: string }) {
  return request<null>({ url: '/auth/password', method: 'put', data: payload })
}
