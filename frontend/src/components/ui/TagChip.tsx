import { Link } from 'react-router-dom';
import type { Tag } from '../../types';

interface TagChipProps {
  tag: Tag;
  size?: 'sm' | 'md';
  onClick?: () => void;
  asLink?: boolean;
}

export function TagChip({ tag, size = 'md', onClick, asLink = true }: TagChipProps) {
  const baseClass = `inline-flex items-center rounded-full font-medium transition-all duration-150 cursor-pointer hover:opacity-80 active:opacity-70 ${
    size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
  }`;

  const style = {
    backgroundColor: `${tag.color}18`,
    color: tag.color,
    border: `1px solid ${tag.color}30`,
  };

  if (asLink) {
    return (
      <Link to={`/tags/${tag.slug}`} className={baseClass} style={style} onClick={onClick}>
        #{tag.name}
      </Link>
    );
  }

  return (
    <span className={baseClass} style={style} onClick={onClick}>
      #{tag.name}
    </span>
  );
}
