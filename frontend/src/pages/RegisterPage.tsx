import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({ username: username.trim(), email: email.trim(), displayName: displayName.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Не удалось создать аккаунт';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md card p-8 animate-fade-in">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block text-2xl font-bold text-primary-700">Inkwell</Link>
          <h1 className="mt-3 text-xl font-semibold text-neutral-900">Создание аккаунта</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Имя пользователя</label>
            <input
              className="input-field"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              pattern="[a-zA-Z0-9_]{3,30}"
              title="3-30 символов: латиница, цифры, подчёркивание"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Отображаемое имя</label>
            <input
              className="input-field"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              required
              minLength={1}
              maxLength={60}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Email</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">Пароль</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
          <button type="submit" className="btn-primary w-full justify-center" disabled={submitting}>
            {submitting ? 'Создание...' : 'Создать аккаунт'}
          </button>
        </form>
        <p className="mt-5 text-sm text-neutral-600 text-center">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="text-primary-600 hover:text-primary-700 font-medium">Войти</Link>
        </p>
      </div>
    </div>
  );
}
