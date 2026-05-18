import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Share2, Eye, Clock, Link2, ArrowLeft, MoveHorizontal as MoreHorizontal, CreditCard as Edit } from 'lucide-react';
import { TagChip } from '../components/ui/TagChip';
import { PostCard } from '../components/post/PostCard';
import { CommentCard } from '../components/post/CommentCard';
import type { Comment, Post } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { bookmarkPost, getPost, getRelated, likePost, unbookmarkPost, unlikePost } from '../api/posts';
import { createComment, listComments } from '../api/comments';
import { followUser, unfollowUser, getUser } from '../api/users';
import { formatDate, formatTimeAgo } from '../utils/time';
import { withAvatar, withCover, onAvatarError, onCoverError } from '../utils/images';

interface ContentBlock {
  id: string;
  type: string;
  props?: { level?: number };
  content?: Array<{ type: string; text: string }>;
}

function renderContent(content: unknown) {
  if (!Array.isArray(content)) {
    return <p className="text-neutral-500 italic">Содержимое статьи...</p>;
  }
  const blocks = content as ContentBlock[];
  return blocks.map(block => {
    const text = block.content?.map(c => c.text).join('') || '';
    if (block.type === 'heading') {
      const level = block.props?.level || 2;
      if (level === 1) return <h1 key={block.id} className="text-2xl font-bold text-neutral-900 mt-6 mb-3">{text}</h1>;
      if (level === 2) return <h2 key={block.id} className="text-xl font-semibold text-neutral-900 mt-5 mb-2">{text}</h2>;
      return <h3 key={block.id} className="text-lg font-semibold text-neutral-900 mt-4 mb-2">{text}</h3>;
    }
    if (block.type === 'paragraph') {
      if (!text) return <div key={block.id} className="h-3" />;
      return <p key={block.id} className="text-neutral-700 leading-relaxed mb-4">{text}</p>;
    }
    if (block.type === 'bulletListItem') {
      return <li key={block.id} className="text-neutral-700 leading-relaxed ml-4 mb-1 list-disc">{text}</li>;
    }
    if (block.type === 'numberedListItem') {
      return <li key={block.id} className="text-neutral-700 leading-relaxed ml-4 mb-1 list-decimal">{text}</li>;
    }
    if (block.type === 'quote') {
      return <blockquote key={block.id} className="border-l-4 border-primary-200 pl-5 italic text-neutral-600 my-5 py-1">{text}</blockquote>;
    }
    return <p key={block.id} className="text-neutral-700 leading-relaxed mb-4">{text}</p>;
  });
}

function pluralLikes(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'лайк';
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return 'лайка';
  return 'лайков';
}

export function PostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [related, setRelated] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [copied, setCopied] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  const loadComments = useCallback(async (s: string) => {
    try {
      const list = await listComments(s);
      setComments(list);
    } catch { }
  }, []);

  const loadAuthorFollowState = useCallback(async (username: string) => {
    if (!user) {
      setIsFollowing(false);
      return;
    }
    try {
      const u = await getUser(username);
      const flag = (u as unknown as { isFollowing?: boolean }).isFollowing;
      setIsFollowing(Boolean(flag));
      setFollowerCount(u.followersCount);
    } catch { }
  }, [user]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    getPost(slug)
      .then(async p => {
        if (cancelled) return;
        setPost(p);
        setLiked(p.isLiked);
        setLikeCount(p.likes);
        setBookmarked(p.isBookmarked);
        setFollowerCount(p.author.followersCount);
        await Promise.all([
          loadComments(slug),
          getRelated(slug).then(r => { if (!cancelled) setRelated(r); }).catch(() => {}),
          loadAuthorFollowState(p.author.username),
        ]);
      })
      .catch(() => { if (!cancelled) setNotFound(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [slug, loadComments, loadAuthorFollowState]);

  if (loading) {
    return <div className="text-center text-sm text-neutral-500 py-12">Загрузка...</div>;
  }
  if (notFound || !post) {
    return (
      <div className="text-center py-12">
        <p className="text-neutral-700 font-medium mb-2">Статья не найдена</p>
        <Link to="/" className="text-sm text-primary-600 hover:text-primary-700">Вернуться на главную</Link>
      </div>
    );
  }

  const handleLike = async () => {
    if (!user) return;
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

  const handleBookmark = async () => {
    if (!user) return;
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

  const handleFollow = async () => {
    if (!user || user.username === post.author.username) return;
    const next = !isFollowing;
    setIsFollowing(next);
    setFollowerCount(c => next ? c + 1 : c - 1);
    try {
      if (next) await followUser(post.author.username);
      else await unfollowUser(post.author.username);
    } catch {
      setIsFollowing(!next);
      setFollowerCount(c => next ? c - 1 : c + 1);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddComment = async () => {
    if (!user || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await createComment(post.slug, commentText.trim());
      setCommentText('');
      await loadComments(post.slug);
    } finally {
      setSubmittingComment(false);
    }
  };

  const isAuthor = !!user && post.author.id === user.id;
  const publishedDate = formatDate(post.createdAt);
  const timeAgo = formatTimeAgo(post.createdAt);

  return (
    <article className="animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-5 transition-colors">
        <ArrowLeft size={15} />
        Назад к ленте
      </Link>

      <div className="card overflow-hidden mb-5">
        <div className="h-64 sm:h-80 overflow-hidden">
          <img src={withCover(post.coverImage)} onError={onCoverError} alt={post.title} className="w-full h-full object-cover" />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {post.tags.map(tag => <TagChip key={tag.id} tag={tag} />)}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 leading-tight mb-4" style={{ fontFamily: 'Lora, serif' }}>
            {post.title}
          </h1>

          <p className="text-base text-neutral-600 leading-relaxed mb-5">{post.excerpt}</p>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Link to={`/profile/${post.author.username}`}>
                <img
                  src={withAvatar(post.author.avatar)}
                  onError={onAvatarError}
                  alt={post.author.displayName}
                  className="w-10 h-10 rounded-full object-cover hover:opacity-80 transition-opacity"
                />
              </Link>
              <div>
                <Link to={`/profile/${post.author.username}`} className="text-sm font-semibold text-neutral-900 hover:text-primary-600 transition-colors block">
                  {post.author.displayName}
                </Link>
                <div className="flex items-center gap-2 text-xs text-neutral-400">
                  <span title={publishedDate}>{timeAgo}</span>
                  <span>·</span>
                  <span className="flex items-center gap-1"><Clock size={11} />{post.readingTime} мин чтения</span>
                  <span>·</span>
                  <span className="flex items-center gap-1"><Eye size={11} />{post.views.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {isAuthor && (
                <Link to={`/edit/${post.slug}`} className="btn-secondary h-8 px-3 text-xs">
                  <Edit size={13} />
                  Редактировать
                </Link>
              )}

              <div className="relative">
                <button
                  onClick={() => setShareOpen(o => !o)}
                  className="btn-ghost p-2 relative"
                  aria-label="Поделиться"
                >
                  <Share2 size={16} />
                </button>
                {shareOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-44 bg-white border border-neutral-200 rounded-xl shadow-elevated z-10 animate-fade-in p-1.5">
                    <button
                      onClick={handleCopyLink}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors"
                    >
                      <Link2 size={14} />
                      {copied ? 'Скопировано!' : 'Копировать ссылку'}
                    </button>
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors"
                    >
                      <Share2 size={14} />
                      Поделиться в X
                    </a>
                  </div>
                )}
              </div>

              <button className="btn-ghost p-2" aria-label="Ещё">
                <MoreHorizontal size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6 sm:p-8 mb-5">
        <div className="prose-content max-w-none text-base">
          {renderContent(post.content)}
        </div>
      </div>

      <div className="card p-4 mb-5 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleLike}
            disabled={!user}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all disabled:opacity-50 ${
              liked
                ? 'bg-error-50 text-error-500 border border-error-200 hover:bg-error-100'
                : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:bg-neutral-100'
            }`}
          >
            <Heart size={16} className={liked ? 'fill-current' : ''} />
            {likeCount} {pluralLikes(likeCount)}
          </button>
          <a href="#comments" className="flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-50 text-neutral-600 border border-neutral-200 text-sm font-medium hover:bg-neutral-100 transition-colors">
            <MessageCircle size={16} />
            {comments.length} комментариев
          </a>
        </div>
        <button
          onClick={handleBookmark}
          disabled={!user}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all disabled:opacity-50 ${
            bookmarked
              ? 'bg-primary-50 text-primary-600 border border-primary-200 hover:bg-primary-100'
              : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:bg-neutral-100'
          }`}
        >
          <Bookmark size={16} className={bookmarked ? 'fill-current' : ''} />
          {bookmarked ? 'В закладках' : 'Сохранить'}
        </button>
      </div>

      <div className="card p-5 mb-5">
        <div className="flex gap-4 items-start flex-wrap sm:flex-nowrap">
          <Link to={`/profile/${post.author.username}`} className="flex-shrink-0">
            <img
              src={withAvatar(post.author.avatar)}
              onError={onAvatarError}
              alt={post.author.displayName}
              className="w-14 h-14 rounded-full object-cover hover:opacity-80 transition-opacity"
            />
          </Link>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <Link to={`/profile/${post.author.username}`} className="text-base font-semibold text-neutral-900 hover:text-primary-600 transition-colors">
                  {post.author.displayName}
                </Link>
                <p className="text-xs text-neutral-400">@{post.author.username}</p>
              </div>
              {!isAuthor && user && (
                <button onClick={handleFollow} className={isFollowing ? 'btn-secondary h-8 px-4 text-xs' : 'btn-primary h-8 px-4 text-xs'}>
                  {isFollowing ? 'Вы подписаны' : 'Подписаться'}
                </button>
              )}
            </div>
            <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">{post.author.bio}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-neutral-400">
              <span><strong className="text-neutral-600">{followerCount.toLocaleString()}</strong> подписчиков</span>
              <span><strong className="text-neutral-600">{post.author.postsCount}</strong> статей</span>
            </div>
          </div>
        </div>
      </div>

      <div id="comments" className="card p-5 sm:p-6 mb-5">
        <h2 className="text-base font-semibold text-neutral-900 mb-4">
          Комментарии · <span className="text-neutral-500 font-normal">{comments.length}</span>
        </h2>

        {user ? (
          <div className="flex gap-3 mb-5">
            <img
              src={withAvatar(user.avatar)}
              onError={onAvatarError}
              alt={user.displayName}
              className="w-8 h-8 rounded-full object-cover flex-shrink-0 mt-0.5"
            />
            <div className="flex-1">
              <textarea
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Поделитесь своими мыслями..."
                rows={3}
                className="textarea-field text-sm mb-2"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleAddComment}
                  disabled={!commentText.trim() || submittingComment}
                  className="btn-primary text-xs px-4 py-2"
                >
                  <MessageCircle size={13} />
                  {submittingComment ? 'Отправка...' : 'Оставить комментарий'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-sm text-neutral-500 py-4 mb-4 border border-dashed border-neutral-200 rounded-lg">
            <Link to="/login" className="text-primary-600 hover:text-primary-700 font-medium">Войдите</Link>, чтобы оставить комментарий
          </div>
        )}

        <div className="divide-y divide-neutral-100">
          {comments.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-6">Будьте первым — напишите комментарий!</p>
          ) : (
            comments.map(comment => (
              <CommentCard
                key={comment.id}
                comment={comment}
                postSlug={post.slug}
                onChanged={() => loadComments(post.slug)}
              />
            ))
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-neutral-900 mb-3">Похожие статьи</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map(p => (
              <PostCard key={p.id} post={p} variant="compact" />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
