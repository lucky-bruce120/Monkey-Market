import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { Toasts } from './ui';
import { useAuthStore } from '@/store/auth';
import { usePreferences } from '@/store/preferences';
import { setPageLanguage } from '@/utils/pageTranslation';

export function Layout() {
  const location = useLocation();
  const init = useAuthStore((s) => s.init);
  const loadRates = usePreferences((s) => s.loadRates);
  const locale = usePreferences((s) => s.locale);
  const token = useAuthStore((s) => s.token);

  useEffect(() => { void init(); void loadRates(); }, [init, loadRates]);
  useEffect(() => { window.scrollTo({ left: 0, top: 0, behavior: 'instant' }); }, [location.pathname]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = 'ltr';
    setPageLanguage(locale);
  }, [locale]);

  const isSettingsPage = /^\/(profile|seller\/store|admin\/settings)(\/|$)/.test(location.pathname);
  const showFooter = !token || isSettingsPage;

  return (
    <div className="flex min-h-screen w-full min-w-0 max-w-full flex-col overflow-x-clip bg-paper text-ink transition-colors dark:bg-gray-950 dark:text-gray-100">
      <Header />
      <main className="w-full min-w-0 flex-1"><Outlet /></main>
      {showFooter && <Footer />}
      <Toasts />
    </div>
  );
}

export function ProtectedRoute({ roles, children }: { roles?: string[]; children: React.ReactNode }) {
  const { user, token, ready } = useAuthStore();
  const location = useLocation();
  if (!ready) return <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">Checking your session…</div>;
  if (!token || !user) {
    const destination = location.pathname + location.search;
    return <Navigate to={`/login?redirect=${encodeURIComponent(destination)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-2 text-gray-500">Your account does not have permission to view this page.</p>
      </div>
    );
  }
  return <>{children}</>;
}
