import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Zap } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, getGuestId } from '@/services/api';
import { useAuthStore } from '@/store/auth';
import { useMoney } from '@/hooks/useMoney';
import { useUIStore } from '@/store/ui';
import type { Product } from '@/types';
import { truncate } from '@/utils/format';
import { Badge, cx, Price, Rating, Skeleton } from './ui';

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

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-hover dark:border-gray-800 dark:bg-gray-900">
      <Link to={href} className="relative block aspect-square overflow-hidden bg-gray-50 dark:bg-gray-800">
        <img src={image} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {discount > 0 && <Badge tone="red">-{discount}%</Badge>}
          {product.isFlashDeal && <Badge tone="yellow"><Zap className="mr-1 h-3 w-3" />Flash</Badge>}
        </div>
        {(!user || user.role === 'CUSTOMER') && <button
          onClick={(e) => {
            e.preventDefault();
            if (!user) return navigate('/login?redirect=/product/' + product.slug);
            toggleWishlist.mutate();
          }}
          aria-label="Save to wishlist"
          className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-gray-600 opacity-0 shadow transition hover:text-red-500 group-hover:opacity-100 focus:opacity-100 dark:bg-gray-900/90 dark:text-gray-200"
        >
          <Heart className="h-4 w-4" />
        </button>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-brand-600 dark:text-brand-400">
          <span>{product.brand?.name ?? product.category?.name ?? 'Monkey Market'}</span>
          {product.country && <span className="text-gray-400">· {product.country}</span>}
        </div>
        <Link to={href} className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-brand-600 dark:text-white">
          {product.name}
        </Link>
        {!compact && <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">{truncate(product.description, 90)}</p>}
        <div className="mt-2"><Rating value={product.averageRating} count={product.reviewCount} /></div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <Price price={product.displayPrice ?? product.price} original={product.discountPrice} format={formatMoney} />
          {(!user || user.role === 'CUSTOMER') && <button
            onClick={() => addToCart.mutate()}
            disabled={product.stock === 0 || addToCart.isPending}
            aria-label={`Add ${product.name} to cart`}
            className="rounded-lg bg-brand-50 p-2 text-brand-600 transition hover:bg-brand-500 hover:text-white disabled:opacity-40 dark:bg-brand-900/30 dark:text-brand-300"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>}
        </div>
        {product.stock === 0 && <span className="mt-2 text-xs font-medium text-red-500">Out of stock</span>}
      </div>
    </article>
  );
}

export function ProductGrid({ products, loading, skeletonCount = 8 }: { products?: Product[]; loading?: boolean; skeletonCount?: number }) {
  if (loading) return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)}</div>;
  return (
    <div className={cx('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4')}>
      {products?.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <Skeleton className="mt-4 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3 w-2/5" />
      <Skeleton className="mt-4 h-5 w-1/2" />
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
