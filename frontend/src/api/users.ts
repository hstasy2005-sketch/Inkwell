import { request } from './client';
import type { User, Post, Paginated } from '../types';

export interface UpdateMePayload {
  displayName?: string;
  bio?: string;
  avatar?: string;
}

export function getUser(username: string): Promise<User> {
  return request<User>(`/api/users/${encodeURIComponent(username)}`, { auth: false });
}

export function updateMe(payload: UpdateMePayload): Promise<User> {
  return request<User>('/api/users/me', { method: 'PATCH', body: payload });
}

export function followUser(username: string): Promise<void> {
  return request<void>(`/api/users/${encodeURIComponent(username)}/follow`, { method: 'POST' });
}

export function unfollowUser(username: string): Promise<void> {
  return request<void>(`/api/users/${encodeURIComponent(username)}/follow`, { method: 'DELETE' });
}

export function getUserPosts(username: string, page = 1, perPage = 20): Promise<Paginated<Post>> {
  const qs = `?page=${page}&perPage=${perPage}`;
  return request<Paginated<Post>>(`/api/users/${encodeURIComponent(username)}/posts${qs}`, { auth: false });
}

export function getUserLiked(username: string, page = 1, perPage = 20): Promise<Paginated<Post>> {
  const qs = `?page=${page}&perPage=${perPage}`;
  return request<Paginated<Post>>(`/api/users/${encodeURIComponent(username)}/liked${qs}`, { auth: false });
}
