import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Reply, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import type { Comment } from '../../types';

interface CommentCardProps {
  comment: Comment;
  depth?: number;
}

export function CommentCard({ comment, depth = 0 }: CommentCardProps) {
  const [liked, setLiked] = useState(comment.isLiked);
  const [likeCount, setLikeCount] = useState(comment.likes);
  const [replyOpen, setReplyOpen] = useState(false);
  const [repliesVisible, setRepliesVisible] = useState(true);
  const [replyText, setReplyText] = useState('');

  const timeAgo = formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ru });

  const handleLike = () => {
    setLiked(l => !l);
    setLikeCount(c => liked ? c - 1 : c + 1);
  };

  return (
    <div className={`${depth > 0 ? 'ml-8 border-l-2 border-neutral-100 pl-4' : ''}`}>
      <div className="flex gap-3 py-3">
        <Link to={`/profile/${comment.author.username}`} className="flex-shrink-0 mt-0.5">
          <img
            src={comment.author.avatar}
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

          <p className="text-sm text-neutral-700 mt-1 leading-relaxed">{comment.content}</p>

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
                  disabled={!replyText.trim()}
                  className="btn-primary text-xs px-2.5 py-1.5 h-auto"
                >
                  Ответить
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {comment.replies && comment.replies.length > 0 && repliesVisible && (
        <div className="space-y-0">
          {comment.replies.map(reply => (
            <CommentCard key={reply.id} comment={reply} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
