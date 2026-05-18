import { request } from './client';
import type { Paginated, Post, Tag } from '../types';

export function listTags(): Promise<Tag[]> {
  return request<Tag[]>('/api/tags', { auth: false });
}

export function getTag(slug: string): Promise<Tag> {
  return request<Tag>(`/api/tags/${encodeURIComponent(slug)}`, { auth: false });
}

export function getTagPosts(slug: string, sort: 'trending' | 'latest' = 'latest', page = 1, perPage = 20): Promise<Paginated<Post>> {
  const qs = `?sort=${sort}&page=${page}&perPage=${perPage}`;
  return request<Paginated<Post>>(`/api/tags/${encodeURIComponent(slug)}/posts${qs}`, { auth: false });
}
