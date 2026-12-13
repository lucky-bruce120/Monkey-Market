import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldCheck, Truck, Zap } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '@/services/api';
import { useCategories, useProducts, useSellingFast, useTopStores } from '@/hooks/useShop';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { ProductCard, ProductGrid, ProductRail, SellingFastCard } from '@/components/ProductCard';
import { CategoryTile } from '@/components/CategoryTile';
import { StoreRail } from '@/components/StoreCard';
import { Countdown } from '@/components/Countdown';
import { SearchBar } from '@/components/SearchBar';
import { Button, EmptyState, ErrorState, SectionHeading, Skeleton } from '@/components/ui';
import type { Product } from '@/types';

export default function Home() {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data;
  const available = useProducts({ availability: 'in-stock', sort: 'newest', limit: '8' });
  const flash = useProducts({ flash: 'true', limit: '3' });
  const sellingFast = useSellingFast(6);
  const stores = useTopStores(8);
  const availableProducts = available.data?.items.filter((product) => product.stock > 0);
  const dealsEnd = flash.data?.items.find((p) => p.flashEnd)?.flashEnd;
  const availableGroups = (() => {
    const groups = new Map<string, { id: string; name: string; slug?: string; items: Product[] }>();
    for (const product of availableProducts ?? []) {
      const key = product.category?.id ?? 'other';
      const group = groups.get(key) ?? {
        id: key,
        name: product.category?.name ?? 'More to explore',
        slug: product.category?.slug,
        items: [],
      };
      group.items.push(product);
      groups.set(key, group);
    }
    return Array.from(groups.values());
  })();
  const recentIds = JSON.parse(localStorage.getItem('mm_recent') ?? '[]') as string[];
  const recent = useQuery({
    queryKey: ['recent-products', recentIds.join(',')],
    enabled: recentIds.length > 0,
    queryFn: async () => (await api.get<Product[]>('/catalog/products?' + new URLSearchParams({ ids: recentIds.join(',') }))).data,
  });

  return (
    <div>
      <section className="mx-auto w-full max-w-[1400px] px-3 pt-4 sm:px-6 sm:pt-6">
        <div className="relative w-full min-w-0 overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-paper to-amber-50 px-4 py-6 shadow-card sm:px-8 sm:py-9 lg:px-10 lg:py-10 dark:border-gray-800 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900">
          <div className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-500/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl dark:bg-amber-500/10" aria-hidden="true" />

          <div className="relative grid min-w-0 gap-7 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:gap-10">
            <div className="min-w-0">
              <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[52px] dark:text-white">
                Everything you need,{' '}
                <span className="text-brand-600 dark:text-brand-400">in one place.</span>
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                Everyday essentials and standout finds from verified sellers.
              </p>

              {!isMobile && (
                <div className="mt-4 min-w-0 max-w-xl">
                  <SearchBar variant="hero" placeholder="Search products, brands and categories…" />
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-500 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-600">
                  Shop now <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/flash-deals" className="inline-flex h-11 items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-5 text-sm font-bold text-brand-700 transition hover:border-brand-400 hover:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-brand-300 dark:hover:border-brand-500">
                  Today&apos;s deals
                </Link>
              </div>

              <div className="mt-4 hidden flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-gray-600 sm:flex sm:text-[13px] dark:text-gray-300">
                <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-brand-500" /> Delivery in 3–7 days</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-500" /> Secure payments</span>
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-500" /> Track your order live</span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-3 flex items-end justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-ink sm:text-lg dark:text-white">
                  Selling fast today
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Live
                  </span>
                </h2>
                <Link to="/best-sellers" className="shrink-0 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">See all →</Link>
              </div>

              {isMobile ? (
                <ProductRail
                  autoScroll
                  products={sellingFast.data?.slice(0, 6)}
                  loading={sellingFast.isLoading}
                  skeletonCount={3}
                  error={sellingFast.isError ? sellingFast.error : undefined}
                  onRetry={() => void sellingFast.refetch()}
                  emptyTitle="No popular picks yet"
                  emptyDescription="Most-sold products will appear here."
                  emptyAction={<Link to="/shop"><Button variant="outline" size="sm">Browse products</Button></Link>}
                />
              ) : sellingFast.isLoading ? (
                <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="aspect-[3/4] rounded-2xl" />)}
                </div>
              ) : sellingFast.isError ? (
                <ErrorState message={errorMessage(sellingFast.error)} retry={() => void sellingFast.refetch()} />
              ) : sellingFast.data?.length ? (
                <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {sellingFast.data.slice(0, 6).map((product) => <SellingFastCard key={product.id} product={product} />)}
                </div>
              ) : (
                <EmptyState
                  title="No popular picks yet"
                  description="Most-sold products will appear here."
                  action={<Link to="/shop"><Button variant="outline" size="sm">Browse products</Button></Link>}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-8 sm:px-6 sm:py-10">
        <section aria-label="Shop by category">
          <SectionHeading
            title="Shop by category"
            subtitle="Browse products by category."
            action={<Link to="/shop" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">View all <ArrowRight className="inline h-3.5 w-3.5" /></Link>}
          />
          {categoriesQuery.isLoading ? (
            isMobile ? (
              <div className="flex items-start gap-2">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 py-1.5">
                    <Skeleton className="size-14 rounded-full" />
                    <Skeleton className="h-2 w-12" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-3">
                {Array.from({ length: 8 }, (_, index) => (
                  <div key={index} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                    <Skeleton className="size-10 rounded-full" />
                    <Skeleton className="h-2 w-12" />
                  </div>
                ))}
              </div>
            )
          ) : categoriesQuery.isError ? (
            <ErrorState message={errorMessage(categoriesQuery.error)} retry={() => void categoriesQuery.refetch()} />
          ) : categories?.length ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {categories.map((category) => (
                <CategoryTile key={category.id} category={category} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No categories yet"
              description="Categories will appear here once products are added."
              action={<Link to="/shop"><Button variant="outline">Browse all products</Button></Link>}
            />
          )}
        </section>

        <section aria-label="Available products">
          <SectionHeading
            title="Available now"
            subtitle="Items in stock and ready to ship."
            action={<Link to="/shop?availability=in-stock" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">View all <ArrowRight className="inline h-3.5 w-3.5" /></Link>}
          />
          {isMobile ? (
            available.isLoading ? (
              <ProductRail loading skeletonCount={6} />
            ) : available.isError ? (
              <ErrorState message={errorMessage(available.error)} retry={() => void available.refetch()} />
            ) : availableGroups.length ? (
              <div className="space-y-5">
                {availableGroups.map((group) => (
                  <div key={group.id}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink dark:text-white">{group.name}</h3>
                      {group.slug && (
                        <Link to={`/category/${group.slug}`} className="shrink-0 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                          See all →
                        </Link>
                      )}
                    </div>
                    <ProductRail products={group.items} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No products are in stock right now"
                description="Check back later or browse all products."
                action={<Link to="/shop"><Button variant="outline">Browse all products</Button></Link>}
              />
            )
          ) : (
            <ProductGrid
              products={availableProducts}
              loading={available.isLoading}
              error={available.isError ? available.error : undefined}
              onRetry={() => void available.refetch()}
              compact
              emptyTitle="No products are in stock right now"
              emptyDescription="Check back later or browse all products."
              emptyAction={<Link to="/shop"><Button variant="outline">Browse all products</Button></Link>}
            />
          )}
        </section>

        <section aria-label="Track your favorite shops">
          <SectionHeading
            title="Track your favorite shops"
            subtitle="Top stores ranked by sales and wishlist saves."
            action={<Link to="/shop" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">Explore shops <ArrowRight className="inline h-3.5 w-3.5" /></Link>}
          />
          <StoreRail
            stores={stores.data}
            loading={stores.isLoading}
            error={stores.isError ? stores.error : undefined}
            onRetry={() => void stores.refetch()}
          />
        </section>

        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-ink to-gray-800 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3"><h2 className="text-2xl font-bold">Flash deals</h2>{dealsEnd && <Countdown until={dealsEnd} />}</div>
              <p className="mt-1 text-sm text-gray-300">Prices return to normal when the timer ends.</p>
            </div>
            <Link to="/flash-deals" className="text-sm font-semibold text-brand-400 hover:underline">See all deals →</Link>
          </div>
          <div className="mt-6">
            {isMobile ? (
              <ProductRail
                products={flash.data?.items}
                loading={flash.isLoading}
                skeletonCount={4}
                error={flash.isError ? flash.error : undefined}
                onRetry={() => void flash.refetch()}
                emptyTitle="No flash deals right now"
                emptyDescription="Check back later or browse all products."
                emptyAction={<Link to="/shop"><Button variant="secondary" size="sm">Browse all products</Button></Link>}
                trailing={(
                  <Link to="/flash-deals" className="flex w-32 shrink-0 snap-start flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 bg-white/5 p-3 text-center text-[11px] font-semibold text-brand-300 transition hover:border-brand-400 hover:bg-white/10 hover:text-brand-200 sm:w-36">
                    <Zap className="h-5 w-5" />
                    See all flash deals
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              />
            ) : (
              <ProductGrid
                products={flash.data?.items}
                loading={flash.isLoading}
                skeletonCount={4}
                error={flash.isError ? flash.error : undefined}
                onRetry={() => void flash.refetch()}
                compact
                emptyTitle="No flash deals right now"
                emptyDescription="Check back later or browse all products."
                emptyAction={<Link to="/shop"><Button variant="secondary" size="sm">Browse all products</Button></Link>}
                trailing={(
                  <Link to="/flash-deals" className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/5 p-6 text-center text-sm font-semibold text-brand-300 transition hover:border-brand-400 hover:bg-white/10 hover:text-brand-200 sm:col-span-3 lg:col-span-1">
                    <Zap className="h-6 w-6" />
                    See all flash deals
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              />
            )}
          </div>
        </section>

        {recent.data?.length ? (
          <section>
            <SectionHeading title="Recently viewed" subtitle="Products you opened recently." />
            <div className="flex gap-3 overflow-x-auto pb-2">{recent.data.map((p) => <div key={p.id} className="w-40 shrink-0"><ProductCard product={p} compact /></div>)}</div>
          </section>
        ) : null}

        <section className="rounded-3xl border border-brand-100 bg-brand-50 p-6 sm:p-8 dark:border-brand-900 dark:bg-brand-950/30">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Sell on Monkey Market</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Open a store, list products and get paid.</p>
            </div>
            <Link to="/register/seller"><Button size="lg">Start selling free <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
        </section>
      </div>
    </div>
  );
}
