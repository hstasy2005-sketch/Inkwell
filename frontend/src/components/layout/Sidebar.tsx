import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Users, Flame } from 'lucide-react';
import { listTags } from '../../api/tags';
import { listPosts } from '../../api/posts';
import type { Post, Tag, User } from '../../types';
import { TagChip } from '../ui/TagChip';
import { Avatar } from '../ui/Avatar';

export function Sidebar() {
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listPosts({ feed: 'trending', perPage: 6 }).catch(() => null),
      listTags().catch(() => []),
    ]).then(([postsRes, tagsRes]) => {
      if (cancelled) return;
      if (postsRes) setTrendingPosts(postsRes.items.slice(0, 4));
      setTags(tagsRes);
    });
    return () => { cancelled = true; };
  }, []);

  const popularTags = [...tags].sort((a, b) => b.postsCount - a.postsCount).slice(0, 10);

  const topAuthors: User[] = [];
  const seen = new Set<string>();
  for (const p of trendingPosts) {
    if (!seen.has(p.author.id)) {
      seen.add(p.author.id);
      topAuthors.push(p.author);
    }
    if (topAuthors.length >= 4) break;
  }

  return (
    <aside className="w-64 flex-shrink-0 space-y-5">
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Flame size={16} className="text-accent-500" />
          <h2 className="section-title text-sm">Популярное</h2>
        </div>
        <div className="space-y-3">
          {trendingPosts.length === 0 ? (
            <p className="text-xs text-neutral-400">Загрузка...</p>
          ) : (
            trendingPosts.map((post, i) => (
              <Link key={post.id} to={`/post/${post.slug}`} className="flex gap-2.5 group">
                <span className="text-xl font-bold text-neutral-200 leading-none flex-shrink-0 w-5 text-center">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-neutral-800 line-clamp-2 group-hover:text-primary-600 transition-colors leading-relaxed">
                    {post.title}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">{post.views.toLocaleString()} просмотров</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp size={16} className="text-primary-500" />
          <h2 className="section-title text-sm">Популярные теги</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {popularTags.map(tag => (
            <TagChip key={tag.id} tag={tag} size="sm" />
          ))}
        </div>
        <Link to="/tags" className="text-xs text-primary-600 hover:text-primary-700 font-medium mt-3 block">
          Все теги →
        </Link>
      </div>

      {topAuthors.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Users size={16} className="text-success-500" />
            <h2 className="section-title text-sm">Авторы</h2>
          </div>
          <div className="space-y-3">
            {topAuthors.map(user => (
              <div key={user.id} className="flex items-center justify-between">
                <Link to={`/profile/${user.username}`}>
                  <Avatar user={user} size="sm" showName showUsername />
                </Link>
                <Link
                  to={`/profile/${user.username}`}
                  className="text-xs font-medium text-primary-600 hover:text-primary-700 border border-primary-200 hover:border-primary-300 hover:bg-primary-50 px-2.5 py-1 rounded-full transition-all flex-shrink-0"
                >
                  Читать
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
