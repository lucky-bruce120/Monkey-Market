import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Star, Store as StoreIcon } from 'lucide-react';
import { useStorefront } from '@/hooks/useShop';
import type { ProductFilters } from '@/hooks/useShop';
import { ProductCard } from '@/components/ProductCard';
import { Badge, Button, ErrorState, PaginationControl, Rating, SectionHeading, Skeleton, Spinner } from '@/components/ui';
import { date } from '@/utils/format';

export function StorefrontPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('relevance');
  const filters: ProductFilters = { page, sort };
  const storefront = useStorefront(slug, filters);

  if (storefront.isLoading) return <div className="mx-auto max-w-7xl px-4 py-10"><div className="mb-8"><Skeleton className="h-48 w-full rounded-2xl" /></div><Spinner /></div>;
  if (storefront.isError || !storefront.data) return <div className="mx-auto max-w-7xl px-4 py-10"><ErrorState message="This store could not be found." /></div>;
  const { store, products, reviews } = storefront.data;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-ink text-white">
        {store.bannerUrl && <img src={store.bannerUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />}
        <div className="relative flex flex-wrap items-end gap-5 p-6 sm:p-10">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 text-3xl font-bold text-brand-400 ring-1 ring-white/20">{store.logoUrl ? <img src={store.logoUrl} alt={store.name} className="h-full w-full rounded-2xl object-cover" /> : store.name.charAt(0)}</div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">Storefront</p>
            <h1 className="mt-1 text-3xl font-bold">{store.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-300"><span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{store.location ?? store.country ?? 'Global'}</span><span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{reviews.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : 'New'}</span></div>
          </div>
          <Link to="/contact"><Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">Contact seller</Button></Link>
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_280px]">
        <div>
          <SectionHeading title={`Products (${storefront.data.meta?.total ?? products.length})`} subtitle={store.description || "Browse this seller's products."} action={<select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"><option value="relevance">Recommended</option><option value="newest">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="rating">Top rated</option></select>} />
          {products.length ? <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="rounded-2xl border border-dashed border-gray-200 py-16 text-center text-sm text-gray-500 dark:border-gray-700">This store has no active products yet.</div>}
          <PaginationControl meta={storefront.data.meta} onPage={setPage} />
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><h2 className="flex items-center gap-2 font-semibold"><StoreIcon className="h-5 w-5 text-brand-500" />About this store</h2><p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{store.description || 'Independent seller on Monkey Market.'}</p><div className="mt-4 flex flex-wrap gap-2"><Badge tone="green">Verified seller</Badge></div></div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"><h2 className="font-semibold">Recent reviews</h2><div className="mt-4 space-y-4">{reviews.slice(0, 5).map((review) => <div key={review.id} className="border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800"><Rating value={review.rating} /><p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{review.body}</p><p className="mt-1 text-xs text-gray-400">{date(review.createdAt)}</p></div>)}{!reviews.length && <p className="text-sm text-gray-500">No reviews yet.</p>}</div></div>
        </aside>
      </div>
    </div>
  );
}
