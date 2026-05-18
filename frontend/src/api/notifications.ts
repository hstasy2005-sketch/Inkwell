import { request } from './client';
import type { Notification, Paginated } from '../types';

export function listNotifications(page = 1, perPage = 20): Promise<Paginated<Notification>> {
  return request<Paginated<Notification>>(`/api/notifications?page=${page}&perPage=${perPage}`);
}

export function markAllRead(): Promise<void> {
  return request<void>('/api/notifications/read-all', { method: 'POST' });
}

export function markRead(id: string): Promise<void> {
  return request<void>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
}
