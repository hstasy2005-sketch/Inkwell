import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Clock, Flame, Bookmark, SquarePen as PenSquare } from 'lucide-react';
import { POSTS, TAGS, CURRENT_USER } from '../data/mockData';
import { PostCard } from '../components/post/PostCard';

type FeedTab = 'feed' | 'latest' | 'trending' | 'bookmarks';

export function HomePage() {
  const [activeTab, setActiveTab] = useState<FeedTab>('feed');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const tabs: { id: FeedTab; label: string; icon: React.ReactNode }[] = [
    { id: 'feed', label: 'Для вас', icon: <Flame size={15} /> },
    { id: 'latest', label: 'Новое', icon: <Clock size={15} /> },
    { id: 'trending', label: 'Тренды', icon: <TrendingUp size={15} /> },
    { id: 'bookmarks', label: 'Закладки', icon: <Bookmark size={15} /> },
  ];

  const filteredPosts = POSTS.filter(post => {
    if (activeTab === 'bookmarks') return post.isBookmarked;
    if (selectedTag) return post.tags.some(t => t.slug === selectedTag);
    return true;
  }).sort((a, b) => {
    if (activeTab === 'trending') return b.likes - a.likes;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const featuredPost = POSTS.sort((a, b) => b.views - a.views)[0];
  const popularTags = TAGS.slice(0, 8);

  return (
    <div className="space-y-5">
      <div className="card p-5 bg-gradient-to-r from-primary-600 to-primary-700 border-0 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-primary-100 text-sm">Привет, {CURRENT_USER.displayName.split(' ')[0]}!</p>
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

      <div>
        <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider mb-3">Топ недели</h2>
        <PostCard post={featuredPost} variant="featured" />
      </div>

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
        {filteredPosts.length === 0 ? (
          <div className="card p-12 text-center">
            <Bookmark size={40} className="text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500 font-medium">Нет статей</p>
            <p className="text-sm text-neutral-400 mt-1">
              {activeTab === 'bookmarks' ? 'Вы ещё не добавили ничего в закладки' : 'Статьи не найдены'}
            </p>
          </div>
        ) : (
          filteredPosts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
