import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { api } from '@/services/api';
import type { Brand, Category } from '@/types';
import { Button, CheckboxFallback, cx } from './ui';

export type FilterState = {
  q?: string; category?: string; brand?: string; seller?: string; country?: string;
  minPrice?: string; maxPrice?: string; minRating?: string; availability?: string; discount?: string; sort?: string; page?: string;
  /** Internal marker used by the category route to inject the URL slug. */
  __useParam?: string;
};

export function ProductFilters({ filters, onChange, open, setOpen }: { filters: FilterState; onChange: (next: FilterState) => void; open: boolean; setOpen: (open: boolean) => void }) {
  const { data: categories } = useQuery({ queryKey: ['filter-categories'], queryFn: async () => (await api.get<Category[]>('/catalog/categories')).data });
  const { data: brands } = useQuery({ queryKey: ['brands'], queryFn: async () => (await api.get<Brand[]>('/catalog/brands')).data });
  const set = (key: keyof FilterState, value: string | undefined) => onChange({ ...filters, [key]: value || undefined, page: undefined });
  const active = Object.values(filters).filter((v) => v && v !== 'relevance' && v !== '1').length;

  return (
    <>
      <button onClick={() => setOpen(!open)} className="mb-3 inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium lg:hidden dark:border-gray-700 dark:bg-gray-900">
        <SlidersHorizontal className="h-4 w-4" /> Filters {active > 0 && <span className="rounded-full bg-brand-500 px-1.5 text-xs text-white">{active}</span>}
      </button>
      <aside className={cx('w-full shrink-0 lg:w-64', open ? 'block' : 'hidden lg:block')}>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Filters</h3>
            <div className="flex items-center gap-2">
              {active > 0 && <button onClick={() => onChange({ sort: filters.sort })} className="text-xs font-medium text-brand-600 hover:underline">Clear</button>}
              <button onClick={() => setOpen(false)} className="text-gray-400 lg:hidden"><X className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="mt-5 space-y-5">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Category</p>
              <select value={filters.category ?? ''} onChange={(e) => set('category', e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                <option value="">All categories</option>
                {categories?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Price range</p>
              <div className="flex items-center gap-2">
                <input type="number" min="0" value={filters.minPrice ?? ''} onChange={(e) => set('minPrice', e.target.value)} placeholder="Min" className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
                <span className="text-gray-400">–</span>
                <input type="number" min="0" value={filters.maxPrice ?? ''} onChange={(e) => set('maxPrice', e.target.value)} placeholder="Max" className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Brand</p>
              <select value={filters.brand ?? ''} onChange={(e) => set('brand', e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                <option value="">All brands</option>
                {brands?.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Minimum rating</p>
              <div className="flex flex-wrap gap-2">
                {[4, 3, 2].map((rating) => (
                  <button key={rating} onClick={() => set('minRating', filters.minRating === String(rating) ? undefined : String(rating))} className={cx('rounded-full border px-3 py-1 text-xs font-medium', filters.minRating === String(rating) ? 'border-brand-500 bg-brand-500 text-white' : 'border-gray-200 dark:border-gray-700')}>{rating}★+</button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Availability</p>
              <div className="space-y-2">
                {[['in-stock', 'In stock'], ['out-of-stock', 'Out of stock']].map(([value, label]) => (
                  <CheckboxFallback key={value} checked={filters.availability === value} label={label} onChange={() => set('availability', filters.availability === value ? undefined : value)} />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Discounts</p>
              <CheckboxFallback checked={filters.discount === 'discounted'} label="Discounted items only" onChange={() => set('discount', filters.discount ? undefined : 'discounted')} />
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Ships from</p>
              <select value={filters.country ?? ''} onChange={(e) => set('country', e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                <option value="">Anywhere</option>
                {['RW', 'US', 'CN', 'GH', 'GB', 'DE', 'IN'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Seller / store</p>
              <input value={filters.seller ?? ''} onChange={(e) => set('seller', e.target.value)} placeholder="Store slug or ID" className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={() => onChange({ sort: filters.sort })}>Reset filters</Button>
          </div>
        </div>
      </aside>
    </>
  );
}
