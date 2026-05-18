import { request } from './client';
import type { Paginated, Post } from '../types';

export type Feed = 'for_you' | 'latest' | 'trending' | 'bookmarks';

export interface PostsQuery {
  feed?: Feed;
  tag?: string;
  page?: number;
  perPage?: number;
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

export function listPosts(q: PostsQuery = {}): Promise<Paginated<Post>> {
  return request<Paginated<Post>>(`/api/posts${buildQuery({ ...q })}`);
}

export function getFeatured(): Promise<Post | null> {
  return request<Post | null>('/api/posts/featured');
}

export function getPost(slug: string): Promise<Post> {
  return request<Post>(`/api/posts/${encodeURIComponent(slug)}`);
}

export function getRelated(slug: string): Promise<Post[]> {
  return request<Post[]>(`/api/posts/${encodeURIComponent(slug)}/related`);
}

export interface PostInput {
  title: string;
  excerpt: string;
  content: unknown;
  coverImage: string;
  tagIds: string[];
}

export function createPost(payload: PostInput): Promise<Post> {
  return request<Post>('/api/posts', { method: 'POST', body: payload });
}

export function updatePost(slug: string, payload: Partial<PostInput>): Promise<Post> {
  return request<Post>(`/api/posts/${encodeURIComponent(slug)}`, { method: 'PATCH', body: payload });
}

export function deletePost(slug: string): Promise<void> {
  return request<void>(`/api/posts/${encodeURIComponent(slug)}`, { method: 'DELETE' });
}

export function likePost(slug: string): Promise<void> {
  return request<void>(`/api/posts/${encodeURIComponent(slug)}/like`, { method: 'POST' });
}

export function unlikePost(slug: string): Promise<void> {
  return request<void>(`/api/posts/${encodeURIComponent(slug)}/like`, { method: 'DELETE' });
}

export function bookmarkPost(slug: string): Promise<void> {
  return request<void>(`/api/posts/${encodeURIComponent(slug)}/bookmark`, { method: 'POST' });
}

export function unbookmarkPost(slug: string): Promise<void> {
  return request<void>(`/api/posts/${encodeURIComponent(slug)}/bookmark`, { method: 'DELETE' });
}
