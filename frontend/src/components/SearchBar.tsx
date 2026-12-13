import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { api } from '@/services/api';
import { money } from '@/utils/format';
import { cx } from './ui';

type Suggestion = { products?: { id: string; name: string; slug: string; price: number; image?: string | null; category?: string }[]; categories?: { id: string; name: string; slug: string }[] };

type SearchBarProps = {
  className?: string;
  autoFocus?: boolean;
  variant?: 'default' | 'hero';
  placeholder?: string;
};

export function SearchBar({
  className = '',
  autoFocus = false,
  variant = 'default',
  placeholder = 'Search products, brands and categories',
}: SearchBarProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const { data } = useQuery({
    queryKey: ['suggestions', debounced],
    enabled: debounced.length >= 2 && open,
    queryFn: async () => (await api.get<Suggestion>(`/catalog/search/suggestions?q=${encodeURIComponent(debounced)}`)).data,
  });

  const submit = (value = query) => {
    if (!value.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(value.trim())}`);
  };

  return (
    <div ref={wrapper} className={cx('relative w-full', className)}>
      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className={cx(
          'flex items-center rounded-full bg-white pr-1.5 shadow-sm dark:bg-gray-800',
          variant === 'hero'
            ? 'h-12 border border-brand-200 pl-4 sm:h-14 sm:pl-5 dark:border-gray-700'
            : 'h-11 border-2 border-brand-500 pl-4',
        )}
      >
        <Search className={cx('shrink-0 text-gray-400', variant === 'hero' ? 'h-5 w-5' : 'h-4 w-4')} />
        <input
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          aria-label="Search products"
          className={cx(
            'mx-2.5 min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-gray-400 dark:text-white',
            variant === 'hero' ? 'text-base' : 'text-sm',
          )}
        />
        {query && <button type="button" onClick={() => { setQuery(''); setDebounced(''); }} aria-label="Clear search" className="p-1 text-gray-400 hover:text-gray-700"><X className="h-4 w-4" /></button>}
        <button
          type="submit"
          className={cx(
            'rounded-full font-semibold text-white transition',
            variant === 'hero'
              ? 'h-9 bg-brand-500 px-4 text-sm hover:bg-brand-600 sm:h-10 sm:px-6'
              : 'h-8 bg-brand-500 px-4 text-sm hover:bg-brand-600',
          )}
        >
          Search
        </button>
      </form>
      {open && debounced.length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-hover dark:border-gray-700 dark:bg-gray-900">
          {data?.categories?.length ? (
            <div className="border-b border-gray-100 px-4 py-2 dark:border-gray-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Categories</p>
              {data.categories.map((category) => (
                <button key={category.id} onClick={() => { setOpen(false); navigate(`/category/${category.slug}`); }} className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800">{category.name}</button>
              ))}
            </div>
          ) : null}
          {data?.products?.length ? data.products.map((product) => (
            <button key={product.id} onClick={() => { setOpen(false); navigate(`/product/${product.slug}`); }} className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
              <img src={product.image ?? '/placeholder-product.svg'} alt="" className="h-10 w-10 rounded-md object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink dark:text-white">{product.name}</span>
                <span className="text-xs text-gray-400">{product.category}</span>
              </span>
              <span className="text-sm font-semibold text-brand-600">{money(product.price)}</span>
            </button>
          )) : (
            <p className="px-4 py-4 text-sm text-gray-500">No instant matches. Press Enter to search all products.</p>
          )}
        </div>
      )}
    </div>
  );
}
