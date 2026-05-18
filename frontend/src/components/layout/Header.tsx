import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { SquarePen as PenSquare, Bell, Search, Menu, X, BookOpen, User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { CURRENT_USER, NOTIFICATIONS } from '../../data/mockData';

interface HeaderProps {
  onMenuToggle: () => void;
  mobileMenuOpen: boolean;
}

export function Header({ onMenuToggle, mobileMenuOpen }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = NOTIFICATIONS.filter(n => !n.isRead).length;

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
                  <div className="p-4 border-b border-neutral-100">
                    <h3 className="text-sm font-semibold text-neutral-900">Уведомления</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {NOTIFICATIONS.map(n => (
                      <div key={n.id} className={`flex gap-3 p-3 hover:bg-neutral-50 transition-colors cursor-pointer ${!n.isRead ? 'bg-primary-50/40' : ''}`}>
                        <img src={n.actor.avatar} alt={n.actor.displayName} className="w-8 h-8 rounded-full flex-shrink-0 mt-0.5" />
                        <div className="min-w-0">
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
                      </div>
                    ))}
                  </div>
                  <div className="p-3 border-t border-neutral-100 text-center">
                    <button className="text-xs text-primary-600 font-medium hover:text-primary-700">Посмотреть все</button>
                  </div>
                </div>
              )}
            </div>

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
                  src={CURRENT_USER.avatar}
                  alt={CURRENT_USER.displayName}
                  className="w-7 h-7 rounded-full object-cover"
                />
                <ChevronDown size={14} className={`text-neutral-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-neutral-200 rounded-xl shadow-elevated z-50 animate-fade-in overflow-hidden">
                  <div className="p-3 border-b border-neutral-100">
                    <p className="text-sm font-medium text-neutral-900">{CURRENT_USER.displayName}</p>
                    <p className="text-xs text-neutral-500">@{CURRENT_USER.username}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      to={`/profile/${CURRENT_USER.username}`}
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
                    <button className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-neutral-700 hover:bg-neutral-50 rounded-lg transition-colors">
                      <Settings size={15} />
                      Настройки
                    </button>
                    <div className="border-t border-neutral-100 mt-1.5 pt-1.5">
                      <button className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-error-500 hover:bg-error-50 rounded-lg transition-colors">
                        <LogOut size={15} />
                        Выйти
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${diffMins} мин назад`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} ч назад`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} д назад`;
}
