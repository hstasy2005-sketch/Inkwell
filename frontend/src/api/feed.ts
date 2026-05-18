import { request } from './client';
import type { Post, Tag, User } from '../types';

export interface ExploreResponse {
  posts: Post[];
  tags: Tag[];
  users: User[];
}

export function explore(q = ''): Promise<ExploreResponse> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return request<ExploreResponse>(`/api/explore${qs}`, { auth: false });
}
