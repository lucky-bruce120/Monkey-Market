import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Plus, ShoppingCart, Store, Truck } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, getGuestId } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useMoney } from '@/hooks/useMoney';
import { useUIStore } from '@/store/ui';
import type { Product } from '@/types';
import { truncate } from '@/utils/format';
import { cx, EmptyState, ErrorState, Price, Skeleton } from './ui';

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const href = `/product/${product.slug}`;

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: product.id, quantity: 1, guestId: getGuestId() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast('Added to cart');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const toggleWishlist = useMutation({
    mutationFn: () => api.post<{ added: boolean }>(`/user/wishlist/${product.id}`),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast(result.data.added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const image = product.imageUrl ?? product.images?.[0]?.url ?? '/placeholder-product.svg';
  const discount = product.discountPercent ?? 0;
  const effectivePrice = product.displayPrice ?? product.price;
  const originalPrice = effectivePrice < product.price ? product.price : null;
  const sellerName = product.seller?.store?.name ?? product.seller?.businessName ?? 'Monkey Market';
  const storeSlug = product.seller?.store?.slug;
  const shipping = product.shippingInfo ?? {};
  const estimatedRaw =
    typeof shipping.estimatedDays === 'string' ? shipping.estimatedDays :
      typeof shipping.estimatedDelivery === 'string' ? shipping.estimatedDelivery :
        null;
  const estimated = estimatedRaw?.replace(/business days?/i, 'days') ?? null;
  const freeShipping = shipping.freeShipping === true;
  const shipsFrom = typeof shipping.shipsFrom === 'string' ? shipping.shipsFrom : product.country;
  const delivery = freeShipping
    ? ['Free delivery', estimated].filter(Boolean).join(' · ')
    : estimated
      ? [estimated, shipsFrom ? `from ${shipsFrom}` : null].filter(Boolean).join(' · ')
      : shipsFrom ? `Ships from ${shipsFrom}` : 'Delivery calculated at checkout';
  const deliveryTitle = [delivery, freeShipping && shipsFrom ? `Ships from ${shipsFrom}` : null].filter(Boolean).join(' · ');

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-gray-100 bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <Link to={href} className="relative block aspect-square overflow-hidden bg-gray-50 dark:bg-gray-800">
        <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {discount > 0 && <span className="text-[10px] font-bold text-red-600 bg-white/90 px-1.5 py-0.5 rounded">-{discount}%</span>}
          {product.isFlashDeal && <span className="text-[10px] font-bold text-yellow-500 bg-white/90 px-1.5 py-0.5 rounded">Flash</span>}
        </div>
        {(!user || user.role === 'CUSTOMER') && <button
          onClick={(e) => {
            e.preventDefault();
            if (!user) return navigate('/login?redirect=/product/' + product.slug);
            toggleWishlist.mutate();
          }}
          aria-label="Save to wishlist"
          className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-gray-600 shadow-sm transition hover:text-red-500 group-hover:opacity-100 focus:opacity-100 dark:bg-gray-900/90 dark:text-gray-200"
        >
          <Heart className="h-3.5 w-3.5" />
        </button>}
      </Link>
      <div className="flex flex-1 flex-col px-1.5 py-1.5">
        <Link to={href} className="line-clamp-1 text-[11px] font-medium leading-snug text-ink hover:text-brand-600 dark:text-white">
          {product.name}
        </Link>
        <p className="mt-1 flex min-w-0 items-center gap-1 text-[9px] text-gray-500 dark:text-gray-400" title={sellerName}>
          <Store className="h-3 w-3 shrink-0" />
          {storeSlug
            ? <Link to={`/store/${storeSlug}`} className="text-[9px] hover:text-brand-600 dark:hover:text-brand-400 truncate">{sellerName}</Link>
            : <span className="text-[9px]">{sellerName}</span>}
        </p>
        {compact || product.description && <p className="mt-1 line-clamp-1 text-[9px] text-gray-500 dark:text-gray-400">{truncate(product.description, 60)}</p>}
        <div className="mt-auto space-y-1 pt-2">
          <div className="flex items-end justify-between gap-1">
            <Price price={effectivePrice} original={originalPrice} format={formatMoney} />
            {(!user || user.role === 'CUSTOMER') && <button
              onClick={() => addToCart.mutate()}
              disabled={product.stock <= 0 || addToCart.isPending}
              aria-label={`Add ${product.name} to cart`}
              className="rounded-lg bg-brand-50 p-1 text-brand-600 transition hover:bg-brand-500 hover:text-white disabled:opacity-40 dark:bg-brand-900/30 dark:text-brand-300 text-[9px]"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
            </button>}
          </div>
          <p className="flex min-w-0 items-center gap-1 text-[9px] text-gray-500 dark:text-gray-400" title={deliveryTitle}>
            <Truck className="h-3 w-3 shrink-0" />
            <span className="truncate">{delivery}</span>
          </p>
          {product.stock <= 0 && <span className="text-[8px] font-medium text-red-500">Out of stock</span>}
        </div>
      </div>
    </article>
  );
}

/** Compact, image-first card used in the home page "Selling fast today" rail. */
export function SellingFastCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const href = `/product/${product.slug}`;
  const image = product.imageUrl ?? product.images?.[0]?.url ?? '/placeholder-product.svg';
  const price = product.displayPrice ?? product.price;
  const discount = product.discountPercent ?? 0;

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: product.id, quantity: 1, guestId: getGuestId() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast('Added to cart');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const toggleWishlist = useMutation({
    mutationFn: () => api.post<{ added: boolean }>(`/user/wishlist/${product.id}`),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast(result.data.added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-gray-100 bg-white p-1.5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-card dark:border-gray-700 dark:bg-gray-800">
      <Link to={href} className="relative block aspect-square overflow-hidden rounded-lg bg-gray-50 dark:bg-gray-800">
        <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-red-600 shadow-sm">-{discount}%</span>
        )}
        {(!user || user.role === 'CUSTOMER') && (
          <button
            onClick={(e) => {
              e.preventDefault();
              if (!user) return navigate('/login?redirect=/product/' + product.slug);
              toggleWishlist.mutate();
            }}
            aria-label="Save to wishlist"
            className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-gray-600 shadow-sm transition hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:bg-gray-900/90 dark:text-gray-200"
          >
            <Heart className="h-3.5 w-3.5" />
          </button>
        )}
        {product.category?.name && (
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-gray-600 shadow-sm backdrop-blur dark:bg-gray-900/90 dark:text-gray-300">
            {product.category.name}
          </span>
        )}
        {(product.soldToday ?? 0) > 0 && (
          <span className="absolute bottom-2 right-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
            {product.soldToday} sold today
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col px-1 pb-1 pt-1.5">
        <Link to={href} className="line-clamp-2 min-h-[2.1rem] break-words text-xs font-semibold leading-snug text-ink hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
          {product.name}
        </Link>
        <div className="mt-auto flex min-w-0 items-center justify-between gap-2 pt-1.5">
          <span className="min-w-0 truncate text-xs font-extrabold text-ink dark:text-white">{formatMoney(price)}</span>
          {(!user || user.role === 'CUSTOMER') && (
            <button
              onClick={() => addToCart.mutate()}
              disabled={product.stock <= 0 || addToCart.isPending}
              aria-label={`Add ${product.name} to cart`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Small, image-first card used in the horizontal category rails. */
export function RailProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const href = `/product/${product.slug}`;
  const image = product.imageUrl ?? product.images?.[0]?.url ?? '/placeholder-product.svg';
  const price = product.displayPrice ?? product.price;
  const discount = product.discountPercent ?? 0;

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: product.id, quantity: 1, guestId: getGuestId() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast('Added to cart');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const toggleWishlist = useMutation({
    mutationFn: () => api.post<{ added: boolean }>(`/user/wishlist/${product.id}`),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast(result.data.added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  return (
    <article className="group flex w-32 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-card dark:border-gray-700 dark:bg-gray-800 sm:w-36">
      <Link to={href} className="relative block aspect-square overflow-hidden bg-gray-50 dark:bg-gray-900">
        <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        {discount > 0 && (
          <span className="absolute left-1.5 top-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-red-600 shadow-sm">-{discount}%</span>
        )}
        {product.stock <= 0 && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-0.5 text-center text-[9px] font-semibold text-white">Out of stock</span>
        )}
        {(!user || user.role === 'CUSTOMER') && (
          <button
            onClick={(e) => {
              e.preventDefault();
              if (!user) return navigate('/login?redirect=/product/' + product.slug);
              toggleWishlist.mutate();
            }}
            aria-label="Save to wishlist"
            className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-gray-600 shadow-sm transition hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:bg-gray-900/90 dark:text-gray-200"
          >
            <Heart className="h-3 w-3" />
          </button>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col px-1.5 pb-1.5 pt-1.5">
        <Link to={href} className="line-clamp-2 min-h-[2rem] break-words text-[11px] font-semibold leading-snug text-ink hover:text-brand-600 dark:text-white dark:hover:text-brand-400">
          {product.name}
        </Link>
        <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-1.5">
          <span className="min-w-0 truncate text-xs font-extrabold text-ink dark:text-white">{formatMoney(price)}</span>
          {(!user || user.role === 'CUSTOMER') && (
            <button
              onClick={() => addToCart.mutate()}
              disabled={product.stock <= 0 || addToCart.isPending}
              aria-label={`Add ${product.name} to cart`}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

type ProductRailProps = {
  products?: Product[];
  loading?: boolean;
  skeletonCount?: number;
  error?: unknown;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  /** Continuously scroll the rail to the right instead of manual horizontal scrolling. */
  autoScroll?: boolean;
  trailing?: ReactNode;
};

export function ProductRail({
  products,
  loading,
  skeletonCount = 6,
  error,
  onRetry,
  emptyTitle = 'No products found',
  emptyDescription = 'Try different filters or check back later.',
  emptyAction,
  autoScroll = false,
  trailing,
}: ProductRailProps) {
  if (loading) {
    return (
      <div className="flex gap-2.5 overflow-hidden">
        {Array.from({ length: skeletonCount }, (_, index) => (
          <Skeleton key={index} className="h-44 w-32 shrink-0 rounded-xl sm:w-36" />
        ))}
      </div>
    );
  }
  if (error) return <ErrorState message={errorMessage(error)} retry={onRetry} />;
  if (!products?.length) return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;

  if (autoScroll) {
    return (
      <div className="group marquee-mask -mx-1 overflow-hidden px-1">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
          <div className="flex shrink-0 gap-2.5 pr-2.5">
            {products.map((product) => <RailProductCard key={product.id} product={product} />)}
          </div>
          <div className="flex shrink-0 gap-2.5 pr-2.5" aria-hidden="true" inert>
            {products.map((product) => <RailProductCard key={`copy-${product.id}`} product={product} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-hide snap-x">
      {products.map((product) => <RailProductCard key={product.id} product={product} />)}
      {trailing}
    </div>
  );
}

type ProductGridProps = {
  products?: Product[];
  loading?: boolean;
  skeletonCount?: number;
  compact?: boolean;
  error?: unknown;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  trailing?: ReactNode;
};

export function ProductGrid({
  products,
  loading,
  skeletonCount = 8,
  compact = false,
  error,
  onRetry,
  emptyTitle = 'No products found',
  emptyDescription = 'Try different filters or check back later.',
  emptyAction,
  trailing,
}: ProductGridProps) {
  if (loading) return <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">{Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)}</div>;
  if (error) return <ErrorState message={errorMessage(error)} retry={onRetry} />;
  if (!products?.length) return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  return (
    <div className={cx('grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5')}>
      {products.map((product) => <ProductCard key={product.id} product={product} compact={compact} />)}
      {trailing}
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-2 dark:border-gray-800 dark:bg-gray-900">
      <Skeleton className="aspect-square w-full rounded-lg" />
      <Skeleton className="mt-2 h-3 w-4/5" />
      <Skeleton className="mt-1 h-2 w-3/5" />
      <Skeleton className="mt-2 h-2 w-2/5" />
      <Skeleton className="mt-3 h-3 w-1/2" />
      <Skeleton className="mt-1 h-2 w-3/4" />
    </div>
  );
}

export function MiniProductRow({ product }: { product: Product }) {
  const { formatMoney } = useMoney();
  return (
    <Link to={`/product/${product.slug}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-gray-50 dark:hover:bg-gray-800">
      <img src={product.imageUrl ?? product.images?.[0]?.url} alt="" className="h-12 w-12 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink dark:text-white">{product.name}</p>
        <p className="text-xs text-gray-500">{formatMoney(product.displayPrice ?? product.price)}</p>
      </div>
    </Link>
  );
}