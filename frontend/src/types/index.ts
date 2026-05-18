export interface User {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  joinedAt: string;
  isFollowing?: boolean;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  postsCount: number;
  color: string;
}

export interface Comment {
  id: string;
  postId: string;
  author: User;
  content: string;
  createdAt: string;
  likes: number;
  isLiked: boolean;
  replies?: Comment[];
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: unknown;
  coverImage: string;
  author: User;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
  readingTime: number;
  likes: number;
  isLiked: boolean;
  commentsCount: number;
  views: number;
  isBookmarked: boolean;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'reply';
  actor: User;
  postTitle?: string;
  postSlug?: string;
  createdAt: string;
  isRead: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  pages: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}
