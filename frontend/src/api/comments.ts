import { request } from './client';
import type { Comment } from '../types';

export function listComments(slug: string): Promise<Comment[]> {
  return request<Comment[]>(`/api/posts/${encodeURIComponent(slug)}/comments`, { auth: false });
}

export function createComment(slug: string, content: string, parentId?: string): Promise<Comment> {
  return request<Comment>(`/api/posts/${encodeURIComponent(slug)}/comments`, {
    method: 'POST',
    body: { content, parentId: parentId ?? null },
  });
}

export function deleteComment(id: string): Promise<void> {
  return request<void>(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function likeComment(id: string): Promise<void> {
  return request<void>(`/api/comments/${encodeURIComponent(id)}/like`, { method: 'POST' });
}

export function unlikeComment(id: string): Promise<void> {
  return request<void>(`/api/comments/${encodeURIComponent(id)}/like`, { method: 'DELETE' });
}
