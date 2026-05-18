import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Clock, Flame, Bookmark, SquarePen as PenSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { listPosts, getFeatured } from '../api/posts';
import { listTags } from '../api/tags';
import type { Post, Tag } from '../types';
import type { Feed } from '../api/posts';
import { PostCard } from '../components/post/PostCard';

type FeedTab = 'feed' | 'latest' | 'trending' | 'bookmarks';

const TAB_TO_FEED: Record<FeedTab, Feed> = {
  feed: 'for_you',
  latest: 'latest',
  trending: 'trending',
  bookmarks: 'bookmarks',
};

export function HomePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<FeedTab>('latest');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [featured, setFeatured] = useState<Post | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getFeatured().catch(() => null),
      listTags().catch(() => []),
    ]).then(([f, t]) => {
      if (cancelled) return;
      setFeatured(f);
      setTags(t);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listPosts({
      feed: TAB_TO_FEED[activeTab],
      tag: selectedTag ?? undefined,
      perPage: 20,
    })
      .then(res => { if (!cancelled) setPosts(res.items); })
      .catch(err => {
        if (cancelled) return;
        if (activeTab === 'bookmarks' && !user) {
          setError('Войдите, чтобы видеть закладки');
        } else {
          setError(err?.message || 'Не удалось загрузить статьи');
        }
        setPosts([]);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeTab, selectedTag, user]);

  const tabs: { id: FeedTab; label: string; icon: React.ReactNode }[] = [
    { id: 'feed', label: 'Для вас', icon: <Flame size={15} /> },
    { id: 'latest', label: 'Новое', icon: <Clock size={15} /> },
    { id: 'trending', label: 'Тренды', icon: <TrendingUp size={15} /> },
    { id: 'bookmarks', label: 'Закладки', icon: <Bookmark size={15} /> },
  ];

  const popularTags = tags.slice(0, 8);

  return (
    <div className="space-y-5">
      {user ? (
        <div className="card p-5 bg-gradient-to-r from-primary-600 to-primary-700 border-0 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm">Привет, {user.displayName.split(' ')[0]}!</p>
              <h1 className="text-xl font-semibold mt-0.5">Что будем читать сегодня?</h1>
            </div>
            <Link
              to="/create"
              className="flex items-center gap-2 bg-white text-primary-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-50 transition-colors flex-shrink-0"
            >
              <PenSquare size={15} />
              Написать
            </Link>
          </div>
        </div>
      ) : (
        <div className="card p-5 bg-gradient-to-r from-primary-600 to-primary-700 border-0 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-100 text-sm">Добро пожаловать в Inkwell</p>
              <h1 className="text-xl font-semibold mt-0.5">Войдите, чтобы писать и обсуждать</h1>
            </div>
            <Link
              to="/login"
              className="flex items-center gap-2 bg-white text-primary-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-50 transition-colors flex-shrink-0"
            >
              Войти
            </Link>
          </div>
        </div>
      )}

      {featured && (
        <div>
          <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-3">Топ недели</h2>
          <PostCard post={featured} variant="featured" />
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedTag(null)}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
            !selectedTag ? 'bg-primary-600 text-white' : 'bg-white border border-neutral-200 text-neutral-600 hover:border-neutral-300'
          }`}
        >
          Все
        </button>
        {popularTags.map(tag => (
          <button
            key={tag.id}
            onClick={() => setSelectedTag(selectedTag === tag.slug ? null : tag.slug)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
              selectedTag === tag.slug
                ? 'border-transparent text-white'
                : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
            }`}
            style={selectedTag === tag.slug ? { backgroundColor: tag.color, borderColor: tag.color } : {}}
          >
            #{tag.name}
          </button>
        ))}
      </div>

      <div className="flex border-b border-neutral-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
              activeTab === tab.id
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-200'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="card p-12 text-center text-sm text-neutral-500">Загрузка...</div>
        ) : error ? (
          <div className="card p-12 text-center">
            <p className="text-neutral-500 font-medium">{error}</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="card p-12 text-center">
            <Bookmark size={40} className="text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 font-medium">Нет статей</p>
            <p className="text-sm text-neutral-400 mt-1">
              {activeTab === 'bookmarks' ? 'Вы ещё не добавили ничего в закладки' : 'Статьи не найдены'}
            </p>
          </div>
        ) : (
          posts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
