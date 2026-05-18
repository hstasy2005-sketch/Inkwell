import { useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Calendar, Users, BookOpen, Heart } from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';
import { USERS, POSTS, CURRENT_USER } from '../data/mockData';
import { PostCard } from '../components/post/PostCard';

type ProfileTab = 'posts' | 'liked';

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const user = USERS.find(u => u.username === username);
  const [tab, setTab] = useState<ProfileTab>('posts');
  const [following, setFollowing] = useState(false);

  if (!user) return <Navigate to="/" replace />;

  const isOwn = user.id === CURRENT_USER.id;
  const userPosts = POSTS.filter(p => p.author.id === user.id);
  const likedPosts = POSTS.filter(p => p.isLiked).slice(0, 4);
  const joinedDate = format(new Date(user.joinedAt), 'LLLL yyyy', { locale: ru });

  const tabs = [
    { id: 'posts' as ProfileTab, label: `Статьи (${userPosts.length})` },
    { id: 'liked' as ProfileTab, label: 'Понравилось' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="card overflow-hidden mb-5">
        <div className="h-28 bg-gradient-to-r from-primary-500 to-primary-600" />

        <div className="px-5 sm:px-6 pb-5">
          <div className="flex items-end justify-between -mt-10 mb-4 flex-wrap gap-3">
            <img
              src={user.avatar}
              alt={user.displayName}
              className="w-20 h-20 rounded-xl object-cover border-4 border-white shadow-card"
            />
            {isOwn ? (
              <button className="btn-secondary">Редактировать профиль</button>
            ) : (
              <button
                onClick={() => setFollowing(f => !f)}
                className={following ? 'btn-secondary' : 'btn-primary'}
              >
                {following ? 'Отписаться' : 'Подписаться'}
              </button>
            )}
          </div>

          <h1 className="text-xl font-bold text-neutral-900">{user.displayName}</h1>
          <p className="text-sm text-neutral-500">@{user.username}</p>

          {user.bio && (
            <p className="text-sm text-neutral-700 mt-2 leading-relaxed max-w-lg">{user.bio}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-neutral-500">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} />
              На платформе с {joinedDate}
            </span>
          </div>

          <div className="flex gap-5 mt-4 pt-4 border-t border-neutral-100">
            <div className="text-center">
              <p className="text-lg font-bold text-neutral-900">{user.postsCount}</p>
              <p className="text-xs text-neutral-500 flex items-center gap-1"><BookOpen size={11} />Статей</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-neutral-900">{user.followersCount.toLocaleString()}</p>
              <p className="text-xs text-neutral-500 flex items-center gap-1"><Users size={11} />Подписчиков</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-neutral-900">{user.followingCount}</p>
              <p className="text-xs text-neutral-500">Подписок</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-neutral-900">
                {userPosts.reduce((acc, p) => acc + p.likes, 0).toLocaleString()}
              </p>
              <p className="text-xs text-neutral-500 flex items-center gap-1"><Heart size={11} />Лайков</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex border-b border-neutral-200 mb-4">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
              tab === t.id
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-neutral-500 hover:text-neutral-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {tab === 'posts' && (
          userPosts.length === 0 ? (
            <div className="card p-12 text-center">
              <BookOpen size={40} className="text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500">Статей пока нет</p>
            </div>
          ) : (
            userPosts.map(post => <PostCard key={post.id} post={post} />)
          )
        )}
        {tab === 'liked' && (
          likedPosts.length === 0 ? (
            <div className="card p-12 text-center">
              <Heart size={40} className="text-neutral-300 mx-auto mb-3" />
              <p className="text-neutral-500">Понравившихся статей нет</p>
            </div>
          ) : (
            likedPosts.map(post => <PostCard key={post.id} post={post} />)
          )
        )}
      </div>
    </div>
  );
}
