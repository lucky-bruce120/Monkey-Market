import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, CreditCard, Heart, MessageSquare, Minus, Plus, Share2, ShieldCheck, ShoppingCart, Store as StoreIcon, Truck } from 'lucide-react';
import { api, errorMessage, getGuestId } from '@/services/api';
import { useI18n } from '@/hooks/useI18n';
import { useProduct, useWishlist } from '@/hooks/useShop';
import { useMoney } from '@/hooks/useMoney';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { ProductCard } from '@/components/ProductCard';
import { Countdown } from '@/components/Countdown';
import { Badge, Button, Input, Price, Rating, Skeleton, Textarea, cx } from '@/components/ui';
import type { Review } from '@/types';
import { date, number, titleCase } from '@/utils/format';

const reviewSchema = z.object({ rating: z.number().min(1).max(5), title: z.string().max(120).optional(), body: z.string().min(10, 'Write at least 10 characters') });
type ReviewForm = z.infer<typeof reviewSchema>;

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { toast } = useUIStore();
  const { formatMoney } = useMoney();
  const { t } = useI18n();
  const { data, isLoading, isError, refetch } = useProduct(slug);
  const wishlistQuery = useWishlist(Boolean(user));
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [variantId, setVariantId] = useState<string | undefined>();
  const [tab, setTab] = useState<'description' | 'specifications' | 'reviews' | 'shipping'>('description');

  useEffect(() => {
    if (!data?.product) return;
    const recent = JSON.parse(localStorage.getItem('mm_recent') ?? '[]') as string[];
    localStorage.setItem('mm_recent', JSON.stringify([data.product.id, ...recent.filter((item) => item !== data.product.id)].slice(0, 12)));
    api.post('/user/recently-viewed/' + data.product.id).catch(() => undefined);
  }, [data?.product?.id]);

  useEffect(() => {
    const product = data?.product;
    if (!product) return;
    const orderedImages = product.images?.length
      ? [...product.images].sort((a, b) => a.position - b.position)
      : [];
    const firstImageUrl = orderedImages[0]?.url;
    const linkedVariant = firstImageUrl
      ? product.variants?.find((variant) => variant.imageUrl === firstImageUrl && variant.stock > 0)
        ?? product.variants?.find((variant) => variant.imageUrl === firstImageUrl)
      : undefined;
    const initialVariant = linkedVariant ?? (product.variants?.length === 1 ? product.variants[0] : undefined);
    const initialImageIndex = initialVariant?.imageUrl
      ? orderedImages.findIndex((image) => image.url === initialVariant.imageUrl)
      : -1;
    setImageIndex(initialImageIndex >= 0 ? initialImageIndex : 0);
    setVariantId(initialVariant?.id);
    setQuantity(1);
  }, [data?.product?.id]);

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: data!.product.id, variantId, quantity, guestId: getGuestId() }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['cart'] }); toast(quantity === 1 ? 'Added to cart' : `${quantity} items added to cart`); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const buyNow = useMutation({
    mutationFn: async () => {
      await api.post('/cart/items', { productId: data!.product.id, variantId, quantity, guestId: getGuestId() });
      navigate('/checkout');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const wishlist = useMutation({
    mutationFn: () => api.post<{ added: boolean }>(`/user/wishlist/${data!.product.id}`),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast(result.data.added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const reviewForm = useForm<ReviewForm>({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 5, body: '' } });
  const submitReview = useMutation({
    mutationFn: (values: ReviewForm) => api.post(`/catalog/products/${data!.product.id}/reviews`, values),
    onSuccess: () => { toast('Review posted.'); reviewForm.reset({ rating: 5, body: '' }); void refetch(); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const helpful = useMutation({
    mutationFn: (reviewId: string) => api.post(`/catalog/reviews/${reviewId}/helpful`),
    onSuccess: () => { toast('Marked as helpful.', 'info'); void refetch(); },
    onError: (error) => toast(errorMessage(error), 'error'),
  });

  const toggleWishlist = () => {
    if (!user) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }
    wishlist.mutate();
  };

  if (isLoading) return <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2"><Skeleton className="aspect-square w-full rounded-2xl" /><div className="space-y-4"><Skeleton className="h-8 w-3/4" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-24 w-full" /><Skeleton className="h-12 w-1/2" /></div></div>;
  if (isError || !data) return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-2xl font-bold">Product not found</h1><Button className="mt-5" onClick={() => navigate('/shop')}>Back to shop</Button></div>;

  const { product, reviews, related } = data;
  const canShop = !user || user.role === 'CUSTOMER';
  const images = product.images?.length
    ? [...product.images].sort((a, b) => a.position - b.position)
    : [{ id: 'placeholder', url: '/placeholder-product.svg', position: 0, alt: product.name }];
  const activeImageIndex = Math.min(Math.max(0, imageIndex), images.length - 1);
  const variants = product.variants ?? [];
  const selectedVariant = variants.find((variant) => variant.id === variantId);
  const selectedVariantColor = typeof selectedVariant?.attributes?.color === 'string' ? selectedVariant.attributes.color : null;
  const unitPrice = selectedVariant?.price != null ? Number(selectedVariant.price) : Number(product.displayPrice ?? product.discountPrice ?? product.price);
  const legacyOriginalPrice = !selectedVariant && Number(product.price) > unitPrice ? Number(product.price) : null;
  const compareAtPrice = product.compareAtPrice != null ? Number(product.compareAtPrice) : legacyOriginalPrice;
  const originalPrice = compareAtPrice && compareAtPrice > unitPrice ? compareAtPrice : null;
  const discountPercent = originalPrice ? Math.round(((originalPrice - unitPrice) / originalPrice) * 100) : 0;
  const stock = selectedVariant ? selectedVariant.stock : product.stock;
  const maxPerOrder = product.maxQuantityPerOrder ?? stock;
  const maxQuantity = Math.max(1, Math.min(stock, maxPerOrder));
  const isWishlisted = Boolean(user) && Boolean(wishlistQuery.data?.some((item) => item.productId === product.id));
  const sellerUserId = product.seller?.userId;
  const store = product.seller?.store;
  const storeRating = Number(product.sellerRating ?? 0);
  const originLabels: Record<string, string> = { RW: 'Rwanda', CN: 'China', US: 'United States', GH: 'Ghana' };
  const origin = product.shippingOrigin || originLabels[product.country] || product.country || 'Rwanda';
  const deliveryEstimate = product.deliveryEstimate || String(product.shippingInfo?.estimatedDays ?? '5–12 days');
  const lowStockThreshold = product.urgencyThreshold ?? product.lowStockThreshold ?? 5;
  const lowStock = stock > 0 && stock <= lowStockThreshold;
  const showUrgencyBar = Boolean(product.showUrgencyBar) && lowStock;
  const satisfaction = product.reviewCount > 0 ? Math.round((product.averageRating / 5) * 100) : null;
  const soldLabel = product.soldCount > 0 ? (product.soldCount >= 100 ? `${number(product.soldCount)}+ sold` : `${number(product.soldCount)} sold`) : null;
  const isLocalSeller = (store?.country ?? product.country) === 'RW';
  const sellerStanding = storeRating >= 4.5
    ? `Top rated ${isLocalSeller ? 'local' : 'global'} seller`
    : `${isLocalSeller ? 'Local' : 'Global'} seller`;
  const chatPath = sellerUserId ? `/messages?to=${encodeURIComponent(sellerUserId)}&product=${encodeURIComponent(product.id)}` : null;
  const backCategory = product.category?.parent ?? product.category;
  const backLabel = product.category?.parent?.name ?? product.category?.name ?? 'shop';

  const imageIndexForVariant = (variant: (typeof variants)[number]) => {
    if (variant.imageUrl) {
      const linkedIndex = images.findIndex((image) => image.url === variant.imageUrl);
      if (linkedIndex >= 0) return linkedIndex;
    }
    const variantIndex = variants.findIndex((item) => item.id === variant.id);
    return variantIndex >= 0 && variantIndex < images.length ? variantIndex : -1;
  };

  const selectVariant = (variant: (typeof variants)[number]) => {
    setVariantId(variant.id);
    setQuantity(1);
    const nextImageIndex = imageIndexForVariant(variant);
    if (nextImageIndex >= 0) setImageIndex(nextImageIndex);
  };

  const selectImage = (index: number) => {
    setImageIndex(index);
    const imageUrl = images[index]?.url;
    if (!imageUrl) return;
    const matchingVariant = variants.find((variant) => variant.imageUrl === imageUrl && variant.stock > 0)
      ?? variants.find((variant) => variant.imageUrl === imageUrl)
      ?? variants[index];
    if (matchingVariant) {
      setVariantId(matchingVariant.id);
      setQuantity(1);
    }
  };

  const shareProduct = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Product link copied', 'info');
    } catch {
      toast('Could not copy the link. Copy it from your address bar.', 'error');
    }
  };

  const openSellerChat = () => {
    if (!chatPath) return;
    if (!user || user.role !== 'CUSTOMER') {
      toast('Sign in as a customer to message sellers.', 'info');
      if (!user) navigate(`/login?redirect=${encodeURIComponent(chatPath)}`);
      return;
    }
    if (user.id === sellerUserId) return;
    navigate(chatPath);
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <Link to={backCategory ? `/category/${backCategory.slug}` : '/shop'} className="mb-3 inline-flex max-w-full items-center gap-1.5 break-words text-sm text-gray-500 hover:text-brand-600">
        <ArrowLeft className="h-4 w-4 shrink-0" /> {t('back', 'Back')} to {backLabel}
      </Link>
      <nav className="mb-4 flex min-w-0 flex-wrap items-center gap-1 text-xs text-gray-400">
        <Link to="/" className="hover:text-brand-600">{t('home', 'Home')}</Link><span>/</span>
        {product.category?.parent && <><Link to={`/category/${product.category.parent.slug}`} className="hover:text-brand-600">{product.category.parent.name}</Link><span>/</span></>}
        {product.category && <><Link to={`/category/${product.category.slug}`} className="hover:text-brand-600">{product.category.name}</Link><span>/</span></>}
        {!product.category && <><Link to="/shop" className="hover:text-brand-600">{t('products', 'Products')}</Link><span>/</span></>}
        <span className="min-w-0 max-w-full truncate text-ink dark:text-white">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[1.05fr_.95fr]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-gray-800 dark:bg-gray-900">
            <img src={images[activeImageIndex]?.url} alt={product.name} className="aspect-square w-full object-cover" />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              {discountPercent > 0 ? <Badge tone="red" className="bg-rose-500 text-white dark:bg-rose-500 dark:text-white">-{discountPercent}% OFF</Badge> : null}
              {product.highlightAsBestSeller ? <Badge tone="yellow" className="bg-amber-400 text-ink dark:bg-amber-400 dark:text-ink">Best seller</Badge> : null}
            </div>
            <div className="absolute right-4 top-4 flex flex-col gap-2">
              <button onClick={shareProduct} className="rounded-full bg-white/90 p-2 text-gray-600 shadow-sm dark:bg-gray-900/90 dark:text-gray-200" aria-label="Share product"><Share2 className="h-4 w-4" /></button>
              {canShop && <button onClick={toggleWishlist} className="rounded-full bg-white/90 p-2 text-gray-600 shadow-sm dark:bg-gray-900/90 dark:text-gray-200" aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={isWishlisted}><Heart className={cx('h-4 w-4', isWishlisted && 'fill-brand-500 text-brand-500')} /></button>}
            </div>
            {selectedVariant && (
              <div className="absolute bottom-4 left-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink shadow-sm dark:bg-gray-900/90 dark:text-white">
                {selectedVariantColor && <span className="h-3 w-3 shrink-0 rounded-full border border-gray-200" style={{ backgroundColor: selectedVariantColor }} aria-hidden="true" />}
                <span className="truncate">{selectedVariant.name}</span>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex min-w-0 gap-2 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button key={image.id} onClick={() => selectImage(index)} className={cx('h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2', index === activeImageIndex ? 'border-brand-500' : 'border-transparent')} aria-label={`View image ${index + 1}`} aria-pressed={index === activeImageIndex}>
                  <img src={image.url} alt={`${product.name} view ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            {product.brand && <Badge tone="brand">{product.brand.name}</Badge>}
            <span className="text-xs text-gray-400">SKU {product.sku}</span>
            {product.seller?.verifiedAt && <Badge tone="green"><Check className="mr-1 h-3 w-3" /> Genuine product</Badge>}
            <span className="text-xs text-gray-400">Ships from {origin}</span>
          </div>
          <h1 className="mt-3 break-words text-2xl font-bold leading-tight text-ink sm:text-3xl dark:text-white">{product.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Rating value={product.averageRating} count={product.reviewCount} size="md" />
            {soldLabel && <span className="text-sm text-gray-500">{soldLabel}</span>}
            {product.soldToday ? <span className="text-sm text-gray-500">{number(product.soldToday)} sold today</span> : null}
            {satisfaction != null && <span className="text-sm font-medium text-emerald-600">{satisfaction}% positive</span>}
            <button onClick={() => { setTab('reviews'); document.getElementById('product-reviews')?.scrollIntoView(); }} className="text-sm font-medium text-brand-600 hover:underline">Read reviews</button>
          </div>
          <div className="mt-5 rounded-2xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-baseline gap-2">
              <Price price={unitPrice} original={originalPrice} format={formatMoney} className="text-3xl" />
              {discountPercent > 0 && <Badge tone="red" className="bg-rose-500 text-white dark:bg-rose-500 dark:text-white">-{discountPercent}% OFF</Badge>}
            </div>
            <p className="mt-1 text-xs text-gray-400">Taxes shown at checkout.</p>
            {product.isFlashDeal && product.flashEnd && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-ink px-4 py-2 text-white"><span className="text-xs font-semibold">Deal ends in</span><Countdown until={product.flashEnd} compact /></div>}
            {showUrgencyBar && (
              <div className="mt-4">
                <div className="flex min-w-0 items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 font-medium text-brand-700 dark:text-brand-300">Selling fast! Only {stock} left in stock today.</span>
                  <span className="shrink-0 text-gray-400">{stock}/{lowStockThreshold}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(8, Math.min(100, (stock / Math.max(lowStockThreshold, 1)) * 100))}%` }} />
                </div>
              </div>
            )}
            <div className="mt-5 space-y-4">
              {variants.length ? (
                <div className="min-w-0">
                  <p className="mb-2 flex min-w-0 items-center gap-2 text-sm font-medium">
                    <span className="shrink-0">Choose an option:</span>
                    <span className="inline-flex min-w-0 items-center gap-2 text-brand-600">
                      {selectedVariantColor && <span className="h-3 w-3 shrink-0 rounded-full border border-gray-200" style={{ backgroundColor: selectedVariantColor }} aria-hidden="true" />}
                      <span className="truncate">{selectedVariant?.name ?? 'Select a variation'}</span>
                    </span>
                  </p>
                  <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain px-1 pb-2 [scrollbar-width:thin]" aria-label="Product options">
                    {variants.map((variant) => {
                      const color = typeof variant.attributes?.color === 'string' ? variant.attributes.color : null;
                      return (
                        <button
                          key={variant.id}
                          onClick={() => selectVariant(variant)}
                          disabled={variant.stock === 0}
                          aria-pressed={variantId === variant.id}
                          className={cx('inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium disabled:opacity-40', variantId === variant.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30' : 'border-gray-200 dark:border-gray-700')}
                        >
                          {color && <span className="h-4 w-4 shrink-0 rounded-full border border-gray-200" style={{ backgroundColor: color }} aria-hidden="true" />}
                          {variant.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
              <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
                <span className="text-sm font-medium">{t('quantity', 'Quantity')}</span>
                <div className="flex items-center rounded-lg border border-gray-200 dark:border-gray-700">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-2.5" aria-label="Decrease quantity" disabled={stock === 0}><Minus className="h-4 w-4" /></button>
                  <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
                  <button onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))} className="p-2.5" aria-label="Increase quantity" disabled={stock === 0 || quantity >= maxQuantity}><Plus className="h-4 w-4" /></button>
                </div>
                <span className={cx('text-xs', stock > 0 ? 'text-emerald-600' : 'text-red-600')}>{stock > 0 ? `${stock} in stock` : 'Out of stock'}</span>
              </div>
              <p className="text-xs text-gray-500">
                {product.maxQuantityPerOrder ? `Limit ${product.maxQuantityPerOrder} per customer.` : 'The available stock is the order limit.'}
                {lowStock ? ' Low stock.' : ''}
              </p>
              {canShop ? (
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                  <Button size="lg" className="col-span-2 w-full whitespace-nowrap sm:col-span-1 sm:w-auto sm:flex-1" loading={addToCart.isPending} disabled={stock === 0 || quantity > maxQuantity} onClick={() => addToCart.mutate()}><ShoppingCart className="h-5 w-5 shrink-0" /> {t('addToCart', 'Add to cart')}</Button>
                  <Button size="lg" variant="outline" className="w-full whitespace-nowrap bg-white sm:w-auto" loading={buyNow.isPending} disabled={stock === 0 || quantity > maxQuantity} onClick={() => buyNow.mutate()}>{t('buyNow', 'Buy now')}</Button>
                  <Button size="lg" variant="outline" className="w-full sm:w-auto" onClick={toggleWishlist} aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}><Heart className={cx('h-5 w-5', isWishlisted && 'fill-brand-500 text-brand-500')} /></Button>
                </div>
              ) : <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-500 dark:bg-gray-800">Seller accounts cannot place orders.</p>}
            </div>
            <div className="mt-5 grid gap-3 border-t border-gray-100 pt-4 text-xs text-gray-600 sm:grid-cols-2 dark:border-gray-800 dark:text-gray-300">
              <span className="flex min-w-0 items-start gap-2"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> <span className="break-words">{deliveryEstimate} delivery to Rwanda</span></span>
              <span className="flex min-w-0 items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> <span className="break-words">Buyer protection and verified quality</span></span>
              <span className="flex min-w-0 items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> <span className="break-words">30-day hassle-free returns</span></span>
              <span className="flex min-w-0 items-start gap-2"><CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> <span className="break-words">Pay with MTN MoMo, Airtel Money, or card</span></span>
            </div>
          </div>

          {store && (
            <div className="mt-4 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:flex sm:gap-4">
              <img src={store.logoUrl || '/favicon.svg'} alt="" className="h-12 w-12 rounded-xl object-cover" />
              <div className="min-w-0 sm:flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="min-w-0 break-words text-sm font-semibold">{store.name}</p>
                  {product.seller?.verifiedAt && <Badge tone="green"><Check className="mr-1 h-3 w-3" /> Verified</Badge>}
                </div>
                <p className="break-words text-xs text-gray-400">
                  {storeRating > 0 ? `★ ${storeRating.toFixed(1)}` : 'New seller'} · {sellerStanding} on Monkey Market
                </p>
                <p className="break-words text-xs text-gray-400">{store.location ?? store.country ?? origin} · {product.sellerProductCount ?? 0} products</p>
              </div>
              <div className="col-span-2 grid min-w-0 gap-2 sm:ml-auto sm:flex sm:shrink-0 sm:items-center">
                <Link className="min-w-0" to={`/store/${store.slug}`}><Button className="w-full whitespace-nowrap px-2" variant="outline" size="sm"><StoreIcon className="h-4 w-4 shrink-0" /> {t('visitStore', 'Visit store')}</Button></Link>
                {chatPath && !(user?.role === 'SELLER' && user.id === sellerUserId) && (
                  <Button className="w-full whitespace-nowrap px-2" size="sm" onClick={openSellerChat}><MessageSquare className="h-4 w-4 shrink-0" /> {t('messageSeller', 'Message seller')}</Button>
                )}
              </div>
            </div>
          )}

          {(product.promoText || product.promoCode) && (
            <div className="mt-3 break-words rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {product.promoText && <p className="font-medium">{product.promoText}</p>}
              {product.promoCode && <p className="mt-1 text-xs">Use code <span className="break-all font-mono font-semibold">{product.promoCode}</span></p>}
            </div>
          )}
        </div>
      </div>

      <div id="product-reviews" className="mt-12">
        <div className="grid grid-cols-2 gap-1 border-b border-gray-200 dark:border-gray-800 sm:flex sm:flex-wrap">
          {(['description', 'specifications', 'reviews', 'shipping'] as const).map((key) => (
            <button key={key} onClick={() => setTab(key)} className={cx('min-w-0 px-2 py-3 text-center text-xs font-semibold capitalize leading-tight sm:whitespace-nowrap sm:px-5 sm:text-sm', tab === key ? 'border-b-2 border-brand-500 text-brand-600' : 'text-gray-500 hover:text-ink')}>{key}{key === 'reviews' ? ` (${product.reviewCount})` : ''}</button>
          ))}
        </div>
        <div className="rounded-b-2xl border-x border-b border-gray-100 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          {tab === 'description' && <div className="prose-sm max-w-4xl text-sm leading-7 text-gray-600 dark:text-gray-300"><p>{product.description}</p></div>}
          {tab === 'specifications' && <dl className="grid gap-3 sm:grid-cols-2">{Object.entries(product.specifications ?? {}).map(([key, value]) => <div key={key} className="flex min-w-0 justify-between gap-3 rounded-lg bg-gray-50 px-4 py-3 text-sm dark:bg-gray-800"><dt className="shrink-0 text-gray-500">{titleCase(key)}</dt><dd className="min-w-0 break-words text-right font-medium">{String(value)}</dd></div>)}</dl>}
          {tab === 'shipping' && <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300"><p>{deliveryEstimate} standard delivery from {origin}.</p><p>Free shipping on qualifying orders. Tracking is provided for every shipment.</p><p>Returns accepted within 30 days of delivery in original condition.</p></div>}
          {tab === 'reviews' && (
            <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
              <div>
                <div className="flex items-center gap-4"><span className="text-4xl font-bold">{product.averageRating.toFixed(1)}</span><div><Rating value={product.averageRating} size="md" /><p className="text-xs text-gray-400">Based on {product.reviewCount} ratings</p></div></div>
                <div className="mt-6 space-y-4">
                  {reviews.length ? reviews.map((review: Review) => (
                    <div key={review.id} className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2"><Rating value={review.rating} /><span className="text-sm font-semibold">{review.user?.profile ? `${review.user.profile.firstName} ${review.user.profile.lastName[0]}.` : 'Shopper'}</span>{review.isVerifiedPurchase && <Badge tone="green">Verified purchase</Badge>}</div>
                        <span className="text-xs text-gray-400">{date(review.createdAt)}</span>
                      </div>
                      {review.title && <h4 className="mt-2 font-semibold">{review.title}</h4>}
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{review.body}</p>
                      {review.sellerResponse && <p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-800 dark:bg-brand-950/30 dark:text-brand-200"><strong>Seller response:</strong> {review.sellerResponse}</p>}
                      <button onClick={() => user ? helpful.mutate(review.id) : navigate('/login')} className="mt-3 text-xs text-gray-500 hover:text-brand-600">Helpful ({review.helpfulCount})</button>
                    </div>
                  )) : <p className="text-sm text-gray-500">No reviews yet.</p>}
                </div>
              </div>
              <div className="rounded-xl bg-gray-50 p-5 dark:bg-gray-800">
                <h3 className="font-semibold">Write a review</h3>
                {!user ? <p className="mt-2 text-sm text-gray-500"><Link to="/login" className="text-brand-600 underline">Sign in</Link> to review this product.</p> : (
                  <form onSubmit={reviewForm.handleSubmit((values) => submitReview.mutate(values))} className="mt-4 space-y-3">
                    <label className="block text-sm">Your rating
                      <select {...reviewForm.register('rating', { valueAsNumber: true })} className="mt-1 w-full rounded-lg border border-gray-200 bg-white p-2.5 dark:border-gray-700 dark:bg-gray-900">
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
                      </select>
                    </label>
                    <Input label="Title (optional)" {...reviewForm.register('title')} error={reviewForm.formState.errors.title?.message} />
                    <Textarea label="Your review" rows={4} {...reviewForm.register('body')} error={reviewForm.formState.errors.body?.message} />
                    <Button type="submit" loading={submitReview.isPending}>Submit review</Button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-xl font-bold">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{related.slice(0, 5).map((p) => <ProductCard key={p.id} product={p} compact />)}</div>
        </section>
      )}
    </div>
  );
}
