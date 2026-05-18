import { useCallback, useEffect, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Calendar, Users, BookOpen, Heart } from 'lucide-react';
import { PostCard } from '../components/post/PostCard';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import { followUser, getUser, getUserLiked, getUserPosts, unfollowUser } from '../api/users';
import { formatDate } from '../utils/time';
import { withAvatar, onAvatarError } from '../utils/images';
import type { Post, User } from '../types';

type ProfileTab = 'posts' | 'liked';

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: viewer } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState<ProfileTab>('posts');
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [likedPosts, setLikedPosts] = useState<Post[]>([]);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const loadUser = useCallback(async (uname: string) => {
    try {
      const u = await getUser(uname);
      setUser(u);
      setFollowing(Boolean(u.isFollowing));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    setNotFound(false);
    Promise.all([
      loadUser(username),
      getUserPosts(username, 1, 30).then(r => setUserPosts(r.items)).catch(() => setUserPosts([])),
      getUserLiked(username, 1, 30).then(r => setLikedPosts(r.items)).catch(() => setLikedPosts([])),
    ]).finally(() => setLoading(false));
  }, [username, loadUser, viewer?.id]);

  const handleFollow = async () => {
    if (!user || !viewer || followBusy) return;
    setFollowBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      if (next) {
        await followUser(user.username);
      } else {
        await unfollowUser(user.username);
      }
      setUser(u => u ? { ...u, followersCount: u.followersCount + (next ? 1 : -1) } : u);
    } catch {
      setFollowing(!next);
    } finally {
      setFollowBusy(false);
    }
  };

  if (notFound) return <Navigate to="/" replace />;
  if (loading || !user) {
    return <div className="card p-8 text-center text-sm text-neutral-500">Загрузка...</div>;
  }

  const isOwn = viewer?.id === user.id;
  const joinedDate = formatDate(user.joinedAt);

  const tabs = [
    { id: 'posts' as ProfileTab, label: `Статьи (${user.postsCount})` },
    { id: 'liked' as ProfileTab, label: 'Понравилось' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="card overflow-hidden mb-5">
        <div className="h-28 bg-gradient-to-r from-primary-500 to-primary-600" />

        <div className="px-5 sm:px-6 pb-5">
          <div className="flex items-end justify-between -mt-10 mb-4 flex-wrap gap-3">
            <img
              src={withAvatar(user.avatar)}
              onError={onAvatarError}
              alt={user.displayName}
              className="w-20 h-20 rounded-xl object-cover border-4 border-white shadow-card bg-neutral-100"
            />
            {isOwn ? (
              <button className="btn-secondary" disabled>Редактировать профиль</button>
            ) : viewer ? (
              <button
                onClick={handleFollow}
                disabled={followBusy}
                className={following ? 'btn-secondary' : 'btn-primary'}
              >
                {following ? 'Отписаться' : 'Подписаться'}
              </button>
            ) : null}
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
