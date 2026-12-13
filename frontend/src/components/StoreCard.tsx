import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Package, Star, Store as StoreIcon } from 'lucide-react';
import type { StoreSummary } from '@/types';
import { cx, EmptyState, ErrorState, Skeleton } from './ui';
import { errorMessage } from '@/services/api';

/** Compact storefront card used by the "Track your favorite shops" rail. */
export function StoreCard({ store }: { store: StoreSummary }) {
  const cover = store.coverUrl ?? store.bannerUrl ?? store.logoUrl ?? null;
  const logo = store.logoUrl ?? null;

  return (
    <Link
      to={`/store/${store.slug}`}
      className="group flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-card dark:border-gray-700 dark:bg-gray-800 sm:w-48"
    >
      <div className="relative h-16 w-full overflow-hidden bg-gray-100 dark:bg-gray-900">
        {cover ? (
          <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-100 to-amber-50 dark:from-gray-800 dark:to-gray-900">
            <StoreIcon className="h-6 w-6 text-brand-400" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2 px-2.5">
        <span className="relative -mt-4 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-brand-50 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {logo ? (
            <img src={logo} alt={store.name} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <StoreIcon className="h-4 w-4 text-brand-500" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 pt-1">
          <p className="truncate text-xs font-bold text-ink dark:text-white">{store.name}</p>
          <p className="truncate text-[10px] text-gray-500 dark:text-gray-400">{store.productCount} products</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2.5 px-2.5 pb-2 text-[10px] text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-0.5">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
          {store.averageRating > 0 ? store.averageRating.toFixed(1) : 'New'}
        </span>
        <span className="inline-flex items-center gap-0.5">
          <Package className="h-3 w-3" aria-hidden="true" />
          {store.soldCount} sold
        </span>
        <span className="inline-flex items-center gap-0.5">
          <Heart className="h-3 w-3" aria-hidden="true" />
          {store.favoriteCount}
        </span>
      </div>
    </Link>
  );
}

type StoreRailProps = {
  stores?: StoreSummary[];
  loading?: boolean;
  skeletonCount?: number;
  error?: unknown;
  onRetry?: () => void;
};

export function StoreRail({ stores, loading, skeletonCount = 4, error, onRetry }: StoreRailProps) {
  if (loading) {
    return (
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <Skeleton key={index} className="h-36 w-44 shrink-0 rounded-xl sm:w-48" />
        ))}
      </div>
    );
  }
  if (error) return <ErrorState message={errorMessage(error)} retry={onRetry} />;
  if (!stores?.length) {
    return <EmptyState title="No shops to track yet" description="Stores will appear here once sellers are approved." />;
  }
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x">
      {stores.map((store) => <StoreCard key={store.id} store={store} />)}
      <Link
        to="/shop"
        className={cx('flex w-32 shrink-0 snap-start flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-200 bg-white p-3 text-center text-[11px] font-semibold text-brand-600 transition hover:border-brand-400 hover:bg-brand-50 dark:border-gray-700 dark:bg-gray-900 dark:text-brand-400 dark:hover:border-brand-500')}
      >
        <ArrowRight className="h-4 w-4" />
        Explore shops
      </Link>
    </div>
  );
}
