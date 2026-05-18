import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Hash } from 'lucide-react';
import { TAGS, POSTS } from '../data/mockData';
import { PostCard } from '../components/post/PostCard';

export function TagDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const tag = TAGS.find(t => t.slug === slug);

  if (!tag) return <Navigate to="/tags" replace />;

  const posts = POSTS.filter(p => p.tags.some(t => t.slug === slug));

  return (
    <div className="animate-fade-in">
      <Link to="/tags" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-700 mb-5 transition-colors">
        <ArrowLeft size={15} />
        Все теги
      </Link>

      <div className="card p-6 mb-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${tag.color}20` }}
          >
            <Hash size={24} style={{ color: tag.color }} />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-neutral-900">#{tag.name}</h1>
            <p className="text-sm text-neutral-500 mt-0.5">{tag.postsCount} публикаций</p>
          </div>
          <button className="btn-primary">Подписаться</button>
        </div>
      </div>

      <div className="space-y-3">
        {posts.length === 0 ? (
          <div className="card p-12 text-center">
            <Hash size={40} className="text-neutral-300 mx-auto mb-3" />
            <p className="text-neutral-500">Статей с этим тегом пока нет</p>
          </div>
        ) : (
          posts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
