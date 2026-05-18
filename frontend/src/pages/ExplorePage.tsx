import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PostCard } from '../components/post/PostCard';
import { TagChip } from '../components/ui/TagChip';
import { Avatar } from '../components/ui/Avatar';
import { explore } from '../api/feed';
import type { Post, Tag, User } from '../types';

export function ExplorePage() {
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      setError(null);
      explore(query.trim())
        .then(res => {
          setPosts(res.posts || []);
          setTags(res.tags || []);
          setUsers(res.users || []);
        })
        .catch(() => setError('Не удалось загрузить данные'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const hasQuery = query.trim().length > 0;

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-neutral-900 mb-1">Обзор</h1>
        <p className="text-sm text-neutral-500">Ищите статьи, авторов и темы</p>
      </div>

      <div className="relative mb-6">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Поиск по заголовку, описанию или тегу..."
          className="input-field pl-10 py-3 text-sm"
          autoFocus
        />
      </div>

      {error && (
        <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>
      )}

      {hasQuery && tags.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-neutral-700 mb-2">Теги</h2>
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => <TagChip key={tag.id} tag={tag} />)}
          </div>
        </div>
      )}

      {hasQuery && users.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-neutral-700 mb-2">Авторы</h2>
          <div className="card divide-y divide-neutral-100">
            {users.map(user => (
              <Link key={user.id} to={`/profile/${user.username}`} className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors">
                <Avatar user={user} size="sm" showName showUsername />
                <span className="text-xs text-neutral-400">{user.postsCount} статей</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold text-neutral-700 mb-3">
          {hasQuery ? `Статьи · ${posts.length}` : 'Все статьи'}
        </h2>
        {loading ? (
          <div className="card p-8 text-center text-sm text-neutral-500">Загрузка...</div>
        ) : posts.length === 0 ? (
          <div className="card p-12 text-center">
            <Search size={40} className="text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 font-medium">Ничего не найдено</p>
            <p className="text-sm text-neutral-400 mt-1">Попробуйте другой запрос</p>
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map(post => <PostCard key={post.id} post={post} />)}
          </div>
        )}
      </div>
    </div>
  );
}
