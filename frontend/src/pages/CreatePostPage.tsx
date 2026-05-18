import { useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCreateBlockNote } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/mantine';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import { Save, Eye, X, Image, Plus, CircleAlert as AlertCircle } from 'lucide-react';
import { TAGS, POSTS, CURRENT_USER } from '../data/mockData';
import type { Tag } from '../types';

interface CreatePostPageProps {
  mode?: 'create' | 'edit';
}

export function CreatePostPage({ mode = 'create' }: CreatePostPageProps) {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();
  const existingPost = mode === 'edit' ? POSTS.find(p => p.slug === slug) : null;

  const [title, setTitle] = useState(existingPost?.title || '');
  const [excerpt, setExcerpt] = useState(existingPost?.excerpt || '');
  const [coverUrl, setCoverUrl] = useState(existingPost?.coverImage || '');
  const [selectedTags, setSelectedTags] = useState<Tag[]>(existingPost?.tags || []);
  const [tagDropdown, setTagDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editor = useCreateBlockNote(existingPost?.content ? { initialContent: existingPost.content as any } : {});

  const toggleTag = (tag: Tag) => {
    setSelectedTags(prev =>
      prev.find(t => t.id === tag.id) ? prev.filter(t => t.id !== tag.id) : [...prev, tag]
    );
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Укажите заголовок';
    if (!excerpt.trim()) errs.excerpt = 'Добавьте краткое описание';
    if (selectedTags.length === 0) errs.tags = 'Выберите хотя бы один тег';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = useCallback(async () => {
    if (!validate()) return;
    setSaving(true);
    await new Promise(r => setTimeout(r, 800));
    setSaving(false);
    navigate('/');
  }, [title, excerpt, selectedTags, navigate]);

  const wordCount = title.split(/\s+/).filter(Boolean).length + excerpt.split(/\s+/).filter(Boolean).length;

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-ghost p-2"
            aria-label="Назад"
          >
            <X size={18} />
          </button>
          <div>
            <h1 className="text-base font-semibold text-neutral-900">
              {mode === 'edit' ? 'Редактировать статью' : 'Новая статья'}
            </h1>
            <p className="text-xs text-neutral-400">{wordCount} слов · черновик</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreview(p => !p)}
            className={`btn-secondary h-8 px-3 text-xs ${preview ? 'bg-primary-50 border-primary-200 text-primary-700' : ''}`}
          >
            <Eye size={14} />
            {preview ? 'Редактор' : 'Предпросмотр'}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-secondary h-8 px-3 text-xs"
          >
            Черновик
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary h-8 px-4 text-xs"
          >
            {saving ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Публикация...
              </span>
            ) : (
              <>
                <Save size={13} />
                Опубликовать
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <div className="card overflow-hidden">
            {coverUrl ? (
              <div className="relative group">
                <img src={coverUrl} alt="Обложка" className="w-full h-48 object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    onClick={() => setCoverUrl('')}
                    className="bg-white text-neutral-700 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-neutral-100"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-48 bg-gradient-to-br from-neutral-100 to-neutral-50 flex flex-col items-center justify-center gap-2 border-b border-neutral-100">
                <Image size={32} className="text-neutral-300" />
                <p className="text-sm text-neutral-400 font-medium">Добавьте обложку</p>
                <input
                  type="url"
                  placeholder="URL изображения..."
                  className="input-field w-64 text-xs mt-1 h-8"
                  onBlur={e => setCoverUrl(e.target.value)}
                />
              </div>
            )}
          </div>

          <div>
            <textarea
              value={title}
              onChange={e => { setTitle(e.target.value); setErrors(p => ({ ...p, title: '' })); }}
              placeholder="Заголовок статьи..."
              rows={2}
              className={`w-full text-2xl sm:text-3xl font-bold text-neutral-900 bg-transparent border-0 border-b resize-none outline-none placeholder:text-neutral-300 leading-tight py-2 ${
                errors.title ? 'border-error-400' : 'border-neutral-200 focus:border-primary-400'
              } transition-colors`}
              style={{ fontFamily: 'Lora, serif' }}
            />
            {errors.title && (
              <p className="flex items-center gap-1 text-xs text-error-500 mt-1">
                <AlertCircle size={12} /> {errors.title}
              </p>
            )}
          </div>

          <div>
            <textarea
              value={excerpt}
              onChange={e => { setExcerpt(e.target.value); setErrors(p => ({ ...p, excerpt: '' })); }}
              placeholder="Краткое описание (будет показано в ленте)..."
              rows={2}
              className={`textarea-field text-sm ${errors.excerpt ? 'border-error-400 ring-1 ring-error-400' : ''}`}
            />
            {errors.excerpt && (
              <p className="flex items-center gap-1 text-xs text-error-500 mt-1">
                <AlertCircle size={12} /> {errors.excerpt}
              </p>
            )}
          </div>

          <div className={`card overflow-hidden ${preview ? 'hidden' : ''}`}>
            <div className="border-b border-neutral-100 px-4 py-2">
              <p className="text-xs text-neutral-400">Текст статьи</p>
            </div>
            <div className="p-4 min-h-64">
              <BlockNoteView
                editor={editor}
                theme="light"
              />
            </div>
          </div>

          {preview && (
            <div className="card p-6 animate-scale-in">
              <div className="prose-content">
                <h1 className="text-2xl font-bold text-neutral-900 mb-3" style={{ fontFamily: 'Lora, serif' }}>
                  {title || 'Заголовок статьи'}
                </h1>
                <p className="text-neutral-500 mb-4 text-sm">{excerpt || 'Краткое описание...'}</p>
                <div className="border-t border-neutral-100 pt-4 text-neutral-700 leading-relaxed text-sm">
                  Предпросмотр контента из редактора...
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Автор</h3>
            <div className="flex items-center gap-2.5">
              <img src={CURRENT_USER.avatar} alt={CURRENT_USER.displayName} className="w-9 h-9 rounded-full object-cover" />
              <div>
                <p className="text-sm font-medium text-neutral-900">{CURRENT_USER.displayName}</p>
                <p className="text-xs text-neutral-400">@{CURRENT_USER.username}</p>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Теги</h3>
            {errors.tags && (
              <p className="flex items-center gap-1 text-xs text-error-500 mb-2">
                <AlertCircle size={12} /> {errors.tags}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {selectedTags.map(tag => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors"
                  style={{ backgroundColor: `${tag.color}20`, color: tag.color, border: `1px solid ${tag.color}40` }}
                >
                  #{tag.name}
                  <X size={10} />
                </button>
              ))}
            </div>
            <div className="relative">
              <button
                onClick={() => setTagDropdown(o => !o)}
                className="btn-secondary w-full text-xs h-8 justify-center"
              >
                <Plus size={13} />
                Добавить тег
              </button>
              {tagDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-neutral-200 rounded-xl shadow-elevated z-10 p-2 max-h-48 overflow-y-auto animate-fade-in">
                  {TAGS.filter(t => !selectedTags.find(s => s.id === t.id)).map(tag => (
                    <button
                      key={tag.id}
                      onClick={() => { toggleTag(tag); setTagDropdown(false); }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-neutral-50 rounded-lg text-xs text-neutral-700 transition-colors text-left"
                    >
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: tag.color }} />
                      {tag.name}
                      <span className="ml-auto text-neutral-400">{tag.postsCount}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {!coverUrl && (
            <div className="card p-4">
              <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">Обложка</h3>
              <input
                type="url"
                value={coverUrl}
                onChange={e => setCoverUrl(e.target.value)}
                placeholder="https://..."
                className="input-field text-xs"
              />
              <p className="text-[11px] text-neutral-400 mt-1.5">Ссылка на изображение-обложку</p>
            </div>
          )}

          <div className="card p-4 bg-primary-50 border-primary-100">
            <h3 className="text-xs font-semibold text-primary-700 mb-2">Советы</h3>
            <ul className="space-y-1.5">
              {[
                'Используйте / для вставки блоков',
                'Ctrl+B для жирного текста',
                'Добавьте обложку для лучшего охвата',
                'Пишите коротко и по делу',
              ].map(tip => (
                <li key={tip} className="text-xs text-primary-600 flex items-start gap-1.5">
                  <span className="text-primary-400 mt-0.5">•</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
