import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const NO_SIDEBAR_ROUTES = ['/create', '/edit'];

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const showSidebar = !NO_SIDEBAR_ROUTES.some(r => location.pathname.startsWith(r));

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header
        onMenuToggle={() => setMobileMenuOpen(o => !o)}
        mobileMenuOpen={mobileMenuOpen}
      />

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={() => setMobileMenuOpen(false)} />
      )}

      {mobileMenuOpen && (
        <nav className="fixed top-14 left-0 bottom-0 z-40 w-64 bg-white border-r border-neutral-200 p-4 md:hidden animate-slide-up overflow-y-auto">
          <div className="space-y-1">
            {[
              { to: '/', label: 'Лента' },
              { to: '/explore', label: 'Обзор' },
              { to: '/tags', label: 'Теги' },
              { to: '/create', label: 'Написать статью' },
            ].map(link => (
              <a
                key={link.to}
                href={link.to}
                className="block px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {showSidebar ? (
          <div className="flex gap-6">
            <div className="flex-1 min-w-0 animate-fade-in">
              <Outlet />
            </div>
            <div className="hidden lg:block">
              <Sidebar />
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
}
