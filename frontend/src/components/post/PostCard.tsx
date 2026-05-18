import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Eye, Clock } from 'lucide-react';
import type { Post } from '../../types';
import { TagChip } from '../ui/TagChip';
import { useAuth } from '../../contexts/AuthContext';
import { bookmarkPost, likePost, unbookmarkPost, unlikePost } from '../../api/posts';
import { formatTimeAgo } from '../../utils/time';
import { withAvatar, withCover, onAvatarError, onCoverError } from '../../utils/images';

interface PostCardProps {
  post: Post;
  variant?: 'default' | 'featured' | 'compact';
}

export function PostCard({ post, variant = 'default' }: PostCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likes);
  const [bookmarked, setBookmarked] = useState(post.isBookmarked);
  const [busy, setBusy] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setLikeCount(c => next ? c + 1 : c - 1);
    try {
      if (next) await likePost(post.slug);
      else await unlikePost(post.slug);
    } catch {
      setLiked(!next);
      setLikeCount(c => next ? c - 1 : c + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    if (busy) return;
    setBusy(true);
    const next = !bookmarked;
    setBookmarked(next);
    try {
      if (next) await bookmarkPost(post.slug);
      else await unbookmarkPost(post.slug);
    } catch {
      setBookmarked(!next);
    } finally {
      setBusy(false);
    }
  };

  const timeAgo = formatTimeAgo(post.createdAt);

  if (variant === 'compact') {
    return (
      <div className="flex gap-3 py-3 border-b border-neutral-100 last:border-0">
        <div className="flex-1 min-w-0">
          <Link to={`/profile/${post.author.username}`} className="flex items-center gap-1.5 mb-1.5">
            <img src={withAvatar(post.author.avatar)} onError={onAvatarError} alt={post.author.displayName} className="w-5 h-5 rounded-full object-cover" />
            <span className="text-xs text-neutral-500 hover:text-neutral-700 transition-colors">{post.author.displayName}</span>
          </Link>
          <Link to={`/post/${post.slug}`}>
            <h3 className="text-sm font-semibold text-neutral-900 hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
              {post.title}
            </h3>
          </Link>
          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-[11px] text-neutral-400 flex items-center gap-1">
              <Heart size={10} /> {likeCount}
            </span>
            <span className="text-[11px] text-neutral-400 flex items-center gap-1">
              <MessageCircle size={10} /> {post.commentsCount}
            </span>
            <span className="text-[11px] text-neutral-400">{post.readingTime} мин</span>
          </div>
        </div>
        <Link to={`/post/${post.slug}`} className="flex-shrink-0">
          <img src={withCover(post.coverImage)} onError={onCoverError} alt={post.title} className="w-16 h-16 rounded-lg object-cover" />
        </Link>
      </div>
    );
  }

  if (variant === 'featured') {
    return (
      <div className="card overflow-hidden group">
        <Link to={`/post/${post.slug}`}>
          <div className="relative h-56 overflow-hidden">
            <img
              src={withCover(post.coverImage)}
              onError={onCoverError}
              alt={post.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <div className="flex flex-wrap gap-1.5 mb-2">
                {post.tags.slice(0, 2).map(tag => (
                  <span key={tag.id} className="px-2 py-0.5 rounded-full text-xs font-medium bg-white/20 text-white backdrop-blur-sm border border-white/20">
                    #{tag.name}
                  </span>
                ))}
              </div>
              <h2 className="text-white font-semibold text-lg leading-snug line-clamp-2">{post.title}</h2>
            </div>
          </div>
        </Link>
        <div className="p-4">
          <Link to={`/profile/${post.author.username}`} className="inline-flex items-center gap-1.5">
            <img src={withAvatar(post.author.avatar)} onError={onAvatarError} alt={post.author.displayName} className="w-5 h-5 rounded-full object-cover" />
            <span className="text-xs font-medium text-neutral-700">{post.author.displayName}</span>
          </Link>
          <p className="text-sm text-neutral-600 mt-2 line-clamp-2 leading-relaxed">{post.excerpt}</p>
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <span className="flex items-center gap-1"><Clock size={12} />{post.readingTime} мин</span>
              <span className="flex items-center gap-1"><Eye size={12} />{post.views.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleLike}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  liked ? 'bg-error-50 text-error-500 hover:bg-error-100' : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700'
                }`}
              >
                <Heart size={13} className={liked ? 'fill-current' : ''} />
                {likeCount}
              </button>
              <button
                onClick={handleBookmark}
                className={`p-1.5 rounded-lg transition-all text-xs ${
                  bookmarked ? 'text-primary-600 bg-primary-50 hover:bg-primary-100' : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600'
                }`}
              >
                <Bookmark size={14} className={bookmarked ? 'fill-current' : ''} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="card p-5 hover:shadow-card-hover transition-all duration-200 group">
      <div className="flex gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2.5">
            <Link to={`/profile/${post.author.username}`} className="flex-shrink-0">
              <img src={withAvatar(post.author.avatar)} onError={onAvatarError} alt={post.author.displayName} className="w-7 h-7 rounded-full object-cover hover:opacity-80 transition-opacity" />
            </Link>
            <Link to={`/profile/${post.author.username}`} className="text-xs font-medium text-neutral-700 hover:text-neutral-900 transition-colors">
              {post.author.displayName}
            </Link>
            <span className="text-neutral-300">·</span>
            <span className="text-xs text-neutral-400">{timeAgo}</span>
          </div>

          <Link to={`/post/${post.slug}`}>
            <h2 className="text-base font-semibold text-neutral-900 group-hover:text-primary-700 transition-colors leading-snug mb-1.5 line-clamp-2">
              {post.title}
            </h2>
          </Link>

          <p className="text-sm text-neutral-500 line-clamp-2 leading-relaxed mb-3">
            {post.excerpt}
          </p>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.tags.slice(0, 3).map(tag => (
              <TagChip key={tag.id} tag={tag} size="sm" />
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs text-neutral-400">
              <span className="flex items-center gap-1"><Clock size={12} />{post.readingTime} мин</span>
              <span className="flex items-center gap-1"><Eye size={12} />{post.views.toLocaleString()}</span>
              <Link to={`/post/${post.slug}#comments`} className="flex items-center gap-1 hover:text-neutral-600 transition-colors">
                <MessageCircle size={12} />{post.commentsCount}
              </Link>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleLike}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-150 ${
                  liked
                    ? 'bg-error-50 text-error-500 hover:bg-error-100'
                    : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600'
                }`}
              >
                <Heart size={13} className={`transition-all ${liked ? 'fill-current scale-110' : ''}`} />
                {likeCount}
              </button>
              <button
                onClick={handleBookmark}
                className={`p-1.5 rounded-lg transition-all ${
                  bookmarked ? 'text-primary-600 bg-primary-50 hover:bg-primary-100' : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600'
                }`}
                aria-label={bookmarked ? 'Убрать закладку' : 'В закладки'}
              >
                <Bookmark size={14} className={bookmarked ? 'fill-current' : ''} />
              </button>
            </div>
          </div>
        </div>

        <Link to={`/post/${post.slug}`} className="flex-shrink-0 hidden sm:block">
          <img
            src={withCover(post.coverImage)}
            onError={onCoverError}
            alt={post.title}
            className="w-28 h-24 rounded-lg object-cover group-hover:opacity-90 transition-opacity"
          />
        </Link>
      </div>
    </article>
  );
}
