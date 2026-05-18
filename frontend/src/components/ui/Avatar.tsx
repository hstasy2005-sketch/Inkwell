import type { User } from '../../types';
import { withAvatar, onAvatarError } from '../../utils/images';

interface AvatarProps {
  user: User;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showName?: boolean;
  showUsername?: boolean;
  className?: string;
}

const sizes = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

export function Avatar({ user, size = 'md', showName, showUsername, className = '' }: AvatarProps) {
  if (!showName && !showUsername) {
    return (
      <img
        src={withAvatar(user.avatar)}
        onError={onAvatarError}
        alt={user.displayName}
        className={`${sizes[size]} avatar ${className}`}
      />
    );
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img src={withAvatar(user.avatar)} onError={onAvatarError} alt={user.displayName} className={`${sizes[size]} avatar flex-shrink-0`} />
      <div className="min-w-0">
        {showName && (
          <p className="text-sm font-medium text-neutral-900 truncate leading-tight">{user.displayName}</p>
        )}
        {showUsername && (
          <p className="text-xs text-neutral-500 truncate">@{user.username}</p>
        )}
      </div>
    </div>
  );
}
