import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Reply, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import type { Comment } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { createComment, deleteComment, likeComment, unlikeComment } from '../../api/comments';
import { formatTimeAgo } from '../../utils/time';
import { withAvatar, onAvatarError } from '../../utils/images';

interface CommentCardProps {
  comment: Comment;
  depth?: number;
  postSlug: string;
  onChanged: () => void;
}

export function CommentCard({ comment, depth = 0, postSlug, onChanged }: CommentCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(comment.isLiked);
  const [likeCount, setLikeCount] = useState(comment.likes);
  const [replyOpen, setReplyOpen] = useState(false);
  const [repliesVisible, setRepliesVisible] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busy, setBusy] = useState(false);

  const timeAgo = formatTimeAgo(comment.createdAt);
  const canDelete = user && user.id === comment.author.id;

  const handleLike = async () => {
    if (!user) { navigate('/login'); return; }
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setLikeCount(c => next ? c + 1 : c - 1);
    try {
      if (next) await likeComment(comment.id);
      else await unlikeComment(comment.id);
    } catch {
      setLiked(!next);
      setLikeCount(c => next ? c - 1 : c + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReply = async () => {
    if (!user) { navigate('/login'); return; }
    if (!replyText.trim() || submitting) return;
    setSubmitting(true);
    try {
      await createComment(postSlug, replyText.trim(), comment.id);
      setReplyText('');
      setReplyOpen(false);
      onChanged();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Удалить комментарий?')) return;
    try {
      await deleteComment(comment.id);
      onChanged();
    } catch { }
  };

  return (
    <div className={`${depth > 0 ? 'ml-8 border-l-2 border-neutral-100 pl-4' : ''}`}>
      <div className="flex gap-3 py-3">
        <Link to={`/profile/${comment.author.username}`} className="flex-shrink-0 mt-0.5">
          <img
            src={withAvatar(comment.author.avatar)}
            onError={onAvatarError}
            alt={comment.author.displayName}
            className="w-8 h-8 rounded-full object-cover hover:opacity-80 transition-opacity"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <Link
              to={`/profile/${comment.author.username}`}
              className="text-sm font-semibold text-neutral-900 hover:text-primary-600 transition-colors"
            >
              {comment.author.displayName}
            </Link>
            <span className="text-xs text-neutral-400">{timeAgo}</span>
          </div>

          <p className="text-sm text-neutral-700 mt-1 leading-relaxed whitespace-pre-wrap">{comment.content}</p>

          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={handleLike}
              className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg transition-all ${
                liked ? 'text-error-500 bg-error-50 hover:bg-error-100' : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <Heart size={12} className={liked ? 'fill-current' : ''} />
              {likeCount > 0 ? likeCount : ''}
            </button>

            {depth === 0 && (
              <button
                onClick={() => setReplyOpen(o => !o)}
                className="flex items-center gap-1 text-xs font-medium text-neutral-400 hover:text-neutral-700 px-2 py-1 rounded-lg hover:bg-neutral-100 transition-all"
              >
                <Reply size={12} />
                Ответить
              </button>
            )}

            {canDelete && (
              <button
                onClick={handleDelete}
                className="flex items-center gap-1 text-xs font-medium text-neutral-400 hover:text-error-500 px-2 py-1 rounded-lg hover:bg-error-50 transition-all"
              >
                <Trash2 size={12} />
                Удалить
              </button>
            )}

            {comment.replies && comment.replies.length > 0 && depth === 0 && (
              <button
                onClick={() => setRepliesVisible(v => !v)}
                className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-600 ml-1"
              >
                {repliesVisible ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                {comment.replies.length} {comment.replies.length === 1 ? 'ответ' : 'ответа'}
              </button>
            )}
          </div>

          {replyOpen && (
            <div className="mt-3 flex gap-2 animate-scale-in">
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Напишите ответ..."
                rows={2}
                className="textarea-field text-sm flex-1"
              />
              <div className="flex flex-col gap-1.5">
                <button
                  onClick={() => { setReplyOpen(false); setReplyText(''); }}
                  className="btn-secondary text-xs px-2.5 py-1.5 h-auto"
                >
                  Отмена
                </button>
                <button
                  disabled={!replyText.trim() || submitting}
                  onClick={handleSubmitReply}
                  className="btn-primary text-xs px-2.5 py-1.5 h-auto"
                >
                  {submitting ? '...' : 'Ответить'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {comment.replies && comment.replies.length > 0 && repliesVisible && (
        <div className="space-y-0">
          {comment.replies.map(reply => (
            <CommentCard
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              postSlug={postSlug}
              onChanged={onChanged}
            />
          ))}
        </div>
      )}
    </div>
  );
}
