import type { SyntheticEvent } from 'react';

export const DEFAULT_AVATAR = '/default-avatar.svg';
export const DEFAULT_COVER = '/default-cover.svg';

export function withAvatar(src?: string | null): string {
  return src && src.trim() ? src : DEFAULT_AVATAR;
}

export function withCover(src?: string | null): string {
  return src && src.trim() ? src : DEFAULT_COVER;
}

export function onAvatarError(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.src.endsWith(DEFAULT_AVATAR)) return;
  img.src = DEFAULT_AVATAR;
}

export function onCoverError(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.src.endsWith(DEFAULT_COVER)) return;
  img.src = DEFAULT_COVER;
}
