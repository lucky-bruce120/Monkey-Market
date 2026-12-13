import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronDown, Globe, Heart, LayoutDashboard, LogOut, Menu, MessageSquare, Moon, ShoppingCart, Store, Sun, User as UserIcon, X } from 'lucide-react';
import { api } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { usePreferences } from '@/store/preferences';
import { useI18n } from '@/hooks/useI18n';
import { useCart, useCategories, useNotifications } from '@/hooks/useShop';
import { Logo } from './Logo';
import { SearchBar } from './SearchBar';
import { cx } from './ui';

const supplier = ['Electronics', 'Fashion', 'Home & Living', 'Beauty', 'Sports & Outdoors', 'Books', 'Toys & Games'];
const currencies = ['RWF'];
const countries = ['RW'];
const languages = [{ code: 'en', name: 'English' }, { code: 'rw', name: 'Ikinyarwanda' }, { code: 'fr', name: 'Français' }];

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, logout } = useAuthStore();
  const { theme, toggleTheme, mobileMenu, setMobileMenu, toast } = useUIStore();
  const { currency, country, locale, setCurrency, setCountry, setLocale } = usePreferences();
  const { t } = useI18n();
  const { data: cart } = useCart();
  const { data: categories } = useCategories();
  const { data: notifications } = useNotifications(Boolean(token));
  const [accountOpen, setAccountOpen] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const localeButtonRef = useRef<HTMLButtonElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const unread = notifications?.filter((n) => !n.isRead).length ?? 0;

  useEffect(() => {
    setAccountOpen(false);
    setLocaleOpen(false);
    setMobileMenu(false);
  }, [location.pathname, location.search, setMobileMenu]);

  useEffect(() => {
    if (!accountOpen && !localeOpen && !mobileMenu) return;
    const closeMenus = (restoreFocus: boolean) => {
      if (restoreFocus) {
        if (accountOpen) accountButtonRef.current?.focus();
        else if (localeOpen) localeButtonRef.current?.focus();
        else if (mobileMenu) menuButtonRef.current?.focus();
      }
      setAccountOpen(false);
      setLocaleOpen(false);
      setMobileMenu(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenus(true);
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && event.target instanceof Node && !headerRef.current.contains(event.target)) closeMenus(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [accountOpen, localeOpen, mobileMenu, setMobileMenu]);

  const navCategories = categories?.length ? categories.filter((c) => !c.parentId).slice(0, 7) : supplier.map((name) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));

  const doLogout = async () => {
    await logout();
    setAccountOpen(false);
    toast('You have been signed out', 'info');
    navigate('/');
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95">
      <div className="bg-ink px-4 py-1.5 text-center text-[11px] font-medium text-gray-200">
        <span className="text-brand-400">Free shipping</span> on orders over $100 · <Link to="/flash-deals" className="underline decoration-brand-400 underline-offset-2">Flash deals updated daily</Link> · <span className="hidden sm:inline">Fast, tracked delivery</span>
      </div>
      <div className="mx-auto flex h-[64px] w-full min-w-0 max-w-[1400px] items-center gap-1 px-2 sm:h-[72px] sm:gap-4 sm:px-6">
        <button ref={menuButtonRef} onClick={() => { setMobileMenu(!mobileMenu); setAccountOpen(false); setLocaleOpen(false); }} className="shrink-0 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden dark:text-gray-300" aria-label="Toggle menu" aria-expanded={mobileMenu} aria-controls="primary-navigation">
          {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <Logo compact className="min-w-0 shrink-0 sm:hidden" />
        <Logo className="hidden shrink-0 sm:inline-flex" />
        <div className="hidden max-w-2xl flex-1 md:block"><SearchBar /></div>
        <div className="ml-auto flex min-w-0 shrink-0 items-center gap-0 sm:gap-2">
          <div className="relative">
            <button ref={localeButtonRef} onClick={() => { setLocaleOpen(!localeOpen); setAccountOpen(false); }} aria-label={t('language', 'Language and region')} aria-expanded={localeOpen} aria-controls="locale-menu" className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
              <Globe className="h-5 w-5" />
              <span className="hidden sm:inline">{locale.toUpperCase()} · {currency}</span>
              <ChevronDown className="hidden h-3 w-3 sm:inline" />
            </button>
            {localeOpen && (
              <div id="locale-menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-gray-100 bg-white p-3 shadow-hover dark:border-gray-700 dark:bg-gray-900">
                <label className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('language', 'Language')}</label>
                <select value={locale} onChange={(e) => setLocale(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                  {languages.map((language) => <option key={language.code} value={language.code}>{language.name}</option>)}
                </select>
                <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-gray-400">{t('currency', 'Currency')}</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                  {currencies.map((c) => <option key={c}>{c}</option>)}
                </select>
                <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-gray-400">{t('country', 'Country')}</label>
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                  {countries.map((c) => <option key={c}>{c}</option>)}
                </select>
                <p className="mt-2 text-[11px] text-gray-400">Rates come from our live FX provider.</p>
              </div>
            )}
          </div>
          <button onClick={toggleTheme} aria-label="Toggle dark mode" className="rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
            {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
          {(!token || user?.role === 'CUSTOMER') && <NavLink to="/wishlist" aria-label="Wishlist" className="relative hidden rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 sm:block dark:text-gray-300 dark:hover:bg-gray-800"><Heart className="h-5 w-5" /></NavLink>}
          {token && (
            <NavLink to="/notifications" aria-label={t('notifications', 'Notifications')} className="relative hidden rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 sm:block dark:text-gray-300 dark:hover:bg-gray-800">
              <Bell className="h-5 w-5" />
              {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
            </NavLink>
          )}
          {(!token || user?.role === 'CUSTOMER') && <NavLink to="/cart" aria-label={t('cart', 'Shopping cart')} className="relative rounded-lg p-2.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
            <ShoppingCart className="h-5 w-5" />
            {(cart?.itemCount ?? 0) > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{cart?.itemCount}</span>}
          </NavLink>}
          <div className="relative">
            <button ref={accountButtonRef} onClick={() => { setAccountOpen(!accountOpen); setLocaleOpen(false); }} aria-label={t('account', 'Account')} aria-expanded={accountOpen} aria-controls="account-menu" className="flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">
              <UserIcon className="h-5 w-5" />
              <span className="hidden lg:inline">{user?.profile ? `Hi, ${user.profile.firstName}` : t('account', 'Account')}</span>
              <ChevronDown className="hidden h-3 w-3 lg:inline" />
            </button>
            {accountOpen && (
              <div id="account-menu" className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-hover dark:border-gray-700 dark:bg-gray-900">
                {!token ? (
                  <>
                    <AccountLink to="/login" label={t('login', 'Sign in')} onClick={() => setAccountOpen(false)} />
                    <AccountLink to="/register" label={t('register', 'Create account')} onClick={() => setAccountOpen(false)} />
                    <AccountLink to="/register/seller" label={t('sell', 'Start selling')} icon={<Store className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />
                  </>
                ) : (
                  <>
                    <div className="border-b border-gray-100 px-4 py-2 dark:border-gray-800">
                      <p className="truncate text-sm font-semibold text-ink dark:text-white">{user?.profile?.firstName} {user?.profile?.lastName}</p>
                      <p className="truncate text-xs text-gray-400">{user?.email}</p>
                      <p className="mt-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                        {user?.role === 'CUSTOMER' ? t('customerAccount', 'Customer account') : user?.role === 'SELLER' ? t('sellerAccount', 'Seller account') : 'Administrator account'}
                      </p>
                    </div>
                    {user?.role === 'CUSTOMER' && <>
                      <AccountLink to="/profile" label={t('profile', 'My profile')} onClick={() => setAccountOpen(false)} />
                      <AccountLink to="/orders" label={t('orders', 'My orders')} onClick={() => setAccountOpen(false)} />
                      <AccountLink to="/messages" label={t('messages', 'Messages')} icon={<MessageSquare className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />
                      <AccountLink to="/wishlist" label={t('wishlist', 'Wishlist')} onClick={() => setAccountOpen(false)} />
                    </>}
                    {user?.role === 'SELLER' && <>
                      <AccountLink to="/seller" label="Seller dashboard" icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />
                      <AccountLink to="/seller/messages" label={t('messages', 'Messages')} icon={<MessageSquare className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />
                    </>}
                    {user?.role === 'SUPER_ADMIN' && <AccountLink to="/admin" label="Admin dashboard" icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />}
                    <AccountLink to="/notifications" label={t('notifications', 'Notifications')} icon={<Bell className="h-4 w-4" />} onClick={() => setAccountOpen(false)} />
                    <button onClick={doLogout} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"><LogOut className="h-4 w-4" />{t('logout', 'Sign out')}</button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-gray-100 dark:border-gray-800">
        <nav id="primary-navigation" className={cx('mx-auto flex w-full min-w-0 max-w-[1400px] flex-wrap items-center gap-1 px-2 py-2 text-sm sm:px-6', mobileMenu ? 'flex' : 'hidden lg:flex')} aria-label="Categories">
          <NavLink to="/shop" className="rounded-lg bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">{t('shop', 'All products')}</NavLink>
          {navCategories.map((category) => (
            <NavLink key={String('id' in category ? category.id : category.slug)} to={`/category/${category.slug}`} className="rounded-lg px-3 py-1.5 font-medium text-gray-600 hover:bg-gray-50 hover:text-brand-600 dark:text-gray-300 dark:hover:bg-gray-800">
              {category.name}
            </NavLink>
          ))}
          <NavLink to="/flash-deals" className="shrink-0 rounded-lg px-3 py-1.5 font-semibold text-red-600 dark:text-red-400">Flash Deals</NavLink>
        </nav>
        <div className="border-t border-gray-100 p-3 md:hidden dark:border-gray-800"><SearchBar /></div>
      </div>
    </header>
  );
}

function AccountLink({ to, label, icon, onClick }: { to: string; label: string; icon?: React.ReactNode; onClick: () => void }) {
  return <Link to={to} onClick={onClick} className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800">{icon ?? <UserIcon className="h-4 w-4" />}{label}</Link>;
}

export function usePublicConfig() {
  return useQuery({ queryKey: ['public-config'], queryFn: async () => (await api.get('/config')).data });
}
