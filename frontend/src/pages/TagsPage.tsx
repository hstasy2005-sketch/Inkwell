import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, TrendingUp, Hash } from 'lucide-react';
import { listTags } from '../api/tags';
import type { Tag } from '../types';

export function TagsPage() {
  const [search, setSearch] = useState('');
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listTags()
      .then(setTags)
      .catch(() => setTags([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return tags
      .filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.postsCount - a.postsCount);
  }, [tags, search]);

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-neutral-900 mb-1">Теги</h1>
        <p className="text-sm text-neutral-500">Исследуйте темы, которые вам интересны</p>
      </div>

      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Найти тег..."
          className="input-field pl-9"
        />
      </div>

      {loading ? (
        <div className="card p-8 text-center text-sm text-neutral-500">Загрузка...</div>
      ) : (
        <>
          {!search && filtered.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={16} className="text-accent-500" />
                <h2 className="text-sm font-semibold text-neutral-700">Самые популярные</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filtered.slice(0, 6).map(tag => (
                  <Link
                    key={tag.id}
                    to={`/tags/${tag.slug}`}
                    className="card p-4 hover:shadow-card-hover transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${tag.color}20` }}>
                        <Hash size={14} style={{ color: tag.color }} />
                      </div>
                      <span className="text-sm font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors">
                        {tag.name}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400">{tag.postsCount} статей</p>
                    <div className="h-1 rounded-full mt-2 opacity-30" style={{ backgroundColor: tag.color }} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-sm font-semibold text-neutral-700 mb-3">
              {search ? `Результаты для «${search}»` : 'Все теги'}
              <span className="text-neutral-400 font-normal ml-1.5">· {filtered.length}</span>
            </h2>
            <div className="card divide-y divide-neutral-100">
              {filtered.map(tag => (
                <Link
                  key={tag.id}
                  to={`/tags/${tag.slug}`}
                  className="flex items-center justify-between p-4 hover:bg-neutral-50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${tag.color}18` }}
                    >
                      <Hash size={15} style={{ color: tag.color }} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900 group-hover:text-primary-600 transition-colors">
                        #{tag.name}
                      </p>
                      <p className="text-xs text-neutral-400">{tag.postsCount} публикаций</p>
                    </div>
                  </div>
                </Link>
              ))}
              {filtered.length === 0 && (
                <div className="p-12 text-center">
                  <Hash size={32} className="text-neutral-300 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500">Теги не найдены</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
