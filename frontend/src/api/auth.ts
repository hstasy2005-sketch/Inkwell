import { request } from './client';
import type { AuthResponse, User } from '../types';

export function login(identifier: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { identifier, password },
  });
}

export function register(payload: { username: string; email: string; password: string; displayName: string }): Promise<AuthResponse> {
  return request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    auth: false,
    body: payload,
  });
}

export function me(): Promise<User> {
  return request<User>('/api/auth/me');
}
