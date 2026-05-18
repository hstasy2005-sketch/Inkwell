import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { SquarePen as PenSquare, Bell, Search, Menu, X, BookOpen, User, LogOut, ChevronDown, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { listNotifications, markAllRead, markRead } from '../../api/notifications';
import type { Notification } from '../../types';
import { formatTimeAgo } from '../../utils/time';
import { withAvatar, onAvatarError } from '../../utils/images';

interface HeaderProps {
  onMenuToggle: () => void;
  mobileMenuOpen: boolean;
}

export function Header({ onMenuToggle, mobileMenuOpen }: HeaderProps) {
  const { user, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    let cancelled = false;
    listNotifications(1, 20)
      .then(res => { if (!cancelled) setNotifications(res.items); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch { }
  };

  const handleNotifClick = async (n: Notification) => {
    if (!n.isRead) {
      try {
        await markRead(n.id);
        setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, isRead: true } : x));
      } catch { }
    }
    if (n.postSlug) {
      navigate(`/post/${n.postSlug}`);
      setNotifOpen(false);
    } else if (n.type === 'follow') {
      navigate(`/profile/${n.actor.username}`);
      setNotifOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-neutral-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden btn-ghost p-2 -ml-2"
              onClick={onMenuToggle}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center group-hover:bg-primary-700 transition-colors">
                <BookOpen size={16} className="text-white" />
              </div>
              <span className="font-semibold text-neutral-900 text-base hidden sm:block">Inkwell</span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/"
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                isActive('/') ? 'bg-primary-50 text-primary-700' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              Лента
            </Link>
            <Link
              to="/explore"
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                isActive('/explore') ? 'bg-primary-50 text-primary-700' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              Обзор
            </Link>
            <Link
              to="/tags"
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                isActive('/tags') ? 'bg-primary-50 text-primary-700' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              Теги
            </Link>
          </nav>

          <div className="flex items-center gap-1.5">
            {searchOpen ? (
              <form onSubmit={handleSearch} className="flex items-center animate-scale-in">
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Поиск статей..."
                  className="input-field text-sm w-48 sm:w-64 h-8 py-1.5"
                  onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                />
                <button type="button" className="btn-ghost p-1.5 ml-1" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}>
                  <X size={16} />
                </button>
              </form>
            ) : (
              <button className="btn-ghost p-2" onClick={() => setSearchOpen(true)} aria-label="Поиск">
                <Search size={18} />
              </button>
            )}

            {user && (
              <div className="relative" ref={notifRef}>
                <button
                  className="btn-ghost p-2 relative"
                  onClick={() => { setNotifOpen(o => !o); setProfileOpen(false); }}
                  aria-label="Уведомления"
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-error-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-neutral-200 rounded-xl shadow-elevated z-50 animate-fade-in overflow-hidden">
                    <div className="p-4 border-b border-neutral-100 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-neutral-900">Уведомления</h3>
                      {unreadCount > 0 && (
                        <button onClick={handleMarkAll} className="text-xs text-primary-600 font-medium hover:text-primary-700">
                          Прочитать все
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-sm text-neutral-500">Нет уведомлений</p>
                      ) : (
                        notifications.map(n => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleNotifClick(n)}
                            className={`w-full text-left flex gap-3 p-3 hover:bg-neutral-50 transition-colors ${!n.isRead ? 'bg-primary-50/40' : ''}`}
                          >
                            <img src={n.actor.avatar} alt={n.actor.displayName} className="w-8 h-8 rounded-full flex-shrink-0 mt-0.5" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-neutral-700 leading-relaxed">
                                <span className="font-medium">{n.actor.displayName}</span>{' '}
                                {n.type === 'like' && 'оценил(а) вашу статью'}
                                {n.type === 'comment' && 'прокомментировал(а) вашу статью'}
                                {n.type === 'follow' && 'подписался(ась) на вас'}
                                {n.type === 'reply' && 'ответил(а) на ваш комментарий'}
                                {n.postTitle && <span className="font-medium"> «{n.postTitle}»</span>}
                              </p>
                              <p className="text-[11px] text-neutral-400 mt-0.5">{formatTimeAgo(n.createdAt)}</p>
                            </div>
                            {!n.isRead && <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0 mt-1.5" />}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user ? (
              <>
                <Link to="/create" className="btn-primary hidden sm:inline-flex h-8 px-3 text-xs">
                  <PenSquare size={14} />
                  Написать
                </Link>

                <div className="relative" ref={profileRef}>
                  <button
                    className="flex items-center gap-1.5 hover:opacity-80 transition-opacity pl-1"
                    onClick={() => { setProfileOpen(o => !o); setNotifOpen(false); }}
                  >
                    <img
                      src={withAvatar(user.avatar)}
                      onError={onAvatarError}
                      alt={user.displayName}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                    <ChevronDown size={14} className={`text-neutral-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-neutral-200 rounded-xl shadow-elevated z-50 animate-fade-in overflow-hidden">
                      <div className="p-3 border-b border-neutral-100">
                        <p className="text-sm font-medium text-neutral-900">{user.displayName}</p>
                        <p className="text-xs text-neutral-500">@{user.username}</p>
                      </div>
                      <div className="p-1.5">
                        <Link
                          to={`/profile/${user.username}`}
                          className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors"
                          onClick={() => setProfileOpen(false)}
                        >
                          <User size={15} />
                          Мой профиль
                        </Link>
                        <Link
                          to="/create"
                          className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors sm:hidden"
                          onClick={() => setProfileOpen(false)}
                        >
                          <PenSquare size={15} />
                          Написать статью
                        </Link>
                        <div className="border-t border-neutral-100 mt-1.5 pt-1.5">
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-error-500 hover:bg-error-50 rounded-lg transition-colors"
                          >
                            <LogOut size={15} />
                            Выйти
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link to="/login" className="btn-primary h-8 px-3 text-xs">
                <LogIn size={14} />
                Войти
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
