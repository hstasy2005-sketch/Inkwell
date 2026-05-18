import { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Share2, Eye, Clock, Link2, ArrowLeft, MoveHorizontal as MoreHorizontal, CreditCard as Edit } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { POSTS, COMMENTS, CURRENT_USER } from '../data/mockData';
import { TagChip } from '../components/ui/TagChip';
import { PostCard } from '../components/post/PostCard';
import { CommentCard } from '../components/post/CommentCard';
import type { Comment } from '../types';

export function PostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = POSTS.find(p => p.slug === slug);

  const [liked, setLiked] = useState(post?.isLiked || false);
  const [likeCount, setLikeCount] = useState(post?.likes || 0);
  const [bookmarked, setBookmarked] = useState(post?.isBookmarked || false);
  const [shareOpen, setShareOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<Comment[]>(
    COMMENTS.filter(c => c.postId === post?.id)
  );
  const [copied, setCopied] = useState(false);

  if (!post) return <Navigate to="/" replace />;

  const relatedPosts = POSTS.filter(p =>
    p.id !== post.id && p.tags.some(t => post.tags.find(pt => pt.id === t.id))
  ).slice(0, 3);

  const handleLike = () => {
    setLiked(l => !l);
    setLikeCount(c => liked ? c - 1 : c + 1);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    const newComment: Comment = {
      id: `c-${Date.now()}`,
      postId: post.id,
      author: CURRENT_USER,
      content: commentText,
      createdAt: new Date().toISOString(),
      likes: 0,
      isLiked: false,
    };
    setComments(prev => [newComment, ...prev]);
    setCommentText('');
  };

  const isAuthor = post.author.id === CURRENT_USER.id;
  const publishedDate = format(new Date(post.createdAt), 'd MMMM yyyy', { locale: ru });
  const timeAgo = formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: ru });

  return (
    <article className="animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-5 transition-colors">
        <ArrowLeft size={15} />
        Назад к ленте
      </Link>

      <div className="card overflow-hidden mb-5">
        {post.coverImage && (
          <div className="h-64 sm:h-80 overflow-hidden">
            <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
          </div>
        )}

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
                  src={post.author.avatar}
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
          {Array.isArray(post.content) ? (
            (post.content as Array<{ id: string; type: string; props?: { level?: number }; content?: Array<{ type: string; text: string }> }>).map((block) => {
              const text = block.content?.map((c) => c.text).join('') || '';
              if (block.type === 'heading') {
                const level = block.props?.level || 2;
                if (level === 1) return <h1 key={block.id} className="text-2xl font-bold text-neutral-900 mt-6 mb-3">{text}</h1>;
                if (level === 2) return <h2 key={block.id} className="text-xl font-semibold text-neutral-900 mt-5 mb-2">{text}</h2>;
                return <h3 key={block.id} className="text-lg font-semibold text-neutral-900 mt-4 mb-2">{text}</h3>;
              }
              if (block.type === 'paragraph') {
                return <p key={block.id} className="text-neutral-700 leading-relaxed mb-4">{text}</p>;
              }
              if (block.type === 'bulletListItem') {
                return <li key={block.id} className="text-neutral-700 leading-relaxed ml-4 mb-1">{text}</li>;
              }
              return <p key={block.id} className="text-neutral-700 leading-relaxed mb-4">{text}</p>;
            })
          ) : (
            <p className="text-neutral-500 italic">Содержимое статьи...</p>
          )}

          <p className="text-neutral-700 leading-relaxed mb-4">
            В этой статье мы подробно рассмотрим ключевые концепции и практические подходы, которые помогут вам
            стать более эффективным разработчиком. Понимание этих основ позволит вам принимать более обоснованные
            архитектурные решения и писать код, который легко поддерживать.
          </p>
          <p className="text-neutral-700 leading-relaxed mb-4">
            Опыт реальных проектов показывает, что теория и практика часто расходятся. Поэтому мы будем смотреть
            на конкретные примеры из продакшн-систем, с реальными метриками и результатами.
          </p>
          <blockquote className="border-l-4 border-primary-200 pl-5 italic text-neutral-600 my-5 py-1">
            «Хороший код — это не тот, который написан быстро. Это тот, который легко читать и изменять через год.»
          </blockquote>
          <p className="text-neutral-700 leading-relaxed">
            Надеюсь, эта статья была полезной! Если у вас есть вопросы или дополнения — пишите в комментариях.
          </p>
        </div>
      </div>

      <div className="card p-4 mb-5 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              liked
                ? 'bg-error-50 text-error-500 border border-error-200 hover:bg-error-100'
                : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:bg-neutral-100'
            }`}
          >
            <Heart size={16} className={liked ? 'fill-current' : ''} />
            {likeCount} {likeCount === 1 ? 'лайк' : likeCount >= 2 && likeCount <= 4 ? 'лайка' : 'лайков'}
          </button>
          <a href="#comments" className="flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-50 text-neutral-600 border border-neutral-200 text-sm font-medium hover:bg-neutral-100 transition-colors">
            <MessageCircle size={16} />
            {comments.length} комментариев
          </a>
        </div>
        <button
          onClick={() => setBookmarked(b => !b)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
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
              src={post.author.avatar}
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
              <button className="btn-primary h-8 px-4 text-xs">Подписаться</button>
            </div>
            <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">{post.author.bio}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-neutral-400">
              <span><strong className="text-neutral-600">{post.author.followersCount.toLocaleString()}</strong> подписчиков</span>
              <span><strong className="text-neutral-600">{post.author.postsCount}</strong> статей</span>
            </div>
          </div>
        </div>
      </div>

      <div id="comments" className="card p-5 sm:p-6 mb-5">
        <h2 className="text-base font-semibold text-neutral-900 mb-4">
          Комментарии · <span className="text-neutral-500 font-normal">{comments.length}</span>
        </h2>

        <div className="flex gap-3 mb-5">
          <img
            src={CURRENT_USER.avatar}
            alt={CURRENT_USER.displayName}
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
                disabled={!commentText.trim()}
                className="btn-primary text-xs px-4 py-2"
              >
                <MessageCircle size={13} />
                Оставить комментарий
              </button>
            </div>
          </div>
        </div>

        <div className="divide-y divide-neutral-100">
          {comments.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-6">Будьте первым — напишите комментарий!</p>
          ) : (
            comments.map(comment => <CommentCard key={comment.id} comment={comment} />)
          )}
        </div>
      </div>

      {relatedPosts.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-neutral-900 mb-3">Похожие статьи</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map(p => (
              <PostCard key={p.id} post={p} variant="compact" />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
